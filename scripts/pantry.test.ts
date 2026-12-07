import { test } from "node:test";
import assert from "node:assert/strict";
import {
  escapeHtml,
  formatSingleTime,
  formatTimeRange,
  allHoursClosed,
  filterPantries,
  circlePolygon,
  distanceMiles,
} from "../src/utils/pantry.ts";

test("escapeHtml neutralizes markup and quotes", () => {
  assert.equal(escapeHtml(`<img src=x onerror="a()">&'`), "&lt;img src=x onerror=&quot;a()&quot;&gt;&amp;&#39;");
  assert.equal(escapeHtml(undefined), "");
  assert.equal(escapeHtml(5), "5");
});

test("formatSingleTime converts 24h to 12h", () => {
  assert.equal(formatSingleTime("00:00"), "12:00 AM");
  assert.equal(formatSingleTime("09:30"), "9:30 AM");
  assert.equal(formatSingleTime("12:00"), "12:00 PM");
  assert.equal(formatSingleTime("17:05"), "5:05 PM");
  assert.equal(formatSingleTime(""), "");
});

test("formatTimeRange handles closed, 24 hours, multiple ranges and junk", () => {
  assert.equal(formatTimeRange("closed"), "Closed");
  assert.equal(formatTimeRange(""), "Closed");
  assert.equal(formatTimeRange(undefined), "Closed");
  assert.equal(formatTimeRange("24_HOURS"), "Open 24 Hours");
  assert.equal(formatTimeRange("09:00-12:00"), "9:00 AM - 12:00 PM");
  assert.equal(formatTimeRange("09:00-12:00, 13:00-15:30"), "9:00 AM - 12:00 PM, 1:00 PM - 3:30 PM");
  assert.equal(formatTimeRange("by appointment"), "by appointment");
});

test("allHoursClosed is true for missing, empty or all-closed hours", () => {
  assert.equal(allHoursClosed(undefined), true);
  assert.equal(allHoursClosed({ monday: "", tuesday: "CLOSED" }), true);
  assert.equal(allHoursClosed({ monday: "09:00-12:00", tuesday: "closed" }), false);
});

const pantries = [
  { id: "a", data: { name: "Ashe Pantry", location: { physical: "1 Main St, Jefferson, NC 28640" }, services: ["FRESH_PRODUCE", "HOT_MEALS"], types: ["WALK_IN"], eligibility: { serviceArea: ["NC_ASHE"], documents: ["PHOTO_ID"] } } },
  { id: "b", data: { name: "Surry Pantry", location: { physical: "2 Oak Ave, Dobson, NC 27017" }, services: ["FRESH_PRODUCE"], types: ["DRIVE_THRU"], eligibility: { serviceArea: ["NC_SURRY"], documents: [] } } },
  { id: "c", data: { name: "Bare Minimum", location: { physical: "3 Elm St" } } },
];
const none = { query: "", services: [], types: [], areas: [], docs: [] };

test("filterPantries with no criteria returns everything", () => {
  assert.equal(filterPantries(pantries, none).length, 3);
});

test("filterPantries matches text on name and address, case-insensitively", () => {
  assert.deepEqual(filterPantries(pantries, { ...none, query: "DOBSON" }).map((p) => p.id), ["b"]);
  assert.deepEqual(filterPantries(pantries, { ...none, query: "ashe" }).map((p) => p.id), ["a"]);
});

test("filterPantries requires ALL selected services but ANY selected type or area", () => {
  assert.deepEqual(filterPantries(pantries, { ...none, services: ["FRESH_PRODUCE", "HOT_MEALS"] }).map((p) => p.id), ["a"]);
  assert.deepEqual(filterPantries(pantries, { ...none, types: ["WALK_IN", "DRIVE_THRU"] }).map((p) => p.id), ["a", "b"]);
  assert.deepEqual(filterPantries(pantries, { ...none, areas: ["NC_SURRY"] }).map((p) => p.id), ["b"]);
});

test("filterPantries tolerates pantries with no optional fields", () => {
  assert.deepEqual(filterPantries(pantries, { ...none, docs: ["PHOTO_ID"] }).map((p) => p.id), ["a"]);
  assert.equal(filterPantries(pantries, { ...none, query: "elm" }).length, 1);
});

test("circlePolygon returns a closed ring of [lng, lat] points around the center", () => {
  const ring = circlePolygon(36.4, -80.5, 8046.7, 32);
  assert.equal(ring.length, 33);
  assert.deepEqual(ring[0], ring[32]);
  for (const [lng, lat] of ring) {
    const miles = distanceMiles({ lat: 36.4, lng: -80.5 }, { lat, lng });
    assert.ok(Math.abs(miles - 5) < 0.05, `point ${lng},${lat} is ${miles} mi away`);
  }
});

test("distanceMiles is ~0 for the same point and sane for known distance", () => {
  assert.equal(distanceMiles({ lat: 36, lng: -80 }, { lat: 36, lng: -80 }), 0);
  const d = distanceMiles({ lat: 36.4956, lng: -80.6073 }, { lat: 36.2443, lng: -80.8495 }); // Mount Airy to Elkin
  assert.ok(d > 15 && d < 25, `got ${d}`);
});
