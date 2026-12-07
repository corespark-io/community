import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

const sources = walk("src").filter((f) => /\.(astro|ts|js|css)$/.test(f));

test("no Carto, Leaflet or unpkg references remain in src", () => {
  const offenders = sources.filter((f) => /cartocdn|carto\.com|leaflet|unpkg\.com/i.test(readFileSync(f, "utf8")));
  assert.deepEqual(offenders, []);
});

test("the map is loaded from the bundled maplibre-gl package, not a CDN", () => {
  const client = readFileSync("src/components/FoodPantry/map-client.ts", "utf8");
  assert.match(client, /from "maplibre-gl"/);
  assert.match(client, /BASEMAP_STYLE/);
});

test("the pantry page offers a skip link and a server-rendered list", () => {
  const astro = readFileSync("src/components/FoodPantry/Map.astro", "utf8");
  assert.match(astro, /Skip the map/);
  assert.match(astro, /id="pantry-list"/);
});
