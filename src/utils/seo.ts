import { BASE_URL } from "../consts.ts";
import { toTelHref } from "./phone.ts";

const SUFFIX = "Corespark Community Center";
export const SITE_NAME = "Corespark Community Center";

export function buildTitle(page: string): string {
  return page.includes(SUFFIX) ? page : `${page} | ${SUFFIX}`;
}

export function absoluteUrl(path: string): string {
  return new URL(path, BASE_URL).href;
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]): object {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

interface ListingLike {
  id: string;
  data: { name: string; description: string; address?: string; phone?: string; website?: string };
}

export function listingJsonLd(entry: ListingLike): object {
  const d = entry.data;
  const tel = toTelHref(d.phone)?.replace(/^tel:/, "").split(",")[0];
  const ld: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": d.address ? "LocalBusiness" : "Organization",
    name: d.name,
    description: d.description,
  };
  if (d.address) ld.address = { "@type": "PostalAddress", streetAddress: d.address };
  if (tel && tel.startsWith("+")) ld.telephone = tel;
  if (d.website) ld.url = d.website;
  return ld;
}

export function organizationJsonLd(): object {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE_NAME,
    url: BASE_URL,
    logo: absoluteUrl("/android-chrome-512x512.png"),
    parentOrganization: { "@type": "Organization", name: "Corespark", url: "https://corespark.io" },
  };
}

export function websiteJsonLd(): object {
  return { "@context": "https://schema.org", "@type": "WebSite", name: SITE_NAME, url: BASE_URL };
}

/** Serializes JSON-LD for an inline script tag; "<" is escaped so text can never close the tag. */
export function jsonLdScript(ld: object): string {
  return JSON.stringify(ld).replace(/</g, "\\u003c");
}
