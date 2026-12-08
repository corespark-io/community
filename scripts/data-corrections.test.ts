import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// Values confirmed by the site owner against the Surry recovery packet.
const json = (p: string) => JSON.parse(readFileSync(p, "utf8"));

test("ADACT has its phone number", () => {
  assert.equal(json("src/data/resources/surry/treatment-detox/adact.json").phone, "(336) 882-1026");
});

test("Hope Valley (Women's) address uses ZIP 27041", () => {
  assert.equal(
    json("src/data/resources/surry/treatment-detox/hope-valley-womens.json").address,
    "152 Hope Valley Rd., Pilot Mountain, NC 27041",
  );
});

test("Tri-County pantry uses the packet's address, phone and hours, with its supplied coordinates", () => {
  const p = json("src/data/pantries/nc/surry/tri-county-christian-crisis-ministry.json");
  assert.equal(p.location.physical, "290 North Bridge St., Elkin, NC 28621");
  assert.equal(p.contact.phone, "336-526-1089");
  assert.equal(p.hours.monday, "13:00 - 16:00");
  assert.equal(p.hours.wednesday, "09:00 - 12:00");
  assert.equal(p.hours.friday, "09:00 - 12:00");
  assert.equal(p.hours.tuesday, "");
  assert.match(p.specialInstructions, /first 20 clients/);
  assert.equal(p.location.latitude, 36.24790714740304);
  assert.equal(p.location.longitude, -80.85144721215569);
});
