import { test, before } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { buildTo, htmlFiles, read } from "./helpers/build.ts";
import { buildTitle, breadcrumbJsonLd, listingJsonLd, organizationJsonLd } from "../src/utils/seo.ts";

const SITE = "https://community.corespark.io";

test("buildTitle adds exactly one suffix", () => {
  assert.equal(buildTitle("Housing & Shelters"), "Housing & Shelters | Corespark Community Center");
  assert.equal(buildTitle("Guides | Corespark Community Center"), "Guides | Corespark Community Center");
});

test("breadcrumbJsonLd numbers items from 1 with absolute URLs", () => {
  const ld = breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Resources", path: "/resources/" }]) as any;
  assert.equal(ld["@type"], "BreadcrumbList");
  assert.deepEqual(ld.itemListElement.map((i: any) => i.position), [1, 2]);
  assert.equal(ld.itemListElement[1].item, `${SITE}/resources/`);
});

test("listingJsonLd includes address and E.164 phone only when present", () => {
  const full = listingJsonLd({ id: "x", data: { name: "A", description: "d", address: "1 Main St, Dobson, NC 27017", phone: "336-401-8270", website: "https://a.org" } } as any) as any;
  assert.equal(full.telephone, "+13364018270");
  assert.equal(full.address.streetAddress, "1 Main St, Dobson, NC 27017");
  assert.equal(full.url, "https://a.org");
  const bare = listingJsonLd({ id: "y", data: { name: "B", description: "d" } } as any) as any;
  assert.ok(!("telephone" in bare) && !("address" in bare) && !("url" in bare));
  const multi = listingJsonLd({ id: "z", data: { name: "C", description: "d", phone: "336-1 or 336-2" } } as any) as any;
  assert.ok(!("telephone" in multi));
});

test("organizationJsonLd points at the site", () => {
  const ld = organizationJsonLd() as any;
  assert.equal(ld["@type"], "Organization");
  assert.equal(ld.url, SITE);
});

let dist = "";
before(() => {
  dist = buildTo("seo");
});

const one = (html: string, re: RegExp) => (html.match(re) ?? []).length;

test("every page has one title, one 50-160 char description, a matching canonical, og tags and valid JSON-LD", () => {
  const descriptions = new Map<string, string>();
  for (const file of htmlFiles(dist)) {
    const rel = file.replace(dist, "");
    const html = read(file);
    if (rel === "/404.html") continue;
    const path = rel.replace(/index\.html$/, "");
    assert.equal(one(html, /<title>/g), 1, `${rel} title`);
    assert.equal(one(html, /<meta name="description"/g), 1, `${rel} description count`);
    const desc = html.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? "";
    assert.ok(desc.length >= 50 && desc.length <= 160, `${rel} description length ${desc.length}`);
    assert.ok(!descriptions.has(desc), `${rel} duplicates the description of ${descriptions.get(desc)}`);
    descriptions.set(desc, rel);
    assert.equal(one(html, /<link rel="canonical"/g), 1, `${rel} canonical`);
    assert.ok(html.includes(`<link rel="canonical" href="${SITE}${path}"`), `${rel} canonical path`);
    assert.match(html, /<meta property="og:title"/, `${rel} og:title`);
    assert.match(html, /<meta property="og:image" content="https:\/\//, `${rel} og:image`);
    for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
      assert.doesNotThrow(() => JSON.parse(m[1]), `${rel} JSON-LD parses`);
    }
  }
});

test("404 and the member verify page are noindex and stay out of the sitemap", () => {
  assert.match(read(join(dist, "404.html")), /<meta name="robots" content="noindex/);
  const sitemap = read(join(dist, "sitemap-0.xml"));
  assert.ok(!sitemap.includes("/404"), "404 in sitemap");
  assert.ok(!sitemap.includes("/members/verify"), "verify in sitemap");
  assert.ok(sitemap.includes(`${SITE}/resources/treatment-detox/`));
  assert.match(sitemap, /<lastmod>/);
});

test("robots.txt points at the sitemap index and the index lists the sitemap", () => {
  assert.match(read(join(dist, "robots.txt")), /Sitemap: https:\/\/community\.corespark\.io\/sitemap-index\.xml/);
  assert.match(read(join(dist, "sitemap-index.xml")), /sitemap-0\.xml/);
});

test("category pages emit BreadcrumbList and per-listing JSON-LD; home emits Organization and WebSite", () => {
  const cat = read(join(dist, "resources", "housing-shelters", "index.html"));
  assert.match(cat, /"@type":"BreadcrumbList"/);
  assert.match(cat, /"@type":"(LocalBusiness|Organization)"/);
  const home = read(join(dist, "index.html"));
  assert.match(home, /"@type":"Organization"/);
  assert.match(home, /"@type":"WebSite"/);
});

test("images have alt, width and height", () => {
  const bad: string[] = [];
  for (const file of htmlFiles(dist)) {
    for (const m of read(file).matchAll(/<img\b[^>]*>/g)) {
      const tag = m[0];
      if (!/\salt=/.test(tag) || !/\swidth=/.test(tag) || !/\sheight=/.test(tag)) bad.push(`${file.replace(dist, "")}: ${tag.slice(0, 80)}`);
    }
  }
  assert.deepEqual(bad, []);
});

test("llms.txt and the manifest are present and well formed", () => {
  const llms = read(join(dist, "llms.txt"));
  assert.match(llms, /^# /);
  assert.ok(!/counties|expan/i.test(llms.replace(/Surry County/g, "")), "no expansion language");
  assert.ok(existsSync(join(dist, "manifest.webmanifest")));
  const manifest = JSON.parse(read(join(dist, "manifest.webmanifest")));
  assert.ok(manifest.description && manifest.lang);
});

test("JSON-LD text cannot break out of its script tag", async () => {
  const { jsonLdScript } = await import("../src/utils/seo.ts");
  const out = jsonLdScript({ name: "</script><script>alert(1)</script>" });
  assert.ok(!out.includes("</script>") && !out.includes("<"));
  assert.equal(JSON.parse(out).name, "</script><script>alert(1)</script>");
});
