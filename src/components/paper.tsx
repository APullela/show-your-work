"use client";
import { useEffect, useRef } from "react";

/**
 * Layers of cut paper behind a page or section, in its own color. They drift slowly and rise a little under the pencil.
 * One hidden WebGL canvas draws all of them, and only the ones on screen. Without WebGL the plain dots stay.
 */
export function Paper() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => add(canvas.current!), []);
  return <div className="paper no-print" aria-hidden><canvas ref={canvas} /></div>;
}

const FRAME_MS = 42;
const SHARP = 1.25;

const SHADER = `#version 300 es
precision highp float;
uniform vec2 size, mouse;
uniform vec3 base;
uniform float time, seed, lift, scale;
out vec4 color;
const float LAYERS = 6.0;

// Sine waves bent by each other: cheap, and the shapes look cut by hand.
float height(vec2 px) {
  vec2 p = px / 430.0 + seed;
  for (float k = 1.0; k < 4.0; k++) {
    p.x += 0.62 / k * sin(k * 1.3 * p.y + time + seed * k);
    p.y += 0.62 / k * cos(k * 1.1 * p.x - time * 0.7 + k);
  }
  float h = 0.5 + 0.5 * sin(p.x * 1.1 + p.y * 0.8);
  float far = distance(px, mouse);
  return h * (LAYERS - 1.0) + lift * exp(-far * far / 26000.0);
}
// Never darker than the page's own color, so text stays easy to read.
vec3 tint(float layer) { return mix(base, vec3(1.0), clamp(layer, 0.0, LAYERS) * (base.r < 0.2 ? 0.022 : 0.068)); }

void main() {
  vec2 px = vec2(gl_FragCoord.x, size.y * scale - gl_FragCoord.y) / scale;
  float h = height(px), layer = floor(h);
  float edge = clamp(fract(h) / max(fwidth(h), 0.0001), 0.0, 1.0);
  vec3 paper = mix(tint(layer - 1.0), tint(layer), edge);
  // The layer above, seen from here toward the top right, throws its shadow down and to the left.
  float above = height(px + vec2(9.0, -11.0)) - (layer + 1.0);
  float shade = smoothstep(0.0, 0.16, above) * 0.13;
  color = vec4(mix(paper, vec3(0.11, 0.114, 0.23), shade), 1.0);
}`;

type Sheet = { canvas: HTMLCanvasElement; pen: CanvasRenderingContext2D; box: HTMLElement; base: number[]; goal: number[]; seed: number; seen: boolean; drawn: boolean; lift: number; x: number; y: number };

let gl: WebGL2RenderingContext | null | undefined;
let at: Record<string, WebGLUniformLocation | null> = {};
const sheets = new Set<Sheet>();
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
  at = Object.fromEntries(["size", "mouse", "base", "time", "seed", "lift", "scale"].map((n) => [n, gl!.getUniformLocation(program, n)]));
}

function draw(s: Sheet) {
  const { canvas, pen } = s;
  const width = canvas.clientWidth, height = canvas.clientHeight;
  if (!gl || !width || !height) return;
  const w = Math.round(width * SHARP), h = Math.round(height * SHARP);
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
  gl.uniform3f(at.base, s.base[0], s.base[1], s.base[2]);
  gl.uniform1f(at.time, clock);
  gl.uniform1f(at.seed, s.seed);
  gl.uniform1f(at.lift, s.lift);
  gl.uniform1f(at.scale, SHARP);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  pen.drawImage(gl.canvas as HTMLCanvasElement, 0, gl.canvas.height - h, w, h, 0, 0, w, h);
  if (!s.drawn) { s.drawn = true; s.box.dataset.live = ""; }
}

function tick(now: number) {
  frame = 0;
  if (now - last >= FRAME_MS) {
    clock += Math.min(now - last, 100) * 0.00009;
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

function add(canvas: HTMLCanvasElement) {
  if (gl === undefined) start();
  const pen = canvas.getContext("2d", { alpha: false });
  const box = canvas.parentElement!;
  if (!gl || !pen) return;
  if (!sheets.size) {
    still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("visibilitychange", wake);
  }
  const page = box.parentElement!;
  const color = () => getComputedStyle(page).backgroundColor.match(/[\d.]+/g)!.slice(0, 3).map((n) => Number(n) / 255);
  const [r, g, b] = color().map((n) => n * 255);
  const s: Sheet = { canvas, pen, box, base: color(), goal: color(), seed: (r * 7 + g * 3 + b * 5) % 23, seen: false, drawn: false, lift: 0, x: 0, y: 0 };
  sheets.add(s);
  const watcher = new IntersectionObserver(([e]) => { s.seen = e.isIntersecting; wake(); });
  const sizer = new ResizeObserver(() => { if (still) { s.drawn = false; wake(); } });
  // A page can change its color while it's open, like a live round moving from the lobby to a question.
  // The short wait is for browsers that still report the old color right after a change.
  const painter = new MutationObserver(() => setTimeout(() => { s.goal = color(); if (still) { s.drawn = false; wake(); } }, 50));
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
