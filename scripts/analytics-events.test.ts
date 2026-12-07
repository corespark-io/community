import { test, before } from "node:test";
import assert from "node:assert/strict";
import { buildTo, htmlFiles, read } from "./helpers/build.ts";

let dist = "";
before(() => {
  dist = buildTo("analytics-events");
});

const links = (html: string) => [...html.matchAll(/<a\s[^>]*>/g)].map((m) => m[0]);

test("resource listing links carry Umami events with category and listing slug", () => {
  const html = read(`${dist}/resources/treatment-detox/index.html`);
  const a = links(html);
  const call = a.find((t) => /href="tel:/.test(t) && /data-umami-event="call"/.test(t));
  assert.ok(call, "tel link with call event");
  assert.match(call, /data-umami-event-category="treatment-detox"/);
  assert.match(call, /data-umami-event-listing="[a-z0-9-]+"/);
  assert.ok(a.some((t) => /google\.com\/maps/.test(t) && /data-umami-event="map"/.test(t)), "map event");
  assert.ok(a.some((t) => /target="_blank"/.test(t) && /data-umami-event="website"/.test(t)), "website event");
});

test("crisis banner and home crisis strip track 988 and 911 calls", () => {
  for (const page of ["resources/naloxone/index.html", "index.html"]) {
    const a = links(read(`${dist}/${page}`));
    for (const n of ["988", "911"]) {
      const t = a.find((x) => x.includes(`href="tel:${n}"`));
      assert.ok(t, `${page} ${n}`);
      assert.match(t, /data-umami-event="crisis-call"/, `${page} ${n}`);
      assert.match(t, new RegExp(`data-umami-event-number="${n}"`), `${page} ${n}`);
    }
  }
});

test("food pantry page tracks contact links, map buttons and location centering", () => {
  const html = read(`${dist}/food-pantries/index.html`);
  assert.match(html, /<button[^>]*id="center-on-user"[^>]*data-umami-event="pantry-center-on-me"|<button[^>]*data-umami-event="pantry-center-on-me"[^>]*id="center-on-user"/);
  assert.match(html, /<button[^>]*class="show-on-map[^"]*"[^>]*data-umami-event="pantry-show-on-map"|<button[^>]*data-umami-event="pantry-show-on-map"[^>]*class="show-on-map/);
  assert.match(html, /<a[^>]*href="tel:[^"]*"[^>]*data-umami-event="pantry-call"|<a[^>]*data-umami-event="pantry-call"[^>]*href="tel:/);
});

test("county jump links are tracked", () => {
  const html = read(`${dist}/resources/treatment-detox/index.html`);
  assert.ok(links(html).some((t) => /href="#county-/.test(t) && /data-umami-event="county-jump"/.test(t)));
});

test("event data never contains phone numbers, addresses or emails", () => {
  for (const f of htmlFiles(dist)) {
    const html = read(f);
    for (const m of html.matchAll(/data-umami-event[a-z-]*="([^"]*)"/g)) {
      assert.doesNotMatch(m[1], /@|\d{3}[-.\s]?\d{3,4}|\d+\s+\w+\s+(st|street|ave|rd|road|dr|blvd)\b/i, `${f}: ${m[0]}`);
    }
  }
});
