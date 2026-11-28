/*
 * Canpas Fleet: site address search with a map (Google Maps JavaScript API + Places API New).
 * Type an address -> suggestions (Philippines, nearest the yard first) -> pick one -> map with a centre pin,
 * coordinates filled. Moving the map moves the pin; typing coordinates moves the map.
 * Posts the same fields as without it (site_address, site_coords). Any Google failure leaves those plain fields.
 */
(function () {
  'use strict';
  var cfg = window.CF_MAPS || {};
  var root = document.querySelector('[data-sitemap]');
  if (!root || !cfg.key) return;

  var input = root.querySelector('input[name="site_address"]');
  var list = root.querySelector('.sitemap-list');
  var box = root.querySelector('.sitemap');
  var mapEl = root.querySelector('.sitemap-map');
  var hint = root.querySelector('.sitemap-hint');
  var form = root.closest('form');
  var coords = form && form.querySelector('input[name="site_coords"]');
  if (!input || !list || !box || !mapEl || !coords) return;

  var places = null, map = null, token = null, items = [], active = -1, timer = 0, seq = 0, broken = false;
  var yard = Array.isArray(cfg.yard) ? { lat: Number(cfg.yard[0]), lng: Number(cfg.yard[1]) } : { lat: 14.43, lng: 120.94 };

  function fail(why) {
    if (broken) return;
    broken = true;
    close();
    box.hidden = true;
    if (hint) hint.hidden = true;
    input.setAttribute('autocomplete', 'street-address');
    if (window.console) console.warn('Canpas Fleet map is off: ' + why);
  }
  window.gm_authFailure = function () { fail('Google refused the browser key'); };

  // Load the Maps JavaScript API once, then the libraries we need.
  window.__cfMapsReady = function () {
    Promise.all([google.maps.importLibrary('places'), google.maps.importLibrary('maps')]).then(function (libs) {
      places = libs[0];
      token = new places.AutocompleteSessionToken();
      if (parse(coords.value)) show(parse(coords.value), false);
    }).catch(function (e) { fail(e && e.message ? e.message : 'libraries did not load'); });
  };
  var s = document.createElement('script');
  s.src = 'https://maps.googleapis.com/maps/api/js?key=' + encodeURIComponent(cfg.key) + '&v=weekly&loading=async&language=en&region=PH&callback=__cfMapsReady';
  s.async = true;
  s.onerror = function () { fail('script blocked or offline'); };
  document.head.appendChild(s);

  function parse(v) {
    var m = String(v || '').match(/^\s*(-?\d{1,2}(?:\.\d+)?)\s*[, ]\s*(-?\d{1,3}(?:\.\d+)?)\s*$/);
    if (!m) return null;
    var lat = parseFloat(m[1]), lng = parseFloat(m[2]);
    return lat >= 4 && lat <= 22 && lng >= 115 && lng <= 128 ? { lat: lat, lng: lng } : null;
  }
  function setCoords(p) {
    coords.value = p.lat.toFixed(6) + ', ' + p.lng.toFixed(6);
    coords.removeAttribute('aria-invalid');
  }
  function centre() {
    var c = map.getCenter();
    setCoords({ lat: c.lat(), lng: c.lng() });
  }

  function show(p, zoomIn) {
    if (broken) return;
    box.hidden = false;
    if (hint) hint.hidden = false;
    if (!map) {
      map = new google.maps.Map(mapEl, {
        center: p, zoom: zoomIn ? 17 : 15, clickableIcons: false, streetViewControl: false,
        fullscreenControl: false, mapTypeControl: true, gestureHandling: 'greedy',
        mapTypeControlOptions: { mapTypeIds: ['roadmap', 'hybrid'] }
      });
      map.addListener('dragend', centre);
      map.addListener('click', function (e) { map.panTo(e.latLng); setCoords({ lat: e.latLng.lat(), lng: e.latLng.lng() }); });
    } else {
      map.setCenter(p);
      if (zoomIn) map.setZoom(17);
    }
  }

  // Suggestions.
  function close() {
    list.hidden = true;
    list.innerHTML = '';
    items = [];
    active = -1;
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
  }
  function mark(i) {
    active = i;
    Array.prototype.forEach.call(list.querySelectorAll('li[role=option]'), function (li, n) {
      li.setAttribute('aria-selected', n === i ? 'true' : 'false');
      if (n === i) input.setAttribute('aria-activedescendant', li.id);
    });
  }
  function render(suggestions) {
    list.innerHTML = '';
    items = suggestions.filter(function (x) { return x.placePrediction; }).slice(0, 5);
    if (!items.length) { close(); return; }
    items.forEach(function (x, i) {
      var pp = x.placePrediction;
      var li = document.createElement('li');
      li.id = 'f-site-opt-' + i;
      li.setAttribute('role', 'option');
      var main = document.createElement('span');
      main.textContent = pp.mainText ? pp.mainText.toString() : pp.text.toString();
      li.appendChild(main);
      if (pp.secondaryText) {
        var sub = document.createElement('small');
        sub.textContent = pp.secondaryText.toString();
        li.appendChild(sub);
      }
      li.addEventListener('mousedown', function (e) { e.preventDefault(); pick(i); });
      list.appendChild(li);
    });
    var credit = document.createElement('li');
    credit.className = 'sitemap-credit';
    credit.setAttribute('aria-hidden', 'true');
    credit.textContent = 'Powered by Google';
    list.appendChild(credit);
    list.hidden = false;
    input.setAttribute('aria-expanded', 'true');
    mark(-1);
  }
  function lookup() {
    var q = input.value.trim();
    if (!places || broken || q.length < 3) { close(); return; }
    var mine = ++seq;
    places.AutocompleteSuggestion.fetchAutocompleteSuggestions({
      input: q, sessionToken: token, includedRegionCodes: ['ph'], language: 'en', region: 'ph',
      locationBias: { center: yard, radius: 50000 }
    }).then(function (res) {
      if (mine === seq) render(res.suggestions || []);
    }).catch(function (e) {
      if (e && /denied|permission|key/i.test(String(e.message))) fail('Places refused the browser key');
      close();
    });
  }
  function pick(i) {
    var x = items[i];
    if (!x) return;
    var place = x.placePrediction.toPlace();
    input.value = x.placePrediction.text.toString();
    close();
    place.fetchFields({ fields: ['location', 'formattedAddress', 'displayName'] }).then(function (r) {
      var p = r.place || place;
      if (p.formattedAddress) {
        var name = p.displayName && p.formattedAddress.indexOf(p.displayName) !== 0 ? p.displayName + ', ' : '';
        input.value = (name + p.formattedAddress).slice(0, 255);
      }
      if (p.location) {
        var at = { lat: p.location.lat(), lng: p.location.lng() };
        setCoords(at);
        show(at, true);
      }
      token = new places.AutocompleteSessionToken();
    }).catch(function () { fail('place details were refused'); });
  }

  input.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(lookup, 250); });
  input.addEventListener('keydown', function (e) {
    if (list.hidden) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); mark(Math.min(active + 1, items.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); mark(Math.max(active - 1, 0)); }
    else if (e.key === 'Enter' && active >= 0) { e.preventDefault(); pick(active); }
    else if (e.key === 'Escape') { close(); }
  });
  input.addEventListener('blur', function () { setTimeout(close, 150); });
  coords.addEventListener('change', function () {
    var p = parse(coords.value);
    if (p && places) show(p, true);
  });
})();
