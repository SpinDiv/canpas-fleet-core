# Site address with map and automatic coordinates — design

Date: 2026-11-28 · Size: small change · Requested by Canpas (meeting 2026-11-27)

## Intent
Customers stop copying coordinates from Google Maps by hand. They type the site address, pick a suggestion, see the site on a map under the field, and the latitude and longitude fill in. Fewer wrong pins means correct trip distances and prices.

## Goals
- Address suggestions while typing, limited to the Philippines, nearest the Canpas yard first.
- Picking a suggestion fills the address, shows a map with a pin, and fills the coordinates.
- The pin can be dragged to the exact gate or site entrance; the coordinates follow it.
- Works on phone (map fits the screen width, 44px tap targets, 16px inputs).

## Non-goals
- Choosing the yard location in Settings on a map (still typed by the admin).
- Showing routes or travel time on the booking form.
- Changing how prices or distances are calculated (Distance.php stays; it simply gets a key).

## Anti-goals
- The form must never become unusable without Google: no key, a blocked script or an outage falls back to today's plain address and coordinates fields.
- No coordinates are trusted from the browser without the existing server checks (Philippines bounds in `Distance::parseCoords`).

## Constraints
- Two Google keys, kept in `wp-config.php` like other secrets, never in the database or the repo:
  - `CANPAS_GOOGLE_BROWSER_KEY` — Maps JavaScript API + Places API (New), restricted to the portal's website addresses.
  - `CANPAS_GOOGLE_SERVER_KEY` — Routes API only, restricted to the server's IP (already used by `Distance`).
- Uses Google's current widget (`PlaceAutocompleteElement`, Places API New); the legacy Autocomplete is not available to new Google accounts.

## Approaches
- **A. Google Maps (chosen by Ramon).** Best Philippine address search; the same account turns on road distances for pricing. Needs a Google Cloud account with billing; Google's free monthly allowance per service (10,000 map loads, 10,000 route-matrix requests) should cover Canpas's volume.
- B. OpenStreetMap (Leaflet + Nominatim). Free, no account, but weaker Philippine address search, no suggest-as-you-type under its usage policy, and nothing for road distances. Not chosen.

## Design
- `OrdersScreen::siteFields()` keeps its two inputs (`site_address`, `site_coords`) so the form posts the same fields as today. When the browser key is set it adds a search box and a map container with `data-` hooks; the coordinates input stays visible, filled automatically and still editable.
- The Maps script is loaded by `Portal\Layout` only on pages that render site fields and only when the browser key is defined.
- `assets/portal.js` (or a small `assets/site-map.js`): on suggestion pick → address and coordinates filled, map shown and centred, draggable pin; on pin drag → coordinates updated (6 decimals); on typing coordinates by hand → pin moves. Any load or API error leaves the plain fields working and logs once to the console.
- Settings → Distance help text shows whether each key is set.

## Left to the builder
- Exact map height and zoom levels; marker style; where the "Drag the pin to your gate" hint sits.
- Self-test checks: the loader appears only with a browser key; site fields render the same input names with and without a key.
