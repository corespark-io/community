# Community Site Overhaul Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebrand the community site to the Corespark website brand, make it WCAG 2.2 AA, swap the Carto basemap for a keyless one, add a data-driven multi-category resource directory sourced from the Surry County recovery packet, and add SEO.

**Architecture:** Astro 6 static site. Resources become an Astro content collection (`resources`, JSON per listing, zod schema shared with tests) rendered by one category template and one list component; food pantries keep their existing map page. Brand tokens are ported into `src/styles/global.css`; accessibility and SEO fixes land in the single `Layout.astro` head and shared components.

**Tech Stack:** Astro 6, astro-icon, @vite-pwa/astro, MapLibre GL (replacing Leaflet), OpenFreeMap tiles, zod (via `astro/zod`), Node 23 built-in test runner (`node --experimental-strip-types --test`, same convention as `../website`), Playwright + `@axe-core/playwright` for a11y checks (dev dependency).

**Spec:** `docs/superpowers/specs/2026-12-07-community-overhaul-design.md`

## Global Constraints

- WCAG 2.2 AA on every page, light and dark mode.
- Brand tokens from `../website/src/styles/global.css`: accent `#0066d6`, tertiary `#00B4D8`, marker `#D66F00` (dark `#D89000`), green `#00854B`, background `#121428`, light text `#fcfafa`; dark-mode remaps as in the website. Inter variable font.
- The logo gradient (`#03fff6` → `#00a1ff` → `#00ff8f`) lives only inside logo assets, never in UI text or controls.
- Logo rules: icon never below 24px, combined mark never below 120px wide; no recoloring outside the provided variants.
- Do not copy third-party material from the packet (Red Cross, AHA, Tacoma-Pierce HD handouts); write original text and cite/link sources.
- Do not commit the PDF, its OCR output, or any rendered page images. The PDF is already untracked at repo root; add it to `.gitignore`.
- Every resource listing carries `source`. No per-listing "last verified" date or stale-data notice (user decision); the sources page still states the packet's date.
- No mention of planned multi-county expansion anywhere on the site.
- Existing pantry JSON format and `/food-pantries` keep working.
- No API keys anywhere (basemap or otherwise).
- Commit messages end with: `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`

## Review Focus

1. Listing with no coordinates: appears in the list and category page, simply has no map marker, and never breaks the map.
2. Phone values that are malformed, have extensions ("x123"), or are multiple numbers: render a working `tel:` link when valid, plain text otherwise, never a broken link.
3. A listing with only a name and one contact method (sparse data): renders cleanly without empty labels or dangling punctuation.
4. A category or county with zero listings: shows an empty state with next steps, not a blank page or a build error.
5. JavaScript disabled / offline: category lists and guide pages are fully readable; the map degrades to the text list; the PWA still serves cached pages.

---

## Phase 0: Tooling

### Task 0: Test and accessibility tooling

**Files:**
- Modify: `package.json` (scripts `test`, `a11y`; devDependencies `@playwright/test`, `@axe-core/playwright`)
- Modify: `.gitignore` (add `*.pdf`, `/test-results`, `.superpowers/`)
- Create: `scripts/a11y-check.mjs`

**Interfaces:**
- Produces: `npm test` (runs every `scripts/*.test.ts` via `node --experimental-strip-types --test`), `npm run a11y` (builds, serves `dist/` on a free port, runs axe WCAG 2.2 AA rules in light and dark color schemes against every URL in `dist/sitemap-0.xml` plus `/`, and exits non-zero on any violation, printing rule id, selector and page).

- [ ] **Step 1:** Add the dev dependencies and `npx playwright install chromium`.
- [ ] **Step 2:** Implement `scripts/a11y-check.mjs` with axe tags `wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa`, viewports 320px and 1280px, `colorScheme` both `light` and `dark`.
- [ ] **Step 3:** Run `npm run a11y` on the current site. Expected: FAIL with a baseline list of violations. Save the count in the commit message as the baseline.
- [ ] **Step 4:** Commit `chore: add test runner and axe a11y check`.

