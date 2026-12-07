/**
 * Turns a US phone number string into a `tel:` href, or null when the value is not a
 * single dialable number (placeholders like "N/A", partial numbers, several numbers).
 * Extensions ("x12", "ext. 5") become a pause-dial suffix: tel:+13363748363,12
 */
export function toTelHref(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const value = raw.trim();
  if (!value) return null;
  if (/^(211|311|411|511|611|711|811|911|988)$/.test(value)) return `tel:${value}`;

  const extMatch = value.match(/\s*(?:x|ext\.?|extension)\s*(\d{1,6})\s*$/i);
  const ext = extMatch?.[1];
  const main = extMatch ? value.slice(0, extMatch.index) : value;

  // Reject strings that contain more than one number-like group separated by words.
  if (/[a-z]/i.test(main)) return null;
  const digits = main.replace(/\D/g, "");
  if (digits.length > 11) return null;

  let national: string;
  if (digits.length === 10) national = digits;
  else if (digits.length === 11 && digits.startsWith("1")) national = digits.slice(1);
  else return null;

  return `tel:+1${national}${ext ? `,${ext}` : ""}`;
}
