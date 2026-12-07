import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  BASEMAP_STYLE,
  TILE_ORIGIN,
  BASEMAP_ATTRIBUTION,
  tileCachePattern,
} from "../src/utils/basemap.ts";

test("style URLs are https and carry no key, token or apikey", () => {
  for (const url of Object.values(BASEMAP_STYLE)) {
    assert.match(url, /^https:\/\//);
    assert.doesNotMatch(url, /key=|apikey|token|access_token/i);
  }
});

test("light and dark styles are distinct", () => {
  assert.notEqual(BASEMAP_STYLE.light, BASEMAP_STYLE.dark);
  assert.equal(BASEMAP_STYLE.light, "https://tiles.openfreemap.org/styles/positron");
  assert.equal(BASEMAP_STYLE.dark, "https://tiles.openfreemap.org/styles/dark");
});

test("tile cache pattern matches tiles, sprites and fonts on the tile origin", () => {
  const re = tileCachePattern();
  assert.equal(TILE_ORIGIN, "https://tiles.openfreemap.org");
  assert.ok(re.test(`${TILE_ORIGIN}/planet/20261122_124456_pt/8/70/100.pbf`));
  assert.ok(re.test(`${TILE_ORIGIN}/styles/positron`));
  assert.ok(re.test(`${TILE_ORIGIN}/fonts/Noto%20Sans%20Regular/0-255.pbf`));
});

test("tile cache pattern does not match Carto or other hosts", () => {
  const re = tileCachePattern();
  assert.ok(!re.test("https://a.basemaps.cartocdn.com/rastertiles/voyager/1/1/1.png"));
  assert.ok(!re.test("https://tiles.openfreemap.org.evil.example/planet/1.pbf"));
});

test("attribution credits OpenStreetMap and OpenFreeMap", () => {
  assert.match(BASEMAP_ATTRIBUTION, /OpenStreetMap/);
  assert.match(BASEMAP_ATTRIBUTION, /OpenFreeMap/);
});

test("astro.config.mjs no longer caches Carto and uses the basemap pattern", () => {
  const cfg = readFileSync("astro.config.mjs", "utf8");
  assert.ok(!/cartocdn/i.test(cfg), "cartocdn still referenced in astro.config.mjs");
  assert.match(cfg, /tileCachePattern\(\)/);
});