### Task 0b: Upgrade Astro and integrations to latest

**Files:**
- Modify: `package.json`, `package-lock.json`, `astro.config.mjs`, `src/pwa.ts` and any file the migration guides require

**Interfaces:**
- Produces: a clean build on the latest majors, so every later task targets the final APIs. Latest as of 2026-12-07: `astro` 7.4.14, `@astrojs/mdx` 8.1.6, `@astrojs/sitemap` 3.7.7, `astro-icon` 1.2.0, `@vite-pwa/astro` 2.0.5, `vite-plugin-pwa` 2.0.0, `@vite-pwa/assets-generator` 2.0.0, `fuse.js` 7.5.0. TypeScript 7 is left alone unless `astro check` supports it.

Note: installed `node_modules` is stale (astro 5.16.9, mdx 4.3.13) while `package.json` declares astro ^6.0.8, so first run `npm ci` on a clean checkout to confirm the declared state builds before upgrading.

- [ ] **Step 1:** `npm ci && npm run build`. Record whether the declared (Astro 6) state builds; fix only what blocks the build.
- [ ] **Step 2:** Read the Astro v6 to v7 upgrade guide and the changelogs for `@astrojs/mdx` 8, `@vite-pwa/astro` 2 and `vite-plugin-pwa` 2 (PWA config keys in `astro.config.mjs` may have moved). Then `npx @astrojs/upgrade` and bump the other packages above.
- [ ] **Step 3:** Fix breakages. Keep PWA behavior identical: manifest, `autoUpdate`, `clientsClaim: false`, runtime caching routes.
- [ ] **Step 4:** Run `npm run build` and `npm run preview`. Expected: build succeeds with no new warnings; `/`, `/food-pantries`, `/install-app` load; service worker registers (check `dist/sw.js` exists and DevTools shows it active).
- [ ] **Step 5:** Commit `chore: upgrade Astro and integrations to latest`.

---

## Phase 1: Brand and accessibility foundation

### Task 1: Brand tokens, typography, global styles

**Files:**
- Modify: `src/styles/global.css`, `src/styles/base.css`, `src/styles/critical.css`
- Copy: `../website/public/fonts/Inter/*` to `public/fonts/Inter/` (keep OFL.txt)
- Modify: `src/components/BaseHead.astro` font preload `type` to `font/ttf`
- Test: `scripts/brand-tokens.test.ts`

**Interfaces:**
- Produces: CSS custom properties used by all later tasks: `--accent-color`, `--tertiary-color`, `--marker-color`, `--color-green`, `--color-background`, `--color-background-soft`, `--color-text`, `--color-heading`, `--color-border`, `--card-bg`, `--input-bg`, `--input-border`, `--focus-ring`; plus utility classes `.container`, `.card`, `.btn`, `.btn-secondary`, `.visually-hidden`.

- [ ] **Step 1:** Write `brand-tokens.test.ts`: parse `global.css`, assert each token above is defined in `:root` with the website values, assert a dark-mode `prefers-color-scheme` block remaps `--accent-color` to `#00B4D8`, and assert no `#03fff6`, `#00a1ff`, `#00ff8f` appears in `global.css`, `base.css`, `critical.css` or any `.astro` file under `src/` (logo assets are exempt).
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Port tokens, Inter `@font-face` (body 16px/1.6 minimum, headings 700/1.2), and replace every neon-color reference and `--primary-gradient` text-gradient usage (`.gradient-text`) with solid accent/marker colors. Define `--focus-ring` as a 3px outline meeting 3:1 against adjacent colors in both themes.
- [ ] **Step 4:** Run `npm test`. Expected: PASS. Run `npm run build` and eyeball `/` and `/food-pantries`.
- [ ] **Step 5:** Commit `feat: port Corespark brand tokens and Inter`.

### Task 2: Logos, favicons, PWA icons and manifest

