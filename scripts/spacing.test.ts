import { test, before } from "node:test";
import assert from "node:assert/strict";
import { buildTo, htmlFiles, read } from "./helpers/build.ts";

let dist = "";
before(() => {
  dist = buildTo("spacing");
});

// A letter, digit or punctuation mark touching an inline tag means a space was lost
// (e.g. "call<a>911</a>" renders as "call911").
const GLUED_BEFORE = /[A-Za-z0-9,;:?!](<(?:a|strong|em|b|i|time)[\s>])/;
const GLUED_AFTER = /(<\/(?:a|strong|em|b|i|time)>)[A-Za-z0-9]/;

test("no words are glued to neighbouring inline elements", () => {
  const offenders: string[] = [];
  for (const file of htmlFiles(dist)) {
    const html = read(file).replace(/<script[\s\S]*?<\/script>/g, "").replace(/<style[\s\S]*?<\/style>/g, "");
    const body = html.slice(html.indexOf("<body"));
    for (const re of [GLUED_BEFORE, GLUED_AFTER]) {
      const m = body.match(re);
      if (m) offenders.push(`${file.replace(dist, "")}: ...${body.slice(Math.max(0, m.index! - 30), m.index! + 50).replace(/\s+/g, " ")}`);
    }
  }
  assert.deepEqual(offenders, []);
});
