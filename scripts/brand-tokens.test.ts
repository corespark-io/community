import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const css = readFileSync("src/styles/global.css", "utf8");

function balanced(source: string, openIndex: number): string {
  let depth = 0;
  for (let i = openIndex; i < source.length; i++) {
    if (source[i] === "{") depth++;
    if (source[i] === "}" && --depth === 0) return source.slice(openIndex + 1, i);
  }
  throw new Error("unbalanced braces");
}

const darkStart = css.indexOf("@media (prefers-color-scheme: dark)");
const darkBlock = darkStart === -1 ? "" : balanced(css, css.indexOf("{", darkStart));
const lightCss = darkStart === -1 ? css : css.replace(darkBlock, "");

function tokenIn(source: string, name: string): string | undefined {
  const m = source.match(new RegExp(`${name}\\s*:\\s*([^;]+);`));
  return m?.[1].trim();
}

const lightTokens: Record<string, string> = {
  "--accent-color": "#0066d6",
  "--tertiary-color": "#00B4D8",
  "--marker-color": "#D66F00",
  "--marker-color-dark": "#D89000",
  "--color-green": "#00854B",
  "--background-color": "#121428",
  "--color-background": "#ffffff",
  "--color-background-soft": "#f8f8f8",
  "--color-text": "#111111",
  "--color-heading": "#111111",
  "--card-bg": "#ffffff",
  "--input-bg": "#ffffff",
};

for (const [name, value] of Object.entries(lightTokens)) {
  test(`light token ${name} is ${value}`, () => {
    assert.equal(tokenIn(lightCss, name)?.toLowerCase(), value.toLowerCase());
  });
}

test("dark mode remaps accent to the tertiary color", () => {
  assert.equal(tokenIn(darkBlock, "--accent-color"), "var(--tertiary-color)");
});

test("focus ring is a 3px outline using the focus color", () => {
  assert.equal(tokenIn(lightCss, "--focus-ring"), "3px solid var(--focus-color)");
});

test("dark mode remaps background and card surfaces", () => {
  assert.equal(tokenIn(darkBlock, "--color-background")?.toLowerCase(), "#181818");
  assert.equal(tokenIn(darkBlock, "--card-bg")?.toLowerCase(), "#1e1e1e");
});

for (const name of [
  "--focus-color",
  "--input-border",
  "--color-border",
  "--color-text-soft",
  "--text-disclaimer",
  "--error-color",
]) {
  test(`${name} is defined in light and dark`, () => {
    assert.ok(tokenIn(lightCss, name), `${name} missing in light`);
    assert.ok(tokenIn(darkBlock, name), `${name} missing in dark`);
  });
}

test("Inter is declared as a variable font with a truetype format", () => {
  assert.match(css, /font-family:\s*['"]Inter['"]/);
  assert.match(css, /format\(['"]truetype['"]\)/);
  assert.match(css, /font-weight:\s*100 900/);
});

test("utility classes exist", () => {
  for (const cls of [".container", ".card", ".btn", ".btn-secondary", ".visually-hidden"]) {
    assert.ok(css.includes(cls), `${cls} missing from global.css`);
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

test("neon logo colors are not used in styles or components", () => {
  const neon = /#03fff6|#00a1ff|#00ff8f|\b3,\s*255,\s*246\b|\b0,\s*161,\s*255\b|\b0,\s*255,\s*143\b/i;
  const offenders = walk("src").filter(
    (f) => /\.(css|astro|ts|js)$/.test(f) && neon.test(readFileSync(f, "utf8")),
  );
  assert.deepEqual(offenders, []);
});

test("text is not clipped to a gradient", () => {
  const offenders = walk("src").filter(
    (f) => /\.(css|astro)$/.test(f) && /background-clip:\s*text/.test(readFileSync(f, "utf8")),
  );
  assert.deepEqual(offenders, []);
});

test("the hidden attribute always wins over component display rules", () => {
  assert.match(css, /\[hidden\]\s*\{\s*display:\s*none\s*!important;?\s*\}/);
});
