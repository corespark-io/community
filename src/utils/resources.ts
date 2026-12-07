import { RESOURCE_COUNTIES } from "../consts.ts";

export function countyLabel(key: string): string {
  return RESOURCE_COUNTIES[key] ?? key;
}

export function slugFor(name: string): string {
  return name
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Group items by county, in service-area order. Items in several counties appear in each. */
export function groupByCounty<T extends { data: { counties: string[] } }>(items: T[]): Map<string, T[]> {
  const grouped = new Map<string, T[]>();
  for (const key of Object.keys(RESOURCE_COUNTIES)) {
    const inCounty = items.filter((i) => i.data.counties.includes(key));
    if (inCounty.length) grouped.set(key, inCounty);
  }
  return grouped;
}
