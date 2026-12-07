import { test } from "node:test";
import assert from "node:assert/strict";
import { buildTo, htmlFiles, read } from "./helpers/build.ts";

const SRC = "https://analytics.cspark.cc/telemetry.js";

test("with PUBLIC_UMAMI_WEBSITE_ID set, every page has the Umami script once", () => {
  const dir = buildTo("umami-on", { PUBLIC_UMAMI_WEBSITE_ID: "test-id" });
  const pages = htmlFiles(dir);
  assert.ok(pages.length > 3);
  for (const f of pages) {
    const html = read(f);
    assert.equal(html.split(SRC).length - 1, 1, `${f} should include the script exactly once`);
    assert.match(html, /data-website-id="test-id"/, f);
    assert.match(html, /<script[^>]*\bdefer\b[^>]*telemetry\.js/, `${f} script must be deferred`);
  }
});

test("without the env var no page loads analytics", () => {
  const dir = buildTo("umami-off");
  for (const f of htmlFiles(dir)) {
    assert.ok(!read(f).includes("analytics.cspark.cc"), f);
  }
});

test("Simple Analytics is gone everywhere", () => {
  const dir = buildTo("umami-sa");
  for (const f of htmlFiles(dir)) {
    assert.ok(!/simpleanalytics/i.test(read(f)), `${f} still references Simple Analytics`);
  }
});
