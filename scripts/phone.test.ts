import { test } from "node:test";
import assert from "node:assert/strict";
import { toTelHref } from "../src/utils/phone.ts";

test("formats a standard US number", () => {
  assert.equal(toTelHref("(336) 401-8270"), "tel:+13364018270");
  assert.equal(toTelHref("828-434-8888"), "tel:+18284348888");
  assert.equal(toTelHref("336.835.2300"), "tel:+13368352300");
});

test("accepts a leading country code", () => {
  assert.equal(toTelHref("1-800-222-1222"), "tel:+18002221222");
  assert.equal(toTelHref("+1 (704) 333-4673"), "tel:+17043334673");
});

test("keeps an extension as a pause-dial suffix", () => {
  assert.equal(toTelHref("336-374-8363 x12"), "tel:+13363748363,12");
  assert.equal(toTelHref("(336) 374-8363 ext. 5"), "tel:+13363748363,5");
});

test("returns null for placeholders, empties and unusable values", () => {
  for (const v of ["N/A", "", "   ", "none", "call us", "401-8270", "123"]) {
    assert.equal(toTelHref(v), null, `value: ${JSON.stringify(v)}`);
  }
  assert.equal(toTelHref(undefined), null);
  assert.equal(toTelHref(null), null);
});

test("returns null when two numbers are given in one string", () => {
  assert.equal(toTelHref("336-401-8270 or 336-401-8271"), null);
});

test("three-digit service numbers (988, 911, 211) become tel links", () => {
  assert.equal(toTelHref("988"), "tel:988");
  assert.equal(toTelHref(" 911 "), "tel:911");
  assert.equal(toTelHref("211"), "tel:211");
  assert.equal(toTelHref("123"), null);
});
