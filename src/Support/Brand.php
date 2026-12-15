<?php
declare(strict_types=1);

namespace Canpas\Fleet\Support;

use Canpas\Fleet\Plugin;

/**
 * Per-site brand: name, logos, colours and font of the portal, sign-in, emails and PDFs.
 *
 * The brand is chosen per site, so one codebase serves several brands:
 *   1. the constant CANPAS_FLEET_BRAND in wp-config.php, else
 *   2. the option `cf_brand` (`wp option update cf_brand kaya`), else
 *   3. `canpas`, the default. A site that sets nothing keeps the Canpas look.
 *
 * Logo and icon files sit in `assets/` (Canpas) or `assets/brands/<slug>/` (every other brand),
 * with the same file names: logo-color.png, logo-white.png, logo-letterhead.jpg,
 * favicon-32.png, favicon-192.png, apple-touch-icon.png.
 */
final class Brand
{
    public const OPTION = 'cf_brand';
    public const DEFAULT = 'canpas';

    /** @var array<string, array<string, string>> */
    private const PROFILES = [
        'canpas' => [
            'name' => 'Canpas',
            'owner' => 'Canpas Philippines',
            'app' => 'Canpas Fleet',
            'assets' => 'assets/',
            'font' => 'Work Sans',
            'font_css' => 'Work+Sans:wght@400;500;600;700',
            'navy' => '#141D30', 'navy_ink' => '#C9D2E3', 'navy_muted' => '#8F9BB2',
            'accent' => '#C2410C', 'accent_dark' => '#9A3412', 'edge' => '#C2410C',
            'paper' => '#F3F5F9', 'link' => '#1D4ED8',
            'extra_css' => '',
        ],
        'kaya' => [
            'name' => 'Kaya',
            'owner' => 'Kaya.ph',
            'app' => 'Kaya',
            'assets' => 'assets/brands/kaya/',
            'font' => 'Space Grotesk',
            'font_css' => 'Space+Grotesk:wght@400;500;600;700',
            // Kaya Green sidebar, Site Yellow edge and highlights, Sand ground.
            'navy' => '#14523A', 'navy_ink' => '#DCE9E1', 'navy_muted' => '#A3C2B1',
            'accent' => '#1A6B4B', 'accent_dark' => '#14523A', 'edge' => '#F5B700',
            'paper' => '#F6F4EC', 'link' => '#1A6B4B',
            // Active menu item carries a yellow edge; page titles in the brand's bold weight.
            'extra_css' => '.nav-item[aria-current=page]{box-shadow:inset 3px 0 0 var(--edge)}h1{font-weight:700;letter-spacing:-.01em}.kpi-value{font-weight:700}.btn.primary:hover{background:var(--accent-dark);border-color:var(--accent-dark)}',
        ],
    ];

    /** Slug of this site's brand; an unknown value falls back to the default. */
    public static function slug(): string
    {
        $slug = defined('CANPAS_FLEET_BRAND') ? (string) CANPAS_FLEET_BRAND : (string) get_option(self::OPTION, self::DEFAULT);
        $slug = strtolower(trim($slug));
        return isset(self::PROFILES[$slug]) ? $slug : self::DEFAULT;
    }

    /** @return list<string> */
    public static function slugs(): array
    {
        return array_keys(self::PROFILES);
    }

    /** @return array<string, string> */
    public static function profile(?string $slug = null): array
    {
        return self::PROFILES[$slug ?? self::slug()] ?? self::PROFILES[self::DEFAULT];
    }

    /** Short brand name used in sentences ("Please contact Kaya."). */
    public static function name(): string
    {
        return self::profile()['name'];
    }

    /** Product name used in page titles ("Orders | Kaya"). */
    public static function app(): string
    {
        return self::profile()['app'];
    }

    public static function color(string $key): string
    {
        return self::profile()[$key] ?? '';
    }

    public static function font(): string
    {
        return self::profile()['font'];
    }

    /** Google Fonts css2 `family=` value for the brand font. */
    public static function fontCss(): string
    {
        return self::profile()['font_css'];
    }

    /** Path of a brand asset relative to the plugin folder, e.g. `assets/brands/kaya/logo-white.png`. */
    public static function asset(string $file): string
    {
        return self::profile()['assets'] . $file;
    }

    public static function assetUrl(string $file): string
    {
        return Plugin::url(self::asset($file));
    }

    /** "r g b" fill operator values (0–1) for a brand colour, for PDF drawing. */
    public static function pdfRgb(string $key): string
    {
        $hex = ltrim(self::color($key), '#');
        if (strlen($hex) !== 6) {
            return '0 0 0';
        }
        $c = array_map(static fn(string $p): float => hexdec($p) / 255, str_split($hex, 2));
        return sprintf('%.3F %.3F %.3F', $c[0], $c[1], $c[2]);
    }
}
