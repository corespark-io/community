import { test, before } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { buildTo, htmlFiles, read } from "./helpers/build.ts";

// The project is "Blue Ridge Help" on blueridgehelp.org, sponsored by Corespark.
const OLD_NAME = /Corespark Community|Community Center|Community Services provided by Corespark|community\.corespark\.io|corespark-community/;

// Built pages include other organizations' names (e.g. "Reeves Community Center"), so only our own names count.
const OLD_NAME_BUILT = /Corespark Community|Community Services provided by Corespark|community\.corespark\.io|The Community Center App/;

function walk(dir: string, out: string[] = []): string[] {
  for (const n of readdirSync(dir)) {
    const f = join(dir, n);
    if (statSync(f).isDirectory()) walk(f, out);
    else out.push(f);
  }
  return out;
}

test("source files no longer use the old project name or domain", () => {
  const files = [
    ...walk("src").filter((f) => !f.startsWith("src/data/") && /\.(astro|ts|mdx|css)$/.test(f)),
    "astro.config.mjs",
    "package.json",
    "README.md",
    "public/llms.txt",
    "public/robots.txt",
    "scripts/generate-brand-assets.mjs",
  ];
  const offenders = files.filter((f) => OLD_NAME.test(readFileSync(f, "utf8")));
  assert.deepEqual(offenders, []);
});

let dist = "";
before(() => {
  dist = buildTo("rename");
});

test("built pages use Blue Ridge Help, the new domain and the new copyright", () => {
  const offenders: string[] = [];
  for (const f of htmlFiles(dist)) if (OLD_NAME_BUILT.test(read(f))) offenders.push(f.replace(dist, ""));
  assert.deepEqual(offenders, []);
  const home = read(`${dist}/index.html`);
  assert.match(home, /<title>Free Food, Housing &amp; Recovery Help in NW NC &amp; SW VA \| Blue Ridge Help<\/title>/);
  assert.match(home, /<link rel="canonical" href="https:\/\/blueridgehelp\.org\/"/);
  assert.match(home, /&copy; \d{4} Blue Ridge Help|© \d{4} Blue Ridge Help/);
});

test("the Corespark sponsorship lives on a sponsors page, linked from Sources, not on the home page or footer", () => {
  const sponsors = read(`${dist}/sponsors/index.html`);
  const main = sponsors.match(/<main[\s\S]*?<\/main>/)?.[0] ?? "";
  assert.match(main, /sponsored by\s+(<[^>]+>\s*)?Corespark/i);
  assert.match(main, /<img[^>]+src="\/assets\/sponsors\/corespark(-white)?\.webp"[^>]*alt="Corespark"/);
  assert.match(main, /href="https:\/\/corespark\.io"/);
  assert.match(sponsors, /<link rel="canonical" href="https:\/\/blueridgehelp\.org\/sponsors\/"/);

  const sources = read(`${dist}/about/sources/index.html`);
  assert.match(sources, /href="\/sponsors\/"/);

  for (const page of ["index.html", "about/sources/index.html", "sponsors/index.html"]) {
    const html = read(`${dist}/${page}`);
    const footer = html.match(/<footer[\s\S]*?<\/footer>/)?.[0] ?? "";
    assert.match(footer, /<a[^>]+href="\/sponsors\/"[^>]*>\s*Sponsors\s*<\/a>/, `${page} footer links to sponsors`);
    assert.doesNotMatch(footer, /sponsored by/i, `${page} footer`);
    const header = html.match(/<header[\s\S]*?<\/header>/)?.[0] ?? "";
    assert.doesNotMatch(header, /sponsors/i, `${page} masthead`);
  }
  const homeMain = read(`${dist}/index.html`).match(/<main[\s\S]*?<\/main>/)?.[0] ?? "";
  assert.doesNotMatch(homeMain, /sponsor/i);
});

test("manifest, sitemap and robots use the new name and domain", () => {
  const manifest = JSON.parse(read(`${dist}/manifest.webmanifest`));
  assert.match(manifest.name, /Blue Ridge Help/);
  assert.match(read(`${dist}/robots.txt`), /https:\/\/blueridgehelp\.org\/sitemap-index\.xml/);
  assert.match(read(`${dist}/sitemap-0.xml`), /https:\/\/blueridgehelp\.org\//);
});