> **Revised during execution (user clarification):** this site KEEPS its own heart logo (wheat, mountain, hand, people). Do not copy the website's hexagon logos. The heart has NO gradient (user direction): ink (`#111111`, or `#fcfafa` on dark) everywhere except the mountain, which is the primary blue (`#0066D6`, or `#00B4D8` on dark). The wordmark becomes "Corespark Community" in Inter 500 (stacked), styled like the website's wordmark. All assets are produced by `scripts/generate-brand-assets.mjs` from `assets/brand-source/heart-neon-original.webp`. The file list below is superseded by the generator's output (`logo.webp`, `logo_w_text.webp`, `logo_w_text_white.webp`, `logo_dark.webp`, `favicon_dark.ico`, `logo-og.png`, `favicon.ico`, `favicon-16x16.png`, `favicon-32x32.png`, `apple-touch-icon.png`, `android-chrome-192x192.png`, `android-chrome-512x512.png`, `logo-maskable-512x512.png`).

**Files:**
- Copy from `../website/public`: `logo.svg`, `logo_dark.svg`, `logo_w_text.svg`, `logo_w_text_white.svg`, `logo.png`, `logo_w_text_white.png`, `logo-og.png`, `favicon.ico`, `favicon_dark.ico`, `favicon-16x16.png`, `favicon-32x32.png`, `apple-touch-icon.png`, `android-chrome-192x192.png`, `android-chrome-512x512.png`
- Delete: `public/logo*.webp`, `public/logo-192x192.webp`, `public/logo-512x512.webp`
- Modify: `astro.config.mjs` (manifest icons: the two android-chrome PNGs, `purpose: 'any'` for 192 and `'maskable'` as separate entries only if a padded maskable asset exists, otherwise `any` only), `src/pwa-config.ts` (`themeColor: "#0066d6"`, `backgroundColor: "#ffffff"`), `src/components/Header.astro`, `src/components/Footer.astro`, `src/layouts/Layout.astro` (apple-touch-icon href), `src/components/BaseHead.astro` / `MetaHelper.astro` (favicon links with `prefers-color-scheme` pair, OG image)
- Test: `scripts/brand-assets.test.ts`

**Interfaces:**
- Produces: asset paths `/logo.svg`, `/logo_dark.svg`, `/logo_w_text.svg`, `/logo_w_text_white.svg`, `/logo-og.png` used by Header, Footer, meta tags.

- [ ] **Step 1:** Write `brand-assets.test.ts`: every file listed exists in `public/`; no `.webp` logo remains; manifest config references only files that exist; grep `src/` for `logo.webp|logo_w_text.webp|logo-192x192.webp` returns nothing.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Copy assets, update references, switch Header/Footer logos to the SVG light/dark pair (`<picture>` with `prefers-color-scheme` sources or the existing `.logo-light/.logo-dark` classes), width/height attributes set, descriptive `alt` on the one logo link and `alt=""` on the duplicate.
- [ ] **Step 4:** Run `npm test` and `npm run build`. Expected: PASS; `dist/manifest.webmanifest` icons all resolve.
- [ ] **Step 5:** Commit `feat: update logos, favicons and PWA icons to new brand`.

### Task 3: Layout, header, footer accessibility

**Files:**
- Modify: `src/layouts/Layout.astro`, `src/components/Header.astro`, `src/components/Footer.astro`, `src/pages/index.astro`, `src/pages/contribute.astro`, `src/pages/install-app.astro`, `src/pages/404.astro`, `src/pages/privacy-policy.astro`, `src/pages/food-pantries.astro`, `src/components/HeaderLink.astro`
- Test: `npm run a11y`, `scripts/analytics.test.ts`

**Interfaces:**
- Consumes: tokens and `.visually-hidden`, `--focus-ring` (Task 1).
- Produces: `Layout` props `{ title: string; description: string; image?: string; noindex?: boolean }` (description now required; Task 11 consumes it), a single `<main id="main">` per page provided by Layout, `<a class="skip-link" href="#main">` as first focusable element.

