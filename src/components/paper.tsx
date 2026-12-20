"use client";
import { useEffect, useRef } from "react";

/** "waves" are hand-cut contours in two corners, "arcs" are neat rings, "hills" roll along the bottom under a sun. */
export type Look = "waves" | "arcs" | "hills";
const LOOKS: Look[] = ["waves", "arcs", "hills"];

/**
 * Stacked sheets of colored school paper behind a page or section, kept to the edges so the middle stays calm to read on.
 * They drift slowly and swell a little under the pencil. One hidden WebGL canvas draws all of them, and only the ones on
 * screen. Without WebGL the plain dots stay. `plain` leaves out the little cut-out shapes in the margins.
 */
export function Paper({ look, plain = false }: { look?: Look; plain?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => add(canvas.current!, look, plain), [look, plain]);
  return <div className="paper no-print" aria-hidden><canvas ref={canvas} /></div>;
}

const FRAME_MS = 42;
const CONTENT = 1050;

const SHADER = `#version 300 es
precision highp float;
uniform vec2 size, mouse;
uniform vec3 pal[6];
uniform float time, seed, lift, scale, look, margin;
out vec4 color;
const vec3 INK = vec3(0.11, 0.114, 0.23);

float wave(vec2 p) {
  p = p / 210.0 + seed;
  p += 0.55 * sin(p.yx * 1.3 + time + seed);
  p += 0.28 * cos(p.yx * 2.3 - time * 0.8);
  return sin(p.x) * cos(p.y * 0.9);
}
// How many sheets are stacked at this spot. Below 1 is the page itself.
float stack(vec2 px) {
  float unit = clamp(min(size.x * 0.42, size.y * 0.72), 150.0, 620.0), sheet = unit * 0.15, h;
  float breathe = sin(time * 1.6 + seed) * 0.18;
  vec2 right = px - vec2(size.x + unit * 0.06, -unit * 0.1), left = px - vec2(-unit * 0.1, size.y + unit * 0.12);
  if (look < 0.5) {
    float bend = wave(px) * unit * 0.13;
    h = max(unit * 0.86 - length(right * vec2(0.82, 1.0)) + bend, unit * 0.66 - length(left * vec2(0.8, 1.05)) - bend) / sheet;
  } else if (look < 1.5) {
    h = max(unit * 0.84 - length(right), unit * 0.62 - length(left)) / sheet + breathe;
  } else {
    float x = px.x / unit;
    float ground = unit * 0.3 + unit * 0.13 * sin(x * 2.1 + seed + time) + unit * 0.06 * sin(x * 4.7 - time * 1.3 + seed) + unit * 0.2 * pow(abs(px.x / size.x - 0.5) * 2.0, 2.0);
    h = max((ground - (size.y - px.y)) / (sheet * 0.8), (unit * 0.62 - length(right)) / sheet + breathe);
  }
  vec2 away = px - mouse;
  h += lift * exp(-dot(away, away) / 15000.0) * smoothstep(-1.5, 0.0, h);
  return clamp(1.0 + h, 0.5, 5.99);
}
float line(float d, float thick) { return 1.0 - smoothstep(thick - 0.5 / scale, thick + 0.5 / scale, abs(d)); }
float every(float v, float gap) { return (fract(v / gap + 0.5) - 0.5) * gap; }

// What's printed on each sheet: graph paper, dots, ruled lines, plus signs.
float print(vec2 px, float sheet) {
  if (sheet < 0.5) return max(line(every(px.x, 26.0), 0.5), line(every(px.y, 26.0), 0.5)) * 0.55;
  if (sheet < 1.5) return 0.0;
  if (sheet < 2.5) return line(length(vec2(every(px.x, 14.0), every(px.y, 14.0))), 1.5) * 1.4;
  if (sheet < 3.5) return line(every(px.x + px.y, 15.0), 1.1);
  if (sheet < 4.5) { vec2 q = abs(vec2(every(px.x, 24.0), every(px.y, 24.0))); return step(max(q.x, q.y), 4.0) * step(min(q.x, q.y), 0.9) * 1.3; }
  return 0.0;
}
float grain(vec2 p) { return fract(sin(dot(floor(p), vec2(12.9898, 78.233))) * 43758.5453) - 0.5; }

// Little cut-outs: plus, ring, triangle, half circle, equals.
float cutout(vec2 p, float kind) {
  vec2 q = abs(p);
  if (kind < 0.5) return min(max(q.x - 13.0, q.y - 4.2), max(q.x - 4.2, q.y - 13.0));
  if (kind < 1.5) return abs(length(p) - 9.5) - 3.8;
  if (kind < 2.5) return max(q.x * 0.866 + p.y * 0.5, -p.y) - 7.0;
  if (kind < 3.5) return max(length(p) - 14.0, -p.y - 3.0);
  return max(q.x - 12.0, abs(q.y - 6.0) - 3.4);
}

void main() {
  vec2 px = vec2(gl_FragCoord.x, size.y * scale - gl_FragCoord.y) / scale;
  float h = stack(px), sheet = floor(h);
  bool dark = pal[0].r < 0.2;
  vec3 mark = dark ? vec3(1.0) : INK;
  float wide = max(fwidth(h), 0.0001), in_ = fract(h) / wide;
  vec3 paper = pal[int(sheet)];
  paper = mix(paper, mark, print(px, sheet) * (dark ? 0.05 : 0.085));
  // Sheets above, toward the light at the top right, throw a tight shadow and a soft one.
  float above = sheet + 1.0;
  float tight = smoothstep(0.0, 0.1, stack(px + vec2(3.5, -4.5)) - above);
  float soft = (smoothstep(0.0, 0.5, stack(px + vec2(9.0, -11.0)) - above) + smoothstep(0.0, 0.6, stack(px + vec2(16.0, -19.0)) - above)) * 0.5;
  paper = mix(paper, INK, tight * 0.13 + soft * 0.12);
  // The cut edge shows the white inside of the paper.
  if (sheet > 0.5) paper = mix(paper, vec3(1.0), (1.0 - smoothstep(1.6, 2.6, in_ / scale)) * (dark ? 0.22 : 0.75));
  if (sheet > 0.5) paper = mix(pal[int(sheet) - 1], paper, clamp(in_, 0.0, 1.0));

  if (margin > 64.0) for (float i = 0.0; i < 8.0; i++) {
    float side = mod(i, 2.0), r = fract(sin(i * 91.7 + seed * 7.3) * 437.5);
    float x = margin * (0.3 + 0.36 * r);
    vec2 at = vec2(side < 0.5 ? x : size.x - x, size.y * (0.2 + 0.1 * i + 0.05 * r) + sin(time * 5.0 + i * 2.0) * 7.0);
    float a = r * 6.28 + sin(time * 3.0 + i) * 0.25;
    mat2 turn = mat2(cos(a), sin(a), -sin(a), cos(a));
    float kind = mod(i + floor(seed), 5.0), big = 0.9 + 0.45 * r;
    vec2 p = (px - at) / big;
    if (dot(p, p) > 900.0) continue;
    float d = cutout(turn * p, kind) * big, under = cutout(turn * (p + vec2(3.0, -4.0)), kind) * big;
    paper = mix(paper, INK, (1.0 - smoothstep(-2.0, 4.0, under)) * 0.2);
    paper = mix(paper, vec3(1.0), 1.0 - smoothstep(-0.5, 0.5, (d - 1.8) * scale));
    vec3 fill = pal[1 + int(mod(i * 2.0 + 2.0, 5.0))];
    paper = mix(paper, fill, 1.0 - smoothstep(-0.5, 0.5, d * scale));
  }
  color = vec4(paper + grain(px * 1.3) * (dark ? 0.012 : 0.022), 1.0);
}`;

