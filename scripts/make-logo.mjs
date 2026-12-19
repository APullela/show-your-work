// Puts a new logo everywhere: the 3D logo, the browser tab, the phone icon and the link preview.
// Save the picture as brand/logo.png (big, with a see-through background), then run: npm run logo
import { writeFileSync } from "node:fs";
import sharp from "sharp";

const source = process.argv[2] ?? "brand/logo.png";
const clear = { r: 0, g: 0, b: 0, alpha: 0 };
const art = await sharp(source).ensureAlpha().trim({ background: clear, threshold: 10 }).png().toBuffer();
const logo = await sharp(art).resize({ width: 640, height: 640, fit: "inside" }).webp({ quality: 90, alphaQuality: 100 }).toBuffer({ resolveWithObject: true });
writeFileSync("public/logo.webp", logo.data);

// The solid stretches of the picture along a few rows and columns. They fill in the edge when the logo is seen from the side.
const { data, info } = await sharp(logo.data).raw().toBuffer({ resolveWithObject: true });
const solid = (x, y) => data[(y * info.width + x) * info.channels + 3] > 200;
function strips(across, along, test) {
  return [0.01, 0.04, 0.1, 0.2, 0.3, 0.5, 0.7, 0.9, 0.96, 0.99].flatMap((at) => {
    const line = Math.round(at * (across - 1));
    const runs = [];
    for (let i = 0, from = -1; i <= along; i++) {
      const on = i < along && test(line, i);
      if (on && from < 0) from = i;
      if (!on && from >= 0) { if (i - from > along * 0.03) runs.push([at, from / along, i / along].map((v) => Number(v.toFixed(3)))); from = -1; }
    }
    return runs;
  });
}
const rows = strips(info.height, info.width, (y, x) => solid(x, y));
const columns = strips(info.width, info.height, (x, y) => solid(x, y));
writeFileSync("src/lib/logo.json", JSON.stringify({ width: info.width, height: info.height, rows, columns }) + "\n");

const inside = (size) => sharp(art).resize({ width: size, height: size, fit: "contain", background: clear }).png().toBuffer();
await sharp(await inside(256)).toFile("src/app/icon.png");
await sharp({ create: { width: 180, height: 180, channels: 4, background: "#ffd23f" } }).composite([{ input: await inside(150) }]).png().toFile("src/app/apple-icon.png");
// The link preview keeps its words. The logo goes on a white card over the old one.
const card = Buffer.from('<svg width="340" height="340"><rect x="5" y="5" width="330" height="330" rx="74" fill="#fff" stroke="#1c1d3b" stroke-width="10"/></svg>');
const preview = await sharp("src/app/opengraph-image.png")
  .composite([{ input: { create: { width: 344, height: 344, channels: 4, background: "#ffd23f" } }, left: 78, top: 143 }, { input: card, left: 80, top: 145 }, { input: await inside(270), left: 115, top: 180 }])
  .png().toBuffer();
writeFileSync("src/app/opengraph-image.png", preview);
console.log(`Logo is in place: ${info.width} x ${info.height}, ${Math.round(logo.data.length / 1024)} KB.`);