- [ ] **Step 1:** Remove nested/duplicate `<main>` elements from pages (Layout owns `<main id="main">`); one `<h1>` per page, sequential heading levels.
- [ ] **Step 2:** Add skip link, `<nav aria-label="Primary">`, `aria-current="page"` on the active link, header menu as a button with `aria-expanded`/`aria-controls`, Escape closes it and returns focus to the button, all targets at least 44px.
- [ ] **Step 3:** Add global `:focus-visible` using `--focus-ring`, remove any `outline: none` without replacement, and `@media (prefers-reduced-motion: reduce)` disabling animations/transitions and smooth scroll.
- [ ] **Step 4:** Fix color-only meaning, placeholder-only labels (search inputs get visible or `visually-hidden` labels), and any text under 4.5:1 reported by axe.
- [ ] **Step 5:** Swap Simple Analytics for Umami (user request). In `Layout.astro` `<head>` render `<script defer src="https://analytics.cspark.cc/telemetry.js" data-website-id={import.meta.env.PUBLIC_UMAMI_WEBSITE_ID}></script>` only when `PUBLIC_UMAMI_WEBSITE_ID` is set (read at build time; the ID is not hard-coded anywhere in the repo). Add `.env.example` with `PUBLIC_UMAMI_WEBSITE_ID=` and a README note that the production build must set it; the user's real ID is supplied in the build environment, not committed; remove the Simple Analytics script and noscript pixel from `Header.astro` (lines ~67-75) and the Simple Analytics badge from `Footer.astro` (~138-152); update the "Simple Analytics" section of `src/pages/privacy-policy.astro` to describe Umami (self-hosted at analytics.cspark.cc, anonymous aggregate page-view statistics; state only what Umami actually does: no advertising use, no cross-site tracking). Add `scripts/analytics.test.ts` first: build with `PUBLIC_UMAMI_WEBSITE_ID=test-id` and assert every HTML page contains the Umami script exactly once with `data-website-id="test-id"`; build without it and assert no page contains `analytics.cspark.cc`; in both cases no page references `simpleanalytics`.
- [ ] **Step 6:** Run `npm run a11y` on all non-map pages. Expected: zero violations. (Map page is cleared in Task 5.)
- [ ] **Step 7:** Commit `fix: layout, nav and focus accessibility; swap analytics to Umami`.

---

## Phase 2: Map

### Task 4: Basemap config and tile cache route

**Files:**
- Create: `src/utils/basemap.ts`
- Modify: `astro.config.mjs` (replace the `cartocdn` runtime caching route)
- Test: `scripts/basemap.test.ts`

**Interfaces:**
- Produces: `export const BASEMAP_STYLE: { light: string; dark: string }` (style URLs), `export const TILE_ORIGIN: string`, `export const BASEMAP_ATTRIBUTION: string`, `export function tileCachePattern(): RegExp`.

- [ ] **Step 1:** Write `basemap.test.ts`: style URLs are `https://` and contain no `key=`/`apikey`/`token`; `tileCachePattern()` matches a sample tile URL on `TILE_ORIGIN` and does not match `cartocdn.com`; attribution contains "OpenStreetMap" and "OpenFreeMap".
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement with OpenFreeMap (`https://tiles.openfreemap.org/styles/<name>`; choose `positron` for light, and for dark confirm an available dark style at build time. If none exists, set `dark` to a dark-restyled copy of positron committed under `public/map/dark-style.json`). Use `tileCachePattern()` in `astro.config.mjs` with `StaleWhileRevalidate` and a `maxEntries` expiration.
- [ ] **Step 3b:** Confirm the chosen service's terms allow keyless public use and PWA caching; note the URL and result in the commit body.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit `feat: keyless basemap config`.

### Task 5: Port `Map.astro` from Leaflet to MapLibre

**Files:**
- Modify: `package.json` (add `maplibre-gl`, remove `leaflet.awesome-markers`), `src/components/FoodPantry/Map.astro` (script ~lines 277-1000: library load, `tileLayer`, markers, popups, user-location circle; styles ~1241+: popup classes)
- Test: `npm run a11y`, manual map checklist below

**Interfaces:**
- Consumes: `BASEMAP_STYLE`, `BASEMAP_ATTRIBUTION` (Task 4); pantry data loaded as today.
- Produces: unchanged page behavior: search, filters, locate-me with radius circle (`mapRadius`), marker popups with hours/services.

