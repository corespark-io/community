import { test, before } from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { buildTo, read } from "./helpers/build.ts";

let dist = "";
before(() => {
  dist = buildTo("pwa");
});

// Workbox aborts the whole service worker install if any precached URL does not return 200,
// and the 404 page is served with a 404 status.
test("the service worker does not precache the 404 page or other noindex-only pages that error", () => {
  const sw = read(join(dist, "sw.js"));
  assert.ok(!/url:`404`/.test(sw), "404 must not be precached");
  assert.ok(!/url:`404\.html`/.test(sw), "404.html must not be precached");
});

test("the service worker precaches the main pages for offline use", () => {
  const sw = read(join(dist, "sw.js"));
  // Directory URLs ("/resources/") only match precache entries stored as "<dir>/index.html".
  for (const p of ["resources", "resources/housing-shelters", "food-pantries", "guides"]) {
    assert.ok(sw.includes(`url:\`${p}/index.html\``), `${p}/index.html should be precached`);
    assert.ok(!sw.includes(`url:\`${p}\``), `${p} must not be precached without index.html`);
  }
});