const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);
// Every color here is light enough for dark text, and the night set is dark enough for white text.
const SHEETS = ["#ffab73", "#ffd23f", "#ff9fb8", "#c0aaff", "#8ec5ff", "#7fdfae", "#fff0a8"].map(hex);
const NIGHT = ["#262852", "#30336a", "#3b3d84", "#48469c", "#5750b4"].flatMap(hex);

/** The page's own color, a lighter sheet of it, then four colors that stand apart from it. */
function palette(base: number[]) {
  if (base[0] < 0.2) return [...base, ...NIGHT];
  const apart = (c: number[]) => Math.hypot(...c.map((n, i) => n - base[i]));
  const start = SHEETS.findIndex((c) => apart(c) < 0.05) + 1;
  const rest = [...SHEETS.slice(start), ...SHEETS.slice(0, start)].filter((c) => apart(c) > 0.2).slice(0, 4);
  return [...base, ...base.map((n) => n + (1 - n) * 0.45), ...rest.flat()];
}

type Sheet = { canvas: HTMLCanvasElement; pen: CanvasRenderingContext2D; box: HTMLElement; look: number; plain: boolean; base: number[]; goal: number[]; seed: number; seen: boolean; drawn: boolean; lift: number; x: number; y: number };

let gl: WebGL2RenderingContext | null | undefined;
let at: Record<string, WebGLUniformLocation | null> = {};
const sheets = new Set<Sheet>();
let sharp = 1, slow = 0;
let frame = 0, last = 0, clock = 0, still = false;
let mouse: { x: number; y: number } | null = null;