- [ ] **Step 1:** Replace unpkg Leaflet CSS/JS with the bundled `maplibre-gl` (import in the client script; no CDN). Switch style on `prefers-color-scheme` change via `map.setStyle`.
- [ ] **Step 2:** Rebuild markers as `maplibregl.Marker` with a real `<button>` element (accessible name = pantry name, keyboard focusable, Enter/Space opens the popup); popups via `maplibregl.Popup` reusing existing popup markup and CSS classes.
- [ ] **Step 3:** Rebuild the user-location radius circle as a GeoJSON circle layer sized from `mapRadius`.
- [ ] **Step 4:** Ensure the existing list of pantries is rendered as real HTML (not only as markers) and remains the primary accessible alternative; add a "Skip map" link before the map and `aria-label` on the map region; set `cooperativeGestures` so page scroll on mobile is not trapped.
- [ ] **Step 5:** Manual checklist: markers render for NC and VA pantries; search and filters update markers and list; locate-me draws the circle; dark mode switches style; offline reload shows the list and cached tiles; no requests to `cartocdn.com` (check network tab).
- [ ] **Step 6:** Run `npm run a11y` including `/food-pantries`. Expected: zero violations.
- [ ] **Step 7:** Commit `feat: replace Leaflet/Carto with MapLibre/OpenFreeMap`.

---

## Phase 3: Resource framework and content

### Task 6: Resource schema, categories and helpers

**Files:**
- Create: `src/content/resourceSchema.ts`, `src/content.config.ts` (collection `resources`, glob loader `src/data/resources/**/*.json`), `src/utils/resources.ts`, `src/utils/phone.ts`
- Modify: `src/consts.ts` (add `RESOURCE_CATEGORIES`)
- Test: `scripts/resources.test.ts`, `scripts/phone.test.ts`

**Interfaces:**
- Produces:
  - `RESOURCE_CATEGORIES: Record<CategorySlug, { title: string; blurb: string; icon: string; related: CategorySlug[] }>` with slugs `treatment-detox`, `bridge-programs`, `recovery-meetings`, `naloxone`, `utilities-energy`, `weatherization-repair`, `prescription-assistance`, `housing-shelters`, `clothing-household`, `employment`, `important-numbers`.
  - `resourceSchema` (zod): `{ name: string; category: CategorySlug; counties: (keyof SERVICE_AREAS)[] min 1; address?: string; latitude?: number; longitude?: number; phone?: string; website?: string url; email?: string; hours?: string; description: string; eligibilityNotes?: string; populations?: ("men"|"women"|"children")[]; programLength?: string; cost?: string; source: { name: string; url?: string } }`.
  - `toTelHref(phone: string): string | null`, `groupByCounty(items): Map<county, items[]>`, `slugFor(name: string): string`.

- [ ] **Step 1:** Write tests: `toTelHref("(336) 401-8270") === "tel:+13364018270"`, `toTelHref("336-374-8363 x12") === "tel:+13363748363,12"`, `toTelHref("N/A") === null`, `toTelHref("") === null`; schema rejects a listing with unknown category, unknown county, or missing `source`; accepts a listing with no coordinates; `groupByCounty` returns an empty Map for `[]`; a test that loads every file in `src/data/resources/**` and validates it (passes vacuously until data tasks land).
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement the signatures above in the named files; `phone.ts` normalizes US numbers to E.164 and encodes extensions as a `,ext` suffix.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit `feat: resource content collection, schema and helpers`.

### Task 7: Listing components and category pages

**Files:**
- Create: `src/components/resources/ResourceCard.astro`, `src/components/resources/CountyFilter.astro`, `src/components/resources/SourceLine.astro`, `src/pages/resources/index.astro`, `src/pages/resources/[category].astro`
- Test: `npm run a11y`, `scripts/resource-pages.test.ts`

