# Community site overhaul: design

Date: 2026-12-07. Status: draft, awaiting approval.

## Intent
community.corespark.io is a free community-resource hub for NW North Carolina and SW Virginia. Primary users are community members looking for help (often on a phone, sometimes stressed). Goal: broaden it from a food pantry map into a general resource directory, on the Corespark brand, accessible to everyone, and findable in search.

## Goals
1. Rebrand to match `../website` (tokens, typography, logo assets, favicons, PWA icons).
2. Add resource categories sourced from the Surry County Office of Substance Abuse Recovery packet (11/2023), plus an attribution page crediting them.
3. WCAG 2.2 AA across all pages.
4. SEO: per-page metadata, structured data, sitemap, internal linking, `llms.txt`.
5. Replace Carto tiles with a keyless basemap.

## Non-goals
- Hosting or redistributing the PDF itself.
- Accounts, forms that collect personal data, or user-submitted listings.
- Advertising the planned multi-county expansion on the site.

## Anti-goals
- Stigmatizing or clinical tone on recovery content.
- Neon brand colors used for text or controls that fail contrast.

## Constraints
- Astro 6 static site, PWA with offline caching (keep working).
- Existing pantry data format (`src/data/pantries`, `templates/pantry.json`) must keep working.
- Content is health-adjacent: show the source on every listing, and a disclaimer similar to the existing legal note. No per-listing "last verified" date (user decision: the source is reliable).
- Packet data is Surry-only and dated 11/2023; the sources page states that date.

## Approaches considered
- **A. Hand-built page per category.** Fast; duplicates markup, data goes stale in HTML.
- **B. Fully data-driven, pantries included.** Most consistent; rewrites the working food pantry map.
- **C. Hybrid (chosen).** One shared listing schema and category template; pantries keep their map page; article pages for non-listing content.

## Design

### Order of work (four independent sub-projects)
1. Brand, logos, WCAG foundation
2. Map swap
3. Resource framework, content, attribution
4. SEO

### 1. Brand and accessibility foundation
- Port color tokens from `../website/src/styles/global.css` (accent `#0066d6`, tertiary `#00B4D8`, marker `#D66F00`, green `#00854B`, dark-mode remaps, card/input surfaces). Inter variable font as on the website.
- Copy and adapt logo assets from `../website/public` (`logo*.svg`, `logo_w_text*.svg`, favicon set, android/apple icons) and replace this repo's old webp logos, PWA icons and OG image. Per the website brand rules, the logo gradient stays only in the logo, not in UI.
- Update PWA manifest `theme_color`/`background_color` and icons to match.
- WCAG: verified contrast for text and UI in light and dark, visible focus, skip link, landmarks and heading order, keyboard operation (menu, map controls, filters), `prefers-reduced-motion`, 44px touch targets, text resize and reflow at 320px, accessible names for icon buttons and map markers, and a text list alternative to the map.
- Verification: automated checks (axe-core or Lighthouse) plus manual keyboard and zoom passes, results reported honestly.

### 2. Map
- Keyless basemap: OpenFreeMap vector tiles via MapLibre GL. Plain OSM tiles rejected because their policy discourages the bulk caching the PWA does.
- Light and dark styles follow `prefers-color-scheme`; if OpenFreeMap has no suitable dark style, use a restyled variant or a dark filter (decide when building).
- Replace the Carto URL and its service worker route; keep OSM/OpenFreeMap attribution visible.
- Risk: moving from Leaflet to MapLibre means reworking markers, popups and the user location circle in `Map.astro`. Fallback if too costly: Leaflet with the OpenFreeMap raster-compatible approach via `maplibre-gl-leaflet`.

### 3. Resource framework
- Content collection `resources`, one JSON per listing: `id`, `name`, `category`, `county`, `state`, address, lat/lng (optional), phone, website, email, hours, description, eligibility/cost notes, `source`.
- Routes: `/resources` (index), `/resources/[category]` (list, filter by county, optional map), `/resources/[category]/[id]` for listings as warranted, and `/guides/[slug]` for article content (Narcan, Good Samaritan law, overdose response, family support, signs of use, myths, hepatitis C and HIV basics, important numbers).
- Categories from the packet: treatment and detox, bridge programs, recovery meetings, Narcan access, utilities and energy, weatherization and repair, housing and shelters, prescription help, clothing and household items, employment, important phone numbers. Food pantries remain at `/food-pantries` and are linked from the index.
- Internal linking: related-category links, crisis resources surfaced on relevant pages, breadcrumbs, home page category grid.
- `/about/sources` (attribution page) credits the Surry County Office of Substance Abuse Recovery, states the data date, and tells people to confirm details directly.
- Copyright check: the packet reuses third-party flyers (Red Cross, AHA, Tacoma-Pierce HD, etc.). We do not reproduce those; guides are original summaries that link to the authoritative source.
- Attribution (confirmed by user): cite sources wherever appropriate, in a way that suits the site. Listings carry a short "Source" line; guides end with a "Sources" list linking the authoritative organization; the sources page credits Surry County Office of Substance Abuse Recovery. We cite and link, but do not copy third-party material.
- Data entry: transcribed from OCR text (kept in the session scratchpad, not committed), then proofread against the PDF pages.

### 4. SEO
- Per-page unique title and description, canonical, OG/Twitter, `lang`, `theme-color`.
- JSON-LD: `Organization`, `WebSite`, `BreadcrumbList`, and `LocalBusiness`/`Organization` with address and phone on listing pages.
- Sitemap and robots verified, `llms.txt`, descriptive link text, image alt, fast LCP and CLS checks.

## Left to the builder
Exact component structure, filter UX, dark map style details, listing page vs list-only for small categories, and the guide article wording.

## My calls (not yet confirmed by you)
- WCAG target is 2.2 AA.
- Guides are original text with cited sources, not copies of the packet's third-party handouts.
- Listing detail pages only where a category has enough content to justify them.
- Builder-check subagent skipped; I reviewed this myself.
