import { test, before } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { buildTo, read } from "./helpers/build.ts";

const SLUGS = [
  "naloxone-narcan-how-to-help",
  "good-samaritan-law-north-carolina",
  "responding-to-an-overdose",
  "caring-for-yourself-while-loving-someone-with-addiction",
  "signs-of-opioid-use",
  "opioid-myths",
  "hepatitis-c-basics",
  "hiv-and-injection-drug-use",
];

let dist = "";
before(() => {
  dist = buildTo("guides");
});

test("every guide has one h1, a unique short description, https sources and a link to an existing resources page", () => {
  const descriptions = new Set<string>();
  for (const slug of SLUGS) {
    const html = read(join(dist, "guides", slug, "index.html"));
    assert.equal((html.match(/<h1[\s>]/g) ?? []).length, 1, `${slug} h1`);
    const desc = html.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? "";
    assert.ok(desc.length > 40 && desc.length < 160, `${slug} description length ${desc.length}`);
    assert.ok(!descriptions.has(desc), `${slug} description is not unique`);
    descriptions.add(desc);
    const sources = html.match(/<h2[^>]*>Sources<\/h2>\s*<ul[\s\S]*?<\/ul>/)?.[0] ?? "";
    assert.match(sources, /href="https:\/\//, `${slug} needs an https source`);
    const links = [...html.matchAll(/href="\/resources\/([a-z-]+)\/"/g)].map((m) => m[1]);
    assert.ok(links.length > 0, `${slug} links to a resources page`);
    for (const l of links) assert.ok(existsSync(join(dist, "resources", l, "index.html")), `${slug} -> ${l}`);
  }
});

test("overdose and naloxone guides lead with calling 911", () => {
  for (const slug of ["naloxone-narcan-how-to-help", "responding-to-an-overdose"]) {
    const html = read(join(dist, "guides", slug, "index.html"));
    const body = html.slice(html.indexOf("<h1"));
    assert.ok(body.indexOf("911") < 1200, `${slug} should mention 911 near the top`);
  }
});

test("the guides index lists every guide and no extra pages exist", () => {
  const html = read(join(dist, "guides", "index.html"));
  for (const slug of SLUGS) assert.ok(html.includes(`href="/guides/${slug}/"`), slug);
  const dirs = readdirSync(join(dist, "guides"), { withFileTypes: true }).filter((d) => d.isDirectory());
  assert.equal(dirs.length, SLUGS.length);
});