**Interfaces:**
- Consumes: `getCollection("resources")`, `RESOURCE_CATEGORIES`, `toTelHref`, `groupByCounty` (Task 6); `Layout` props (Task 3).
- Produces: routes `/resources` and `/resources/<category>`; `ResourceCard` props `{ entry: CollectionEntry<"resources"> }`; page `<h1>` per category; `getStaticPaths` emits every category even when empty.

- [ ] **Step 1:** Write `resource-pages.test.ts`: after `npm run build`, every category slug has `dist/resources/<slug>/index.html` containing one `<h1>`, a breadcrumb `nav`, a `<link rel="canonical">`; `/resources/index.html` links to all 11 categories plus `/food-pantries`; a category with zero entries renders the empty-state text.
- [ ] **Step 2:** Run it. Expected: FAIL.
- [ ] **Step 3:** Build the components: cards use `<h2>/<h3>` per listing, address as text, phone as `tel:` link (or plain text when null), website link with descriptive text, `SourceLine` ("Source: <name>"), county filter as links/anchors working without JS, group headings per county when more than one county present. Related-category links from `RESOURCE_CATEGORIES[...].related` at page bottom; crisis banner (call/text 988, 911 for emergencies) on treatment-detox, bridge-programs, naloxone and recovery-meetings pages.
- [ ] **Step 4:** Add the disclaimer paragraph (adapted from the existing food pantry legal note, same tone) at the bottom of `/resources` and category pages.
- [ ] **Step 5:** Run the test and `npm run a11y`. Expected: PASS.
- [ ] **Step 6:** Commit `feat: resource index and category pages`.

### Task 8: Transcribe packet listings (treatment, detox, bridge, meetings, naloxone)

**Files:**
- Create: `src/data/resources/surry/<category>/<slug>.json` for: packet pages 3-4 (treatment ministries and detox facilities, categorize as `treatment-detox`; mark `populations` and `programLength`/`cost` from the table), page 5 (treatment facilities servicing Surry), page 6 (3 bridge programs), pages 7-8 (AA/NA/Al-Anon schedule as one listing per meeting group in `recovery-meetings`, `hours` holding day/time), page 9 (Narcan locations in `naloxone`)
- Test: `scripts/resources.test.ts` (existing validation test)

**Interfaces:**
- Consumes: `resourceSchema`, `slugFor` (Task 6). All entries: `counties` set per the listing's actual address (out-of-area treatment centers use the correct state/county only if present in `SERVICE_AREAS`; otherwise add the county key to `SERVICE_AREAS` in `src/consts.ts`, and group non-Surry-located facilities under the packet's "Surry County residents may be referred" framing in `description`), `source: { name: "Surry County Office of Substance Abuse Recovery" }`.

- [ ] **Step 1:** Render packet pages to PNG with macOS PDFKit (OCR is unreliable on the multi-column tables) and read each page visually while transcribing. Keep images and OCR text outside the repo.
- [ ] **Step 2:** Write one JSON file per listing. Omit fields that are not legible rather than guessing; do not invent coordinates.
- [ ] **Step 3:** Geocode only addresses you can resolve with certainty; otherwise leave lat/lng unset (Review Focus 1).
- [ ] **Step 4:** Run `npm test`. Expected: PASS (all files validate).
- [ ] **Step 5 (verification pass, required for Tasks 8, 9 and 10):** Generate a checklist file outside the repo with one line per listing (name, address, phone, populations, program length, packet page number). Re-read each packet page image a second time, independently of the transcription, and tick every line only when all fields match. Fix mismatches. Any field that cannot be read with certainty is removed from the JSON and listed in the report instead of guessed.
- [ ] **Step 6:** Automated cross-checks: the count of listings per packet page equals the count of rows visible on that page; no two listings share a phone number unless the packet shows them sharing one; every phone parses with `toTelHref`; every address contains a state abbreviation and ZIP; every name appears verbatim in the OCR text of its page (catches transcription typos in names).
- [ ] **Step 7:** Final report to the user lists: listings transcribed, fields left blank as unreadable, and the ten phone numbers I am least sure of, so the user can spot-check them by calling or checking the organization's site.
- [ ] **Step 8:** Commit `feat: add treatment, detox, bridge, meeting and naloxone listings`.

