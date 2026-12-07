// One-off brand asset generator (not part of the build). Run: node scripts/generate-brand-assets.mjs
//
// Input:  assets/brand-source/heart-neon-original.webp  (original neon artwork, 1024x1024)
// Output: public/ logo, wordmark, favicon, PWA and social images in the Corespark brand colors.
//
// The heart artwork is unchanged; only its gradient is remapped from the old neon stops
// (#03fff6 > #00a1ff > #00ff8f) to the website's brand stops (#00B4D8 > #0066D6 > #00854B).
// The wordmark is "Corespark Community" in Inter 500, like the website's wordmark
// (near-black with a subtle blue offset shadow; white with a teal shadow on dark).
import { readFileSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";

const heartB64 = readFileSync("assets/brand-source/heart-neon-original.webp").toString("base64");
const fontB64 = readFileSync("public/fonts/Inter/Inter-VariableFont_opsz,wght.ttf").toString("base64");

const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent("<canvas id=c></canvas>");

const result = await page.evaluate(
  async ({ heartB64, fontB64 }) => {
    const OLD = ["#03fff6", "#00a1ff", "#00ff8f"];
    const NEW = ["#00B4D8", "#0066D6", "#00854B"];
    const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    const grad = (stops, t) => {
      const s = stops.map(rgb);
      const seg = t < 0.5 ? 0 : 1;
      const u = t < 0.5 ? t * 2 : (t - 0.5) * 2;
      return s[seg].map((v, i) => v + (s[seg + 1][i] - v) * u);
    };
    const LUT = Array.from({ length: 256 }, (_, i) => grad(OLD, i / 255));
    const NEWLUT = Array.from({ length: 256 }, (_, i) => grad(NEW, i / 255));

    const load = (src) =>
      new Promise((res, rej) => {
        const im = new Image();
        im.onload = () => res(im);
        im.onerror = rej;
        im.src = src;
      });
    const heartImg = await load("data:image/webp;base64," + heartB64);
    const font = new FontFace("InterBrand", `url(data:font/ttf;base64,${fontB64})`, { weight: "500" });
    await font.load();
    document.fonts.add(font);

    // Recolor the heart
    const hc = new OffscreenCanvas(1024, 1024);
    const hx = hc.getContext("2d");
    hx.drawImage(heartImg, 0, 0, 1024, 1024);
    const data = hx.getImageData(0, 0, 1024, 1024);
    const d = data.data;
    for (let p = 0; p < d.length; p += 4) {
      if (d[p + 3] === 0) continue;
      let best = 0;
      let bestD = Infinity;
      for (let i = 0; i < 256; i++) {
        const c = LUT[i];
        const dist = (c[0] - d[p]) ** 2 + (c[1] - d[p + 1]) ** 2 + (c[2] - d[p + 2]) ** 2;
        if (dist < bestD) {
          bestD = dist;
          best = i;
        }
      }
      const n = NEWLUT[best];
      d[p] = n[0];
      d[p + 1] = n[1];
      d[p + 2] = n[2];
    }
    hx.putImageData(data, 0, 0);

    const toPng = async (canvas) => {
      const blob = await canvas.convertToBlob({ type: "image/png" });
      const buf = new Uint8Array(await blob.arrayBuffer());
      let s = "";
      for (const b of buf) s += String.fromCharCode(b);
      return btoa(s);
    };
    const toWebp = async (canvas) => {
      const blob = await canvas.convertToBlob({ type: "image/webp", quality: 0.95 });
      const buf = new Uint8Array(await blob.arrayBuffer());
      let s = "";
      for (const b of buf) s += String.fromCharCode(b);
      return btoa(s);
    };

    const scaled = (size, pad = 0, bg = null) => {
      const c = new OffscreenCanvas(size, size);
      const x = c.getContext("2d");
      x.imageSmoothingQuality = "high";
      if (bg) {
        x.fillStyle = bg;
        x.fillRect(0, 0, size, size);
      }
      const inner = size * (1 - 2 * pad);
      x.drawImage(hc, size * pad, size * pad, inner, inner);
      return c;
    };

    // Wordmark: heart + "Corespark" / "Community"
    const W = 1120;
    const H = 341;
    const wordmark = (ink, shadow) => {
      const c = new OffscreenCanvas(W, H);
      const x = c.getContext("2d");
      x.imageSmoothingQuality = "high";
      x.drawImage(hc, 0, 0, H, H);
      x.textBaseline = "alphabetic";
      const draw = (text, size, y) => {
        x.font = `500 ${size}px InterBrand`;
        x.fillStyle = shadow;
        x.fillText(text, H + 52 + 2, y + 2);
        x.fillStyle = ink;
        x.fillText(text, H + 52, y);
      };
      draw("Corespark", 150, 168);
      draw("Community", 112, 300);
      return c;
    };
    const light = wordmark("#111111", "#0066D6");
    const dark = wordmark("#fcfafa", "#00B4D8");

    const og = new OffscreenCanvas(1200, 630);
    const ox = og.getContext("2d");
    ox.fillStyle = "#ffffff";
    ox.fillRect(0, 0, 1200, 630);
    const ow = 1000;
    ox.imageSmoothingQuality = "high";
    ox.drawImage(light, (1200 - ow) / 2, (630 - (ow * H) / W) / 2, ow, (ow * H) / W);

    return {
      "logo.webp": await toWebp(hc),
      "logo_w_text.webp": await toWebp(light),
      "logo_w_text_white.webp": await toWebp(dark),
      "logo-192x192.webp": await toWebp(scaled(192)),
      "logo-512x512.webp": await toWebp(scaled(512)),
      "android-chrome-192x192.png": await toPng(scaled(192)),
      "android-chrome-512x512.png": await toPng(scaled(512)),
      // maskable: ~20% safe-zone padding on an opaque background
      "logo-maskable-512x512.png": await toPng(scaled(512, 0.2, "#ffffff")),
      "apple-touch-icon.png": await toPng(scaled(180, 0.1, "#ffffff")),
      "favicon-16x16.png": await toPng(scaled(16)),
      "favicon-32x32.png": await toPng(scaled(32)),
      "favicon-48x48.png": await toPng(scaled(48)),
      "logo-og.png": await toPng(og),
    };
  },
  { heartB64, fontB64 },
);
await browser.close();

for (const [name, b64] of Object.entries(result)) {
  if (name === "favicon-48x48.png") continue;
  writeFileSync(`public/${name}`, Buffer.from(b64, "base64"));
}

// favicon.ico containing 16, 32 and 48 px PNG images
const pngs = ["favicon-16x16.png", "favicon-32x32.png", "favicon-48x48.png"].map((n) => Buffer.from(result[n], "base64"));
const sizes = [16, 32, 48];
const header = Buffer.alloc(6 + 16 * pngs.length);
header.writeUInt16LE(0, 0);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(pngs.length, 4);
let offset = header.length;
pngs.forEach((png, i) => {
  const o = 6 + i * 16;
  header.writeUInt8(sizes[i], o);
  header.writeUInt8(sizes[i], o + 1);
  header.writeUInt8(0, o + 2);
  header.writeUInt8(0, o + 3);
  header.writeUInt16LE(1, o + 4);
  header.writeUInt16LE(32, o + 6);
  header.writeUInt32LE(png.length, o + 8);
  header.writeUInt32LE(offset, o + 12);
  offset += png.length;
});
writeFileSync("public/favicon.ico", Buffer.concat([header, ...pngs]));
console.log("generated", Object.keys(result).length - 1 + 1, "files");
