// Draws the pencil cursor as it rolls around its own length, and writes src/lib/pencil-frames.ts.
// The lead sits on the axis, so it's in the same spot in every frame. Run: node scripts/make-cursor.mjs
import { writeFileSync } from "node:fs";
import sharp from "sharp";

const FRAMES = 12; // One sixth of a turn. The pencil has six matching sides, so this repeats without a jump.
const R = 8.5;
const mix = (a, b, t) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, "0")).join("");
const deg = Math.PI / 180;

async function frame(n) {
  const turn = (n / FRAMES) * 60;
  const part = (make) =>
    Array.from({ length: 5 }, (_, k) => turn - 60 + k * 60)
      .map((from) => [Math.max(0, from), Math.min(180, from + 60), from + 30])
      .filter(([from, to]) => to - from > 0.5)
      // Light comes from one side, so each face gets darker as it rolls away.
      .map(([from, to, middle]) => make(-R * Math.cos(from * deg), -R * Math.cos(to * deg), Math.min(1, Math.max(0, middle / 180))))
      .join("");
  const band = (x, w, light, dark) => part((a, b, t) => `<rect x="${x}" y="${a}" width="${w}" height="${b - a + 0.15}" fill="${mix(light, dark, t)}"/>${a > -R + 0.5 ? `<rect x="${x}" y="${a - 0.5}" width="${w}" height="1" fill="${mix(dark, "#1c1d3b", 0.3)}"/>` : ""}`);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><g transform="translate(6 6) rotate(45)">
    <path d="M0 0L21 ${-R}H67a6 6 0 0 1 6 6v${2 * R - 12}a6 6 0 0 1-6 6H21z" fill="#1c1d3b" stroke="#1c1d3b" stroke-width="5" stroke-linejoin="round"/>
    ${part((a, b, t) => `<path d="M0 0L21 ${a}V${b + 0.15}z" fill="${mix("#fff0da", "#eec391", t)}"/>`)}
    ${band(21, 34, "#ffec96", "#df9c00")}
    ${band(55, 6, "#f4f6fb", "#b4bccd")}
    ${band(61, 10, "#ffc4d3", "#f07f9c")}
    <path d="M-1 0L8 ${-R * 0.38}V${R * 0.38}z" fill="#1c1d3b" stroke="#1c1d3b" stroke-width="2" stroke-linejoin="round"/>
  </g></svg>`;
  return sharp(Buffer.from(svg), { density: 72 }).png({ palette: true, colours: 48 }).toBuffer();
}

const frames = await Promise.all(Array.from({ length: FRAMES }, (_, n) => frame(n)));
writeFileSync(
  "src/lib/pencil-frames.ts",
  `// Made by scripts/make-cursor.mjs\nexport const PENCIL_FRAMES = [\n${frames.map((f) => `  "data:image/png;base64,${f.toString("base64")}",`).join("\n")}\n];\n`,
);
writeFileSync("public/cursors/pencil@2x.png", frames[0]);
writeFileSync("public/cursors/pencil.png", await sharp(frames[0]).resize(32, 32).png().toBuffer());
console.log(`${FRAMES} frames, ${Math.round(frames.reduce((n, f) => n + f.length, 0) / 1024)} KB`);
if (process.argv[2]) {
  const big = await Promise.all(frames.map((f) => sharp(f).resize(192, 192, { kernel: "nearest" }).png().toBuffer()));
  await sharp({ create: { width: 192 * 6, height: 384, channels: 4, background: "#ffffff" } }).composite(big.map((input, i) => ({ input, left: (i % 6) * 192, top: Math.floor(i / 6) * 192 }))).png().toFile(process.argv[2]);
}