### Task 9: Transcribe packet listings (community resources)

**Files:**
- Create: `src/data/resources/surry/<category>/<slug>.json` for packet pages 10-18: page 10 organizations offering assistance (categorize each into the best-fitting category; emergency, recreation and youth programs with no matching category go in `clothing-household` only if they are goods or financial help, otherwise `important-numbers`), page 11 utilities and energy (`utilities-energy`), page 12 food pantries (do not duplicate: cross-check against `src/data/pantries/nc/surry`; add only pantries missing there as pantry JSON files per `templates/pantry.json`), page 13 `weatherization-repair`, page 14 `prescription-assistance`, page 15 `clothing-household`, page 16 `employment`, page 17 housing assistance and page 18 shelters (`housing-shelters`)
- Test: `scripts/resources.test.ts`

**Interfaces:** same as Task 8.

- [ ] **Step 1:** Read pages 10-18 as images and transcribe as in Task 8, copying eligibility rules and hours into `eligibilityNotes`/`hours` in your own concise wording.
- [ ] **Step 2:** Run `npm test`. Expected: PASS. Run `npm run build` and confirm each category page lists its entries.
- [ ] **Step 3:** Commit `feat: add community resource listings from packet`.

### Task 10: Important numbers

**Files:**
- Create: `src/data/resources/surry/important-numbers/*.json` from packet pages 29-30
- Test: `scripts/resources.test.ts`

- [ ] **Step 1:** Transcribe each number as a listing (name, phone, optional address). Add 988, 911 and the NC Poison Control (1-800-222-1222) as crisis entries with `source: { name: "988 Suicide & Crisis Lifeline", url: "https://988lifeline.org" }` and the corresponding official source for the others.
- [ ] **Step 2:** Run `npm test`; commit `feat: add important numbers`.

### Task 11: Guides

**Files:**
- Create: `src/pages/guides/index.astro`, `src/pages/guides/[slug].astro`, `src/content/guides/*.mdx` (collection `guides` added to `src/content.config.ts` with schema `{ title, description, updated: date, sources: { name, url }[] min 1, related: string[] }`)
- Guides (original text, reading level about grade 8, one `h1` each): `naloxone-narcan-how-to-help`, `good-samaritan-law-north-carolina`, `responding-to-an-overdose`, `caring-for-yourself-while-loving-someone-with-addiction`, `signs-of-opioid-use`, `opioid-myths`, `hepatitis-c-basics`, `hiv-and-injection-drug-use`
- Test: `scripts/guides.test.ts`

**Interfaces:**
- Produces: routes `/guides` and `/guides/<slug>`; each guide ends with a "Sources" list rendered from frontmatter.

- [ ] **Step 1:** Write `guides.test.ts`: every guide has at least one source with an `https` URL, a unique description under 160 characters, and links to at least one `/resources/...` page that exists.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Write the guides from the packet's topics using plain, non-stigmatizing language ("person with a substance use disorder"), citing CDC, NC DHHS, SAMHSA, American Heart Association and similar primary sources by link. Do not reproduce packet or third-party wording, images or flyers. Overdose and Narcan guides lead with "Call 911".
- [ ] **Step 4:** Run `npm test` and `npm run a11y`. Expected: PASS.
- [ ] **Step 5:** Commit `feat: add community guides`.

### Task 12: Sources page, home page, navigation and internal links

**Files:**
- Create: `src/pages/about/sources.astro`
- Modify: `src/pages/index.astro` (category grid from `RESOURCE_CATEGORIES`, replaces the "More Resources Coming Soon" card), `src/components/Header.astro` and `src/components/Footer.astro` (links: Resources, Guides, Food Pantries, Sources), `src/pages/food-pantries.astro` (link to related resources: housing-shelters, utilities-energy)
- Test: `scripts/internal-links.test.ts`

