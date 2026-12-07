import { test, before } from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { readdirSync } from "node:fs";
import { buildTo, read } from "./helpers/build.ts";
import { RESOURCE_CATEGORIES } from "../src/consts.ts";

let dist = "";
before(() => {
  dist = buildTo("resource-pages");
});

const count = (html: string, re: RegExp) => (html.match(re) ?? []).length;

test("every category has a page with one h1, breadcrumb nav and canonical link", () => {
  for (const slug of Object.keys(RESOURCE_CATEGORIES)) {
    const html = read(join(dist, "resources", slug, "index.html"));
    assert.equal(count(html, /<h1[\s>]/g), 1, `${slug} h1`);
    assert.match(html, /<nav[^>]*aria-label="Breadcrumb"/, `${slug} breadcrumb`);
    assert.match(html, /<link rel="canonical" href="[^"]*\/resources\/[^"]+\/?"/, `${slug} canonical`);
    assert.match(html, /Disclaimer/, `${slug} disclaimer`);
  }
});

test("the index links to every category and the food pantry map", () => {
  const html = read(join(dist, "resources", "index.html"));
  for (const slug of Object.keys(RESOURCE_CATEGORIES)) {
    assert.ok(html.includes(`href="/resources/${slug}/"`), `missing link to ${slug}`);
  }
  assert.ok(html.includes('href="/food-pantries/"') || html.includes('href="/food-pantries"'));
  assert.equal(count(html, /<h1[\s>]/g), 1);
});

test("a category with no listings shows the empty state; others list their entries", (t) => {
  const withData = new Set(readdirSync("src/data/resources/surry"));
  const empty = Object.keys(RESOURCE_CATEGORIES).find((s) => !withData.has(s));
  if (!empty) {
    t.diagnostic("every category has data; empty state not exercised");
  } else {
    assert.match(read(join(dist, "resources", empty, "index.html")), /still adding listings/i);
  }
  for (const slug of withData) {
    const html = read(join(dist, "resources", slug, "index.html"));
    assert.doesNotMatch(html, /still adding listings/i, slug);
    assert.match(html, /Source:\s+Surry County Office of Substance Abuse Recovery/, slug);
    assert.doesNotMatch(html, /id="surry\//, "card ids must not contain slashes");
  }
});

test("crisis banner appears on crisis-related categories only", () => {
  for (const slug of ["treatment-detox", "bridge-programs", "naloxone", "recovery-meetings"]) {
    assert.match(read(join(dist, "resources", slug, "index.html")), /href="tel:988"/, slug);
  }
  assert.doesNotMatch(read(join(dist, "resources", "employment", "index.html")), /id="crisis-banner"/);
});

test("category pages link to related categories", () => {
  const html = read(join(dist, "resources", "treatment-detox", "index.html"));
  for (const r of RESOURCE_CATEGORIES["treatment-detox"].related) {
    assert.ok(html.includes(`href="/resources/${r}/"`), `related ${r}`);
  }
});
