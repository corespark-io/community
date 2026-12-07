// One-off brand asset generator (not part of the build). Run: node scripts/generate-brand-assets.mjs
//
// Input:  assets/brand-source/heart-neon-original.webp  (original neon artwork, 1024x1024)
// Output: public/ logo, wordmark, favicon, PWA and social images in the Corespark brand colors.
//
// The heart artwork is unchanged; the neon gradient is replaced with flat brand colors:
// everything is ink (near-black on light backgrounds, off-white on dark) except the
// mountain, which is the primary blue (#0066D6 on light, #00B4D8 on dark).
// The wordmark is "Blue Ridge Help" in Inter 500, like the website's wordmark
// (near-black with a subtle blue offset shadow; off-white with a teal shadow on dark).
import { readFileSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";

const heartB64 = readFileSync("assets/brand-source/heart-neon-original.webp").toString("base64");
const fontB64 = readFileSync("public/fonts/Inter/Inter-VariableFont_opsz,wght.ttf").toString("base64");

const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent("<canvas id=c></canvas>");

const result = await page.evaluate(
  async ({ heartB64, fontB64 }) => {
    const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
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

    // Source pixels + connected components, so the mountain can be colored on its own.
    const SIZE = 1024;
    const src = new OffscreenCanvas(SIZE, SIZE);
    const sx = src.getContext("2d");
    sx.drawImage(heartImg, 0, 0, SIZE, SIZE);
    const srcData = sx.getImageData(0, 0, SIZE, SIZE).data;
    const labels = new Int32Array(SIZE * SIZE);
    let next = 0;
    const stack = [];
    for (let i = 0; i < SIZE * SIZE; i++) {
      if (labels[i] || srcData[i * 4 + 3] === 0) continue;
      next++;
      labels[i] = next;
      stack.push(i);
      while (stack.length) {
        const q = stack.pop();
        const qx = q % SIZE;
        const qy = (q / SIZE) | 0;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const nx = qx + dx;
            const ny = qy + dy;
            if (nx < 0 || ny < 0 || nx >= SIZE || ny >= SIZE) continue;
            const n = ny * SIZE + nx;
            if (!labels[n] && srcData[n * 4 + 3] !== 0) {
              labels[n] = next;
              stack.push(n);
            }
          }
        }
      }
    }
    // The mountain body is the component under the middle of the artwork.
    const mountain = labels[450 * SIZE + 512];
    if (!mountain) throw new Error("could not find the mountain component");

    const heartCanvas = (ink, accent) => {
      const c = new OffscreenCanvas(SIZE, SIZE);
      const x = c.getContext("2d");
      const out = x.createImageData(SIZE, SIZE);
      const inkRgb = rgb(ink);
      const accentRgb = rgb(accent);
      for (let i = 0; i < SIZE * SIZE; i++) {
        const o = i * 4;
        const a = srcData[o + 3];
        if (a === 0) continue;
        const color = labels[i] === mountain ? accentRgb : inkRgb;
        out.data[o] = color[0];
        out.data[o + 1] = color[1];
        out.data[o + 2] = color[2];
        out.data[o + 3] = a;
      }
      x.putImageData(out, 0, 0);
      return c;
    };
    const hc = heartCanvas("#111111", "#0066D6");
    const hcDark = heartCanvas("#fcfafa", "#00B4D8");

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

    const scaled = (size, pad = 0, bg = null, from = hc) => {
      const c = new OffscreenCanvas(size, size);
      const x = c.getContext("2d");
      x.imageSmoothingQuality = "high";
      if (bg) {
        x.fillStyle = bg;
        x.fillRect(0, 0, size, size);
      }
      const inner = size * (1 - 2 * pad);
      x.drawImage(from, size * pad, size * pad, inner, inner);
      return c;
    };

    // Wordmark: heart + "Blue Ridge" / "Help"
    const W = 1120;
    const H = 341;
    const wordmark = (ink, shadow, heart) => {
      const c = new OffscreenCanvas(W, H);
      const x = c.getContext("2d");
      x.imageSmoothingQuality = "high";
      x.drawImage(heart, 0, 0, H, H);
      x.textBaseline = "alphabetic";
      // "Blue Ridge" on top; a smaller "Help" centered beneath it.
      const draw = (text, size, y, centerOn) => {
        x.font = `500 ${size}px InterBrand`;
        const left = centerOn ? centerOn.left + (centerOn.width - x.measureText(text).width) / 2 : H + 52;
        x.fillStyle = shadow;
        x.fillText(text, left + 2, y + 2);
        x.fillStyle = ink;
        x.fillText(text, left, y);
      };
      x.font = "500 124px InterBrand";
      const top = { left: H + 52, width: x.measureText("Blue Ridge").width };
      draw("Blue Ridge", 124, 185);
      draw("Help", 84, 285, top);
      return c;
    };
    const light = wordmark("#111111", "#0066D6", hc);
    const dark = wordmark("#fcfafa", "#00B4D8", hcDark);

    const og = new OffscreenCanvas(1200, 630);
    const ox = og.getContext("2d");
    ox.fillStyle = "#ffffff";
    ox.fillRect(0, 0, 1200, 630);
    const ow = 1000;
    ox.imageSmoothingQuality = "high";
    ox.drawImage(light, (1200 - ow) / 2, (630 - (ow * H) / W) / 2, ow, (ow * H) / W);

    return {
      "logo.webp": await toWebp(hc),
      "logo_dark.webp": await toWebp(hcDark),
      "logo_w_text.webp": await toWebp(light),
      "logo_w_text_white.webp": await toWebp(dark),
      // PWA / touch icons sit on an opaque white background so they read on any launcher
      "android-chrome-192x192.png": await toPng(scaled(192, 0.08, "#ffffff")),
      "android-chrome-512x512.png": await toPng(scaled(512, 0.08, "#ffffff")),
      // maskable: ~20% safe-zone padding on an opaque background
      "logo-maskable-512x512.png": await toPng(scaled(512, 0.2, "#ffffff")),
      "apple-touch-icon.png": await toPng(scaled(180, 0.1, "#ffffff")),
      "favicon-16x16.png": await toPng(scaled(16)),
      "favicon-32x32.png": await toPng(scaled(32)),
      "favicon-48x48.png": await toPng(scaled(48)),
      "favicon_dark-16x16.png": await toPng(scaled(16, 0, null, hcDark)),
      "favicon_dark-32x32.png": await toPng(scaled(32, 0, null, hcDark)),
      "favicon_dark-48x48.png": await toPng(scaled(48, 0, null, hcDark)),
      "logo-og.png": await toPng(og),
    };
  },
  { heartB64, fontB64 },
);
await browser.close();

for (const [name, b64] of Object.entries(result)) {
  if (/^favicon(_dark)?-48x48\.png$/.test(name) || name === "favicon_dark-16x16.png" || name === "favicon_dark-32x32.png") continue;
  writeFileSync(`public/${name}`, Buffer.from(b64, "base64"));
}

// favicon.ico (light) and favicon_dark.ico, each containing 16, 32 and 48 px PNG images
function writeIco(file, prefix) {
  const pngs = [16, 32, 48].map((n) => Buffer.from(result[`${prefix}-${n}x${n}.png`], "base64"));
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
  writeFileSync(file, Buffer.concat([header, ...pngs]));
}
writeIco("public/favicon.ico", "favicon");
writeIco("public/favicon_dark.ico", "favicon_dark");
console.log("generated brand assets");