- [ ] **Step 1:** Write `internal-links.test.ts`: after build, crawl `dist/**/*.html`, assert every internal `href` resolves to a built page or file, and `/about/sources` is linked from the footer.
- [ ] **Step 2:** Run. Expected: FAIL (page absent).
- [ ] **Step 3:** Sources page: names Surry County Office of Substance Abuse Recovery (114 West Atkins St., Dobson NC; 336-401-8270), states the packet date (updated 11/2023), explains that Corespark compiled listings from it and other public sources, links to each guide's sources, tells people to confirm details directly, and says how to report a correction (existing contact address from `Footer.astro`).
- [ ] **Step 4:** Home page: hero copy updated for the broader scope (keep "100% free"), grid of category cards with icons from `@iconify-json/mdi`, crisis strip (988 / 911) near the top.
- [ ] **Step 5:** Run `npm test` and `npm run a11y`. Expected: PASS.
- [ ] **Step 6:** Commit `feat: sources page, home category grid and internal links`.

---

## Phase 4: SEO

### Task 13: Head, structured data, sitemap, llms.txt

**Files:**
- Create: `src/components/Seo.astro`, `src/utils/seo.ts`, `public/llms.txt`
- Modify: `src/layouts/Layout.astro` (use `Seo`, remove `MetaHelper`/`BaseHead` duplication so there is one head implementation), `src/components/BaseHead.astro` and `MetaHelper.astro` (delete if unused), `public/robots.txt`, `astro.config.mjs` (sitemap `lastmod`, exclude 404)
- Test: `scripts/seo.test.ts`

**Interfaces:**
- Produces: `seo.ts` exports `buildTitle(page: string): string` (`"<page> | Corespark Community Center"`, no double suffix), `breadcrumbJsonLd(items: {name: string; path: string}[]): object`, `listingJsonLd(entry): object` (schema.org `LocalBusiness` or `Organization` with `address` text, `telephone` E.164, `url`), `organizationJsonLd(): object`.

- [ ] **Step 1:** Write `seo.test.ts`: `buildTitle` produces one suffix; `breadcrumbJsonLd` positions start at 1 with absolute URLs on `https://community.corespark.io`; `listingJsonLd` omits `telephone`/`address` when absent; after build, every HTML page has exactly one `<title>`, one `<meta name="description">` (50-160 chars), one canonical matching its path, `og:title`, `og:image` absolute, and parses its JSON-LD blocks; descriptions are unique across pages; `sitemap-index.xml` and `robots.txt` reference each other; 404 has `noindex`.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement. Each page passes a unique `description`. Category pages emit `BreadcrumbList`; listing cards emit JSON-LD per listing on category pages; home emits `Organization` and `WebSite`.
- [ ] **Step 4:** Write `public/llms.txt` summarizing the site, categories and data provenance (no multi-county expansion language). Fix the manifest `description` and `lang`. Ensure images have `alt`, `width`, `height`.
- [ ] **Step 5:** Run `npm test`, `npm run build`, and a Lighthouse run on `/`, `/resources/treatment-detox` and `/food-pantries` (mobile). Record scores for performance, accessibility, SEO in the commit body. Expected: SEO 100, accessibility 100, no CLS regressions.
- [ ] **Step 6:** Commit `feat: SEO metadata, structured data and llms.txt`.

---

## Phase 5: Final verification

### Task 14: Whole-site verification

- [ ] **Step 1:** `npm test` passes; `npm run build` has no warnings about missing images or links.
- [ ] **Step 2:** `npm run a11y` zero violations across every page, light and dark, 320px and 1280px.
- [ ] **Step 3:** Manual: keyboard-only walkthrough of home, a category page, a guide, and the food pantry map; 200% and 400% zoom; screen-reader spot check (VoiceOver) on one category page; reduced-motion on.
- [ ] **Step 4:** Offline check: install the PWA from `npm run preview`, go offline, load `/`, `/resources`, a category page and `/food-pantries`.
- [ ] **Step 5:** Grep confirms no `cartocdn`, no neon hex in UI code, no PDF or OCR files tracked (`git ls-files | grep -i pdf` is empty).
- [ ] **Step 6:** Update `README.md` with: how to add a resource listing, the schema, and how to run `npm test` and `npm run a11y`. Commit `docs: resource contribution guide`.
