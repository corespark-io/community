import { test, before } from "node:test";
import assert from "node:assert/strict";
import { existsSync, statSync } from "node:fs";
import { join } from "node:path";
import { buildTo, htmlFiles, read } from "./helpers/build.ts";
import { RESOURCE_CATEGORIES } from "../src/consts.ts";

let dist = "";
before(() => {
  dist = buildTo("internal-links");
});

function resolves(href: string): boolean {
  const path = href.split("#")[0].split("?")[0];
  if (!path) return true;
  const full = join(dist, path);
  if (existsSync(full) && statSync(full).isFile()) return true;
  return existsSync(join(full, "index.html")) || existsSync(full + ".html");
}

test("every internal href in the built site resolves to a page or file", () => {
  const broken: string[] = [];
  for (const file of htmlFiles(dist)) {
    const html = read(file);
    for (const m of html.matchAll(/\shref="(\/[^"]*)"/g)) {
      if (m[1].startsWith("//")) continue;
      if (!resolves(m[1])) broken.push(`${file.replace(dist, "")} -> ${m[1]}`);
    }
  }
  assert.deepEqual(broken, []);
});

test("anchor targets used by county filters exist on their pages", () => {
  for (const file of htmlFiles(dist)) {
    const html = read(file);
    for (const m of html.matchAll(/\shref="#([^"]+)"/g)) {
      assert.ok(html.includes(`id="${m[1]}"`), `${file.replace(dist, "")} missing #${m[1]}`);
    }
  }
});

test("header links Resources, Guides and Food Pantries on every page", () => {
  const html = read(join(dist, "index.html"));
  const nav = html.match(/<nav aria-label="Primary"[\s\S]*?<\/nav>/)?.[0] ?? "";
  for (const href of ["/resources/", "/guides/", "/food-pantries/"]) assert.ok(nav.includes(`href="${href}"`), href);
});

test("footer links the sources page and every resource category", () => {
  const html = read(join(dist, "index.html"));
  const footer = html.match(/<footer[\s\S]*?<\/footer>/)?.[0] ?? "";
  assert.ok(footer.includes('href="/about/sources/"'));
  for (const slug of Object.keys(RESOURCE_CATEGORIES)) assert.ok(footer.includes(`href="/resources/${slug}/"`), slug);
});

test("sources page credits the Surry County Office of Substance Abuse Recovery", () => {
  const html = read(join(dist, "about", "sources", "index.html"));
  assert.match(html, /Surry County Office of Substance Abuse Recovery/);
  assert.match(html, /114 West Atkins St/);
  assert.match(html, /336-401-8270/);
  assert.match(html, /11\/2023|November 2023/);
  assert.equal((html.match(/<h1[\s>]/g) ?? []).length, 1);
  for (const g of ["naloxone-narcan-how-to-help", "opioid-myths"]) assert.ok(html.includes(`href="/guides/${g}/"`));
});

test("home page links every category, the guides, and shows the crisis strip", () => {
  const html = read(join(dist, "index.html"));
  for (const slug of Object.keys(RESOURCE_CATEGORIES)) assert.ok(html.includes(`href="/resources/${slug}/"`), slug);
  assert.ok(html.includes('href="/guides/"'));
  assert.ok(html.includes('href="tel:988"') && html.includes('href="tel:911"'));
  assert.doesNotMatch(html, /More Resources Coming Soon/);
  assert.match(html, /100% free/);
});

test("food pantry page links to related resources", () => {
  const html = read(join(dist, "food-pantries", "index.html"));
  for (const slug of ["housing-shelters", "utilities-energy"]) assert.ok(html.includes(`href="/resources/${slug}/"`), slug);
});

test("internal page links end in a slash so they match precached pages and canonical URLs", () => {
  const bad = new Set<string>();
  for (const file of htmlFiles(dist)) {
    for (const m of read(file).matchAll(/\shref="(\/[^"#?]*)"/g)) {
      const href = m[1];
      if (href.startsWith("//") || href === "/" || href.endsWith("/")) continue;
      if (/\.[a-z0-9]+$/i.test(href)) continue; // files such as /logo.webp, /manifest.webmanifest
      bad.add(href);
    }
  }
  assert.deepEqual([...bad], []);
});
