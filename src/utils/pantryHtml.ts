import {
  SERVICE_TYPES,
  SERVICES_OFFERED,
  SERVICE_AREAS,
  REQUIRED_DOCUMENTATION,
  FREQUENCY_OF_SERVICE,
} from "../consts.ts";
import { escapeHtml, formatTimeRange, allHoursClosed } from "./pantry.ts";
import { toTelHref } from "./phone.ts";

export interface PantryData {
  claimed?: boolean;
  id?: string;
  status?: string;
  name: string;
  logo?: string;
  location: { physical: string; latitude?: number; longitude?: number };
  contact?: { website?: string; phone?: string; email?: string };
  hours?: Record<string, string>;
  specialInstructions?: string;
  types?: string[];
  services?: string[];
  eligibility?: {
    serviceArea?: string[];
    documents?: string[];
    frequency?: { increment?: string; period?: string };
  };
}

export interface PantryRecord {
  id: string;
  data: PantryData;
}

const NO_INFO = `<span class="no-info">Not specified</span>`;
const DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
const PLACEHOLDER = /^\s*(n\/?a|none|-)?\s*$/i;

export function safeUrl(value: string | null | undefined): string | null {
  if (!value || PLACEHOLDER.test(value)) return null;
  try {
    const u = new URL(value);
    return u.protocol === "http:" || u.protocol === "https:" ? value : null;
  } catch {
    return null;
  }
}

function field(title: string, inner: string): string {
  return `<h4 class="pantry-field-title">${title}</h4>${inner}`;
}

function keyList(keys: string[] | undefined, labels: Record<string, string>): string {
  if (!keys || keys.length === 0) return `<p class="pantry-field-value">${NO_INFO}</p>`;
  return `<ul class="pantry-field-list">${keys.map((k) => `<li>${escapeHtml(labels[k] ?? k)}</li>`).join("")}</ul>`;
}

function hoursHtml(hours: Record<string, string> | undefined): string {
  if (allHoursClosed(hours)) return `<p class="pantry-field-value">${NO_INFO}</p>`;
  const items = DAYS.map((day) => {
    const label = day.charAt(0).toUpperCase() + day.slice(1);
    return `<li><span class="pantry-hours-label">${label}:</span> ${escapeHtml(formatTimeRange(hours?.[day]))}</li>`;
  }).join("");
  return `<ul class="pantry-field-list pantry-hours">${items}</ul>`;
}

function frequencyHtml(freq: { increment?: string; period?: string } | undefined): string {
  if (!freq || !freq.period) return NO_INFO;
  const periodLabel = FREQUENCY_OF_SERVICE[freq.period] ?? freq.period;
  if (freq.period === "AS_NEEDED") return escapeHtml(periodLabel);
  const n = parseInt(freq.increment ?? "", 10);
  if (n > 0) return escapeHtml(`${n === 1 ? "1 time" : `${n} times`} per ${periodLabel.toLowerCase()}`);
  return escapeHtml(periodLabel);
}

function instructionsHtml(text: string | undefined): string {
  if (!text || !text.trim()) return "";
  const items = text
    .split("\n")
    .filter((l) => l.trim())
    .map((l) => `<li>${escapeHtml(l)}</li>`)
    .join("");
  return field("Special instructions", `<ul class="pantry-field-list">${items}</ul>`);
}

export function contactHtml(data: PantryData): string {
  const links: string[] = [];
  const site = safeUrl(data.contact?.website);
  if (site) {
    links.push(
      `<a href="${escapeHtml(site)}" target="_blank" rel="noopener noreferrer" data-umami-event="pantry-website">Visit website<span class="visually-hidden"> (opens in a new tab)</span></a>`,
    );
  }
  const phone = data.contact?.phone?.trim();
  if (phone && !PLACEHOLDER.test(phone)) {
    const tel = toTelHref(phone);
    links.push(tel ? `<a href="${escapeHtml(tel)}" data-umami-event="pantry-call">Call ${escapeHtml(phone)}</a>` : `<span>Phone: ${escapeHtml(phone)}</span>`);
  }
  const email = data.contact?.email?.trim();
  if (email && !PLACEHOLDER.test(email) && email.includes("@")) {
    links.push(`<a href="mailto:${escapeHtml(email)}" data-umami-event="pantry-email">Email ${escapeHtml(email)}</a>`);
  }
  return links.length ? `<div class="pantry-contact">${links.join("")}</div>` : "";
}

/** Everything below the name and address: shared by the map popup and the list. */
export function pantryBodyHtml(p: PantryRecord): string {
  const d = p.data;
  const claimed = d.claimed === true || d.claimed === undefined;
  const status =
    claimed && d.id && d.status
      ? `<p class="pantry-status"><strong>Member status:</strong> <a href="/members/verify?id=${encodeURIComponent(d.id)}" target="_blank" rel="noopener noreferrer">${escapeHtml(
          d.status.charAt(0).toUpperCase() + d.status.slice(1).toLowerCase(),
        )}<span class="visually-hidden"> (opens in a new tab)</span></a></p>`
      : "";
  const unclaimed = claimed
    ? ""
    : `<div class="unclaimed-info"><p class="unclaimed-warning"><strong>Unclaimed pantry</strong></p>
<p>We are still working to collect information on this pantry. It may be inaccurate or incomplete.</p>
<p>Do you own or manage this pantry? <a href="https://corespark.io/community/forms/food-pantry/org-application" target="_blank" rel="noopener noreferrer">Claim it here<span class="visually-hidden"> (opens in a new tab)</span></a></p></div>`;

  return [
    status,
    contactHtml(d),
    unclaimed,
    field("Hours", hoursHtml(d.hours)),
    instructionsHtml(d.specialInstructions),
    field("Services", keyList(d.services, SERVICES_OFFERED)),
    field("Service type", keyList(d.types, SERVICE_TYPES)),
    field("Service area", keyList(d.eligibility?.serviceArea, SERVICE_AREAS)),
    field("Documents needed", keyList(d.eligibility?.documents, REQUIRED_DOCUMENTATION)),
    field("Visit frequency", `<p class="pantry-field-value">${frequencyHtml(d.eligibility?.frequency)}</p>`),
  ].join("");
}

/** Popup content for the map: name, share button, address, then the body. */
export function pantryPopupHtml(p: PantryRecord): string {
  const d = p.data;
  const logo =
    d.claimed === false && d.logo
      ? `<img class="pantry-logo" src="${escapeHtml(d.logo)}" alt="${escapeHtml(d.name)} logo" />`
      : "";
  return `${logo}<div class="popup-header"><h3 class="pantry-name-title">${escapeHtml(d.name)}</h3>
<button type="button" class="share-btn" data-pantry-id="${escapeHtml(p.id)}">Share<span class="visually-hidden"> ${escapeHtml(d.name)}</span></button></div>
<p class="pantry-address">${escapeHtml(d.location.physical)}</p>${pantryBodyHtml(p)}`;
}
