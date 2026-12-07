import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const required = [
  "logo.webp",
  "logo_w_text.webp",
  "logo_w_text_white.webp",
  "logo-192x192.webp",
  "logo-512x512.webp",
  "logo-og.png",
  "favicon.ico",
  "favicon-16x16.png",
  "favicon-32x32.png",
  "apple-touch-icon.png",
  "android-chrome-192x192.png",
  "android-chrome-512x512.png",
  "logo-maskable-512x512.png",
];

for (const f of required) {
  test(`public/${f} exists`, () => {
    assert.ok(existsSync(join("public", f)), `${f} missing`);
  });
}

test("the original artwork and the generator are kept so logos can be regenerated", () => {
  assert.ok(existsSync("assets/brand-source/heart-neon-original.webp"));
  assert.ok(existsSync("scripts/generate-brand-assets.mjs"));
});

test("the website's hexagon logo is not used for this site", () => {
  for (const f of ["logo.svg", "logo_dark.svg", "logo_w_text.svg", "logo_w_text_white.svg"]) {
    assert.ok(!existsSync(join("public", f)), `${f} should not exist; this site keeps the heart logo`);
  }
});

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

test("every /logo*, /favicon* and /android-chrome* path referenced in source exists", () => {
  const files = [...walk("src"), "astro.config.mjs"].filter((f) => /\.(astro|ts|js|mjs)$/.test(f));
  const missing: string[] = [];
  for (const f of files) {
    const text = readFileSync(f, "utf8");
    for (const m of text.matchAll(/["'`(]\/?((?:logo|favicon|android-chrome|apple-touch)[\w.-]*\.(?:webp|png|ico|svg))/g)) {
      if (!existsSync(join("public", m[1]))) missing.push(`${f}: ${m[1]}`);
    }
  }
  assert.deepEqual(missing, []);
});

test("manifest icons in astro.config.mjs point at existing files", () => {
  const cfg = readFileSync("astro.config.mjs", "utf8");
  const srcs = [...cfg.matchAll(/src:\s*'([^']+)'/g)].map((m) => m[1]);
  assert.ok(srcs.length >= 3, "expected 192, 512 and maskable icons");
  assert.match(cfg, /purpose:\s*'maskable'/);
  for (const s of srcs) assert.ok(existsSync(join("public", s)), `${s} missing from public/`);
});

test("pwa theme and background colors match the brand", () => {
  const cfg = readFileSync("src/pwa-config.ts", "utf8");
  assert.match(cfg, /themeColor:\s*"#0066d6"/i);
  assert.match(cfg, /backgroundColor:\s*"#ffffff"/i);
});