function start() {
  gl = document.createElement("canvas").getContext("webgl2", { antialias: false, powerPreference: "low-power" });
  if (!gl) return;
  const program = gl.createProgram()!;
  for (const [type, code] of [[gl.VERTEX_SHADER, "#version 300 es\nin vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }"], [gl.FRAGMENT_SHADER, SHADER]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { gl = null; return; }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const p = gl.getAttribLocation(program, "p");
  gl.enableVertexAttribArray(p);
  gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
  at = Object.fromEntries(["size", "mouse", "pal", "time", "seed", "lift", "scale", "look", "margin"].map((n) => [n, gl!.getUniformLocation(program, n)]));
}

function draw(s: Sheet) {
  const { canvas, pen } = s;
  const width = canvas.clientWidth, height = canvas.clientHeight;
  if (!gl || !width || !height) return;
  const w = Math.round(width * sharp), h = Math.round(height * sharp);
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  // Only ever grows, because resizing it for each section would be slow.
  if (gl.canvas.width < w) gl.canvas.width = w;
  if (gl.canvas.height < h) gl.canvas.height = h;
  gl.viewport(0, 0, w, h);
  const r = canvas.getBoundingClientRect();
  const inside = mouse && !still && mouse.y > r.top && mouse.y < r.bottom;
  s.lift += ((inside ? 0.85 : 0) - s.lift) * 0.12;
  if (inside) { s.x += (mouse!.x - r.left - s.x) * 0.2; s.y += (mouse!.y - r.top - s.y) * 0.2; }
  s.base = s.base.map((n, i) => (still || !s.drawn ? s.goal[i] : n + (s.goal[i] - n) * 0.16));
  gl.uniform2f(at.size, width, height);
  gl.uniform2f(at.mouse, s.x, s.y);
  gl.uniform3fv(at.pal, s.base);
  gl.uniform1f(at.look, s.look);
  gl.uniform1f(at.margin, s.plain ? 0 : (width - CONTENT) / 2);
  gl.uniform1f(at.time, clock);
  gl.uniform1f(at.seed, s.seed);
  gl.uniform1f(at.lift, s.lift);
  gl.uniform1f(at.scale, sharp);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  pen.drawImage(gl.canvas as HTMLCanvasElement, 0, gl.canvas.height - h, w, h, 0, 0, w, h);
  if (!s.drawn) { s.drawn = true; s.box.dataset.live = ""; }
}

function tick(now: number) {
  frame = 0;
  if (now - last >= FRAME_MS) {
    clock += Math.min(now - last, 100) * 0.00009;
    // A laptop that can't keep up gets a less sharp picture.
    slow = now - last > 90 ? slow + 1 : Math.max(0, slow - 0.2);
    if (slow > 8 && sharp > 0.75) { sharp = Math.max(0.75, sharp * 0.7); slow = 0; }
    last = now;
    for (const s of sheets) if (s.seen) draw(s);
  }
  wake();
}
function wake() {
  if (frame || document.hidden || ![...sheets].some((s) => s.seen && (!still || !s.drawn))) return;
  frame = requestAnimationFrame(tick);
}
const move = (e: PointerEvent) => { if (e.pointerType === "mouse") mouse = { x: e.clientX, y: e.clientY }; };

function add(canvas: HTMLCanvasElement, look: Look | undefined, plain: boolean) {
  if (gl === undefined) start();
  const pen = canvas.getContext("2d", { alpha: false });
  const box = canvas.parentElement!;
  if (!gl || !pen) return;
  if (!sheets.size) {
    sharp = Math.min(window.devicePixelRatio || 1, 1.75);
    still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("visibilitychange", wake);
  }
  const page = box.parentElement!;
  const color = () => getComputedStyle(page).backgroundColor.match(/[\d.]+/g)!.slice(0, 3).map((n) => Number(n) / 255);
  const [r, g, b] = color().map((n) => n * 255);
  const seed = (r * 7 + g * 3 + b * 5) % 23;
  const s: Sheet = { canvas, pen, box, look: look ? LOOKS.indexOf(look) : Math.floor(seed) % 3, plain, base: palette(color()), goal: palette(color()), seed, seen: false, drawn: false, lift: 0, x: 0, y: 0 };
  sheets.add(s);
  const watcher = new IntersectionObserver(([e]) => { s.seen = e.isIntersecting; wake(); });
  const sizer = new ResizeObserver(() => { if (still) { s.drawn = false; wake(); } });
  // A page can change its color while it's open, like a live round moving from the lobby to a question.
  // The short wait is for browsers that still report the old color right after a change.
  const painter = new MutationObserver(() => setTimeout(() => { s.goal = palette(color()); if (still) { s.drawn = false; wake(); } }, 50));
  painter.observe(page, { attributes: true, attributeFilter: ["class", "style"] });
  watcher.observe(canvas);
  sizer.observe(canvas);
  return () => {
    watcher.disconnect();
    sizer.disconnect();
    painter.disconnect();
    sheets.delete(s);
    if (sheets.size) return;
    cancelAnimationFrame(frame);
    frame = 0;
    window.removeEventListener("pointermove", move);
    document.removeEventListener("visibilitychange", wake);
  };
}
