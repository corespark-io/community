import { test } from "node:test";
import assert from "node:assert/strict";
import { pantryBodyHtml, pantryPopupHtml, safeUrl } from "../src/utils/pantryHtml.ts";

const full = {
  id: "nc-surry-test",
  data: {
    claimed: true,
    id: "abc",
    status: "Active",
    name: `Test <b>Pantry</b>`,
    location: { physical: "1 Main St, Dobson, NC 27017", latitude: 36.4, longitude: -80.7 },
    contact: { website: "https://example.org", phone: "(336) 401-8270", email: "hi@example.org" },
    hours: { monday: "09:00-12:00", tuesday: "closed" },
    specialInstructions: "Bring a bag\nUse the side door",
    types: ["WALK_IN"],
    services: ["FRESH_PRODUCE"],
    eligibility: { serviceArea: ["NC_SURRY"], documents: ["PHOTO_ID"], frequency: { increment: "2", period: "MONTH" } },
  },
};

const sparse = { id: "x", data: { name: "Bare", location: { physical: "3 Elm St" } } };

test("every data value is HTML-escaped", () => {
  const html = pantryPopupHtml(full as never);
  assert.ok(!html.includes("<b>Pantry</b>"));
  assert.ok(html.includes("Test &lt;b&gt;Pantry&lt;/b&gt;"));
});

test("full listing shows hours, services, area, documents and frequency", () => {
  const html = pantryBodyHtml(full as never);
  assert.match(html, /9:00 AM - 12:00 PM/);
  assert.match(html, /Fresh produce/);
  assert.match(html, /Surry County, NC/);
  assert.match(html, /Photo ID/);
  assert.match(html, /2 times per month/);
  assert.match(html, /href="tel:\+13364018270"/);
  assert.match(html, /href="mailto:hi@example.org"/);
});

test("a sparse listing never prints undefined, null or empty list markup", () => {
  const html = pantryPopupHtml(sparse as never);
  assert.ok(!/undefined|null|\[object/.test(html));
  assert.ok(!/<ul[^>]*>\s*<\/ul>/.test(html));
  assert.ok(html.includes("Bare"));
  assert.ok(html.includes("3 Elm St"));
});

test("unclaimed listings show the unclaimed notice, claimed ones do not", () => {
  const unclaimed = { id: "u", data: { ...sparse.data, claimed: false } };
  assert.match(pantryBodyHtml(unclaimed as never), /Unclaimed pantry/i);
  assert.ok(!/Unclaimed pantry/i.test(pantryBodyHtml(full as never)));
});

test("placeholder phones are not links; real phones are", () => {
  const na = { id: "n", data: { ...sparse.data, contact: { phone: "N/A", website: "N/A", email: "N/A" } } };
  const html = pantryBodyHtml(na as never);
  assert.ok(!html.includes("tel:"));
  assert.ok(!html.includes("mailto:"));
  assert.ok(!html.includes('href="N/A"'));
});

test("safeUrl only allows http(s)", () => {
  assert.equal(safeUrl("https://example.org/x"), "https://example.org/x");
  assert.equal(safeUrl("http://example.org"), "http://example.org");
  assert.equal(safeUrl("javascript:alert(1)"), null);
  assert.equal(safeUrl("N/A"), null);
  assert.equal(safeUrl(""), null);
  assert.equal(safeUrl(undefined), null);
});
