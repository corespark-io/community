import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { resourceSchema } from "../src/content/resourceSchema.ts";
import { RESOURCE_CATEGORIES, RESOURCE_COUNTIES } from "../src/consts.ts";
import { groupByCounty, slugFor, countyLabel } from "../src/utils/resources.ts";

const valid = {
  name: "Surry County Office of Substance Abuse Recovery",
  category: "important-numbers",
  counties: ["NC_SURRY"],
  address: "114 West Atkins St., Dobson, NC 27017",
  phone: "336-401-8270",
  description: "Recovery support and referrals.",
  source: { name: "Surry County Office of Substance Abuse Recovery" },
};

test("the categories from the packet exist with titles and valid related links", () => {
  const slugs = Object.keys(RESOURCE_CATEGORIES);
  assert.deepEqual(slugs.sort(), [
    "bridge-programs",
    "clothing-household",
    "community-programs",
    "employment",
    "free-meals",
    "housing-shelters",
    "important-numbers",
    "naloxone",
    "prescription-assistance",
    "recovery-meetings",
    "treatment-detox",
    "utilities-energy",
    "weatherization-repair",
  ]);
  for (const [slug, c] of Object.entries(RESOURCE_CATEGORIES)) {
    assert.ok(c.title && c.blurb && c.icon, `${slug} needs title, blurb and icon`);
    assert.ok(c.blurb.length <= 160, `${slug} blurb should fit a meta description`);
    for (const r of c.related) {
      assert.ok(r in RESOURCE_CATEGORIES, `${slug} relates to unknown ${r}`);
      assert.notEqual(r, slug);
    }
  }
});

test("schema accepts a complete listing and a listing without coordinates or contact", () => {
  assert.ok(resourceSchema.safeParse(valid).success);
  assert.ok(resourceSchema.safeParse({ name: "Bare", category: "naloxone", counties: ["NC_SURRY"], description: "x", source: { name: "s" } }).success);
});

test("schema rejects unknown category, unknown county, empty counties and missing source", () => {
  assert.ok(!resourceSchema.safeParse({ ...valid, category: "nope" }).success);
  assert.ok(!resourceSchema.safeParse({ ...valid, counties: ["NC_NOWHERE"] }).success);
  assert.ok(!resourceSchema.safeParse({ ...valid, counties: [] }).success);
  const { source: _s, ...noSource } = valid;
  assert.ok(!resourceSchema.safeParse(noSource).success);
});

test("schema rejects non-URL websites and out-of-range coordinates", () => {
  assert.ok(!resourceSchema.safeParse({ ...valid, website: "N/A" }).success);
  assert.ok(!resourceSchema.safeParse({ ...valid, latitude: 123, longitude: -80 }).success);
});

test("groupByCounty groups in service-area order, and returns an empty Map for no items", () => {
  assert.equal(groupByCounty([]).size, 0);
  const items = [
    { data: { counties: ["NC_YADKIN"] } },
    { data: { counties: ["NC_SURRY"] } },
    { data: { counties: ["NC_SURRY", "NC_YADKIN"] } },
  ];
  const grouped = groupByCounty(items);
  assert.deepEqual([...grouped.keys()], ["NC_SURRY", "NC_YADKIN"]);
  assert.equal(grouped.get("NC_SURRY")!.length, 2);
  assert.equal(grouped.get("NC_YADKIN")!.length, 2);
});

test("countyLabel and slugFor", () => {
  assert.equal(countyLabel("NC_SURRY"), "Surry County, NC");
  assert.equal(slugFor("Mary's House (Women)"), "marys-house-women");
  assert.equal(slugFor("  A  &  B  "), "a-b");
});

function walk(dir: string, out: string[] = []): string[] {
  let entries: string[] = [];
  try {
    entries = readdirSync(dir);
  } catch {
    return out;
  }
  for (const name of entries) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (name.endsWith(".json")) out.push(full);
  }
  return out;
}

test("every file under src/data/resources validates against the schema", () => {
  const files = walk("src/data/resources");
  const problems: string[] = [];
  const seen = new Set<string>();
  for (const f of files) {
    const parsed = resourceSchema.safeParse(JSON.parse(readFileSync(f, "utf8")));
    if (!parsed.success) problems.push(`${f}: ${parsed.error.issues.map((i) => i.path.join(".") + " " + i.message).join("; ")}`);
    const key = f.split("/").slice(-1)[0];
    assert.ok(!seen.has(key + f.split("/").slice(-2)[0]), `duplicate file ${f}`);
    seen.add(key + f.split("/").slice(-2)[0]);
    for (const c of parsed.success ? parsed.data.counties : []) assert.ok(c in RESOURCE_COUNTIES, `${f}: ${c}`);
  }
  assert.deepEqual(problems, []);
});

test("schema only accepts http(s) URLs for websites and sources", () => {
  assert.ok(!resourceSchema.safeParse({ ...valid, website: "javascript:alert(1)" }).success);
  assert.ok(!resourceSchema.safeParse({ ...valid, source: { name: "x", url: "data:text/html,hi" } }).success);
  assert.ok(resourceSchema.safeParse({ ...valid, website: "https://example.org" }).success);
});
