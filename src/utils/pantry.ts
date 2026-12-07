export function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function formatSingleTime(time: string): string {
  if (!time) return "";
  const [hour, minute] = time.split(":");
  const hourNum = parseInt(hour, 10);
  const ampm = hourNum >= 12 ? "PM" : "AM";
  const displayHour = hourNum % 12 === 0 ? 12 : hourNum % 12;
  return `${displayHour}:${minute} ${ampm}`;
}

export function formatTimeRange(range?: string | null): string {
  if (!range || range.toLowerCase() === "closed") return "Closed";
  if (range.toUpperCase() === "24_HOURS") return "Open 24 Hours";
  return range
    .split(",")
    .map((part) => {
      const trimmed = part.trim();
      const [start, end] = trimmed.split("-");
      if (!start || !end || !/^\d{1,2}:\d{2}$/.test(start.trim()) || !/^\d{1,2}:\d{2}$/.test(end.trim())) {
        return trimmed;
      }
      return `${formatSingleTime(start.trim())} - ${formatSingleTime(end.trim())}`;
    })
    .join(", ");
}

export function allHoursClosed(hours?: Record<string, string> | null): boolean {
  if (!hours) return true;
  return Object.values(hours).every((v) => !v || v.toLowerCase() === "closed");
}

export interface PantryLike {
  id: string;
  data: {
    name: string;
    location: { physical: string };
    services?: string[];
    types?: string[];
    eligibility?: { serviceArea?: string[]; documents?: string[] };
  };
}

export interface PantryFilter {
  query: string;
  services: string[];
  types: string[];
  areas: string[];
  docs: string[];
}

/** Text matches name or address; every selected service is required; any selected type/area/doc matches. */
export function filterPantries<T extends PantryLike>(pantries: T[], f: PantryFilter): T[] {
  const q = f.query.toLowerCase().trim();
  return pantries.filter(({ data }) => {
    const textMatch =
      q === "" || data.name.toLowerCase().includes(q) || data.location.physical.toLowerCase().includes(q);
    const servicesMatch = f.services.length === 0 || f.services.every((s) => data.services?.includes(s));
    const typesMatch = f.types.length === 0 || f.types.some((t) => data.types?.includes(t));
    const areasMatch = f.areas.length === 0 || f.areas.some((a) => data.eligibility?.serviceArea?.includes(a));
    const docsMatch = f.docs.length === 0 || f.docs.some((d) => data.eligibility?.documents?.includes(d));
    return textMatch && servicesMatch && typesMatch && areasMatch && docsMatch;
  });
}

const EARTH_RADIUS_M = 6371008.8;
const toRad = (deg: number) => (deg * Math.PI) / 180;
const toDeg = (rad: number) => (rad * 180) / Math.PI;

export function distanceMiles(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  const meters = 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
  return meters / 1609.344;
}

/** Closed ring of [lng, lat] points on a circle of `radiusMeters` around the center (GeoJSON order). */
export function circlePolygon(lat: number, lng: number, radiusMeters: number, steps = 64): [number, number][] {
  const d = radiusMeters / EARTH_RADIUS_M;
  const lat1 = toRad(lat);
  const lng1 = toRad(lng);
  const ring: [number, number][] = [];
  for (let i = 0; i < steps; i++) {
    const bearing = (2 * Math.PI * i) / steps;
    const lat2 = Math.asin(Math.sin(lat1) * Math.cos(d) + Math.cos(lat1) * Math.sin(d) * Math.cos(bearing));
    const lng2 =
      lng1 + Math.atan2(Math.sin(bearing) * Math.sin(d) * Math.cos(lat1), Math.cos(d) - Math.sin(lat1) * Math.sin(lat2));
    ring.push([toDeg(lng2), toDeg(lat2)]);
  }
  ring.push([...ring[0]]);
  return ring;
}
