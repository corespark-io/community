import { test, before } from "node:test";
import assert from "node:assert/strict";
import { buildTo, htmlFiles, read } from "./helpers/build.ts";

let pages: string[] = [];
before(() => {
  pages = htmlFiles(buildTo("layout")).filter((f) => !f.endsWith("404.html"));
});

const count = (html: string, re: RegExp) => (html.match(re) ?? []).length;

test("each page has exactly one main landmark and one h1", () => {
  for (const f of pages) {
    const html = read(f);
    assert.equal(count(html, /<main[\s>]/g), 1, `${f}: <main> count`);
    assert.equal(count(html, /<h1[\s>]/g), 1, `${f}: <h1> count`);
  }
});

test("skip link targets #main and comes before the header", () => {
  for (const f of pages) {
    const html = read(f);
    const skip = html.indexOf('href="#main"');
    assert.ok(skip > -1, `${f}: no skip link`);
    assert.ok(skip < html.indexOf("<header"), `${f}: skip link must precede header`);
    assert.match(html, /<main[^>]*id="main"/, `${f}: main needs id`);
  }
});

test("primary nav is labelled and marks the current page", () => {
  const home = read(pages.find((f) => f.endsWith("/index.html") && !f.includes("/members/") && f.split("/").slice(-2)[0].startsWith("community-test"))!);
  assert.match(home, /<nav[^>]*aria-label="Primary"/);
  assert.match(home, /aria-current="page"/);
});

test("lists contain only list items (no headings inside ul)", () => {
  for (const f of pages) {
    const html = read(f);
    for (const m of html.matchAll(/<ul[^>]*>([\s\S]*?)<\/ul>/g)) {
      assert.ok(!/<h[1-6][\s>]/.test(m[1].replace(/<li[\s\S]*?<\/li>/g, "")), `${f}: heading directly inside <ul>`);
    }
  }
});

test("every page declares a unique non-empty description of reasonable length", () => {
  const seen = new Set<string>();
  for (const f of pages) {
    const m = read(f).match(/<meta name="description" content="([^"]*)"/);
    assert.ok(m && m[1].length >= 30, `${f}: description missing/short`);
    assert.ok(!seen.has(m![1]), `${f}: duplicate description`);
    seen.add(m![1]);
  }
});
