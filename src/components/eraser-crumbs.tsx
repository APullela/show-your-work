"use client";
import { useEffect } from "react";

/** The styles that decide where text wraps, copied to a hidden twin of the textarea */
const COPY = ["boxSizing", "width", "borderTopWidth", "borderRightWidth", "borderBottomWidth", "borderLeftWidth", "borderStyle", "paddingTop", "paddingRight", "paddingBottom", "paddingLeft", "fontFamily", "fontSize", "fontWeight", "fontStyle", "letterSpacing", "lineHeight", "textTransform", "wordSpacing", "textIndent", "tabSize", "wordBreak"] as const;

/** Where the caret sits in a textarea, on screen, near the bottom of its line */
function caretAt(area: HTMLTextAreaElement, index: number) {
  const style = getComputedStyle(area);
  const twin = document.createElement("div");
  for (const key of COPY) twin.style[key] = style[key];
  Object.assign(twin.style, { position: "absolute", top: "0", left: "-9999px", visibility: "hidden", whiteSpace: "pre-wrap", overflowWrap: "break-word", overflowY: area.scrollHeight > area.clientHeight ? "scroll" : "hidden" });
  twin.textContent = area.value.slice(0, index);
  const mark = document.createElement("span");
  mark.textContent = area.value.slice(index) || ".";
  twin.append(mark);
  document.body.append(twin);
  const box = area.getBoundingClientRect();
  const line = parseFloat(style.lineHeight) || parseFloat(style.fontSize) * 1.4;
  const x = box.left + parseFloat(style.borderLeftWidth) + mark.offsetLeft - area.scrollLeft;
  const y = box.top + parseFloat(style.borderTopWidth) + mark.offsetTop - area.scrollTop + line * 0.72;
  twin.remove();
  return { x, y, inside: y > box.top && y < box.bottom };
}

function crumble(x: number, y: number, count: number) {
  for (let i = 0; i < count; i++) {
    const bit = document.createElement("i");
    const size = 2.5 + Math.random() * 3;
    bit.className = "eraser-crumb";
    Object.assign(bit.style, { left: `${x}px`, top: `${y}px`, width: `${size * 1.6}px`, height: `${size}px`, background: Math.random() < 0.65 ? "#f2a0b4" : "#a9aac0" });
    document.body.append(bit);
    const dx = (Math.random() - 0.5) * 30;
    const dy = 10 + Math.random() * 18;
    const turn = (Math.random() - 0.5) * 320;
    bit.animate(
      [{ transform: "translate(-50%, -50%)", opacity: 1 }, { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) rotate(${turn}deg)`, opacity: 0 }],
      { duration: 500 + Math.random() * 250, easing: "cubic-bezier(0.3, 0.5, 0.6, 1)" },
    ).onfinish = () => bit.remove();
  }
}

/** Rubbing out words in a feedback box leaves a few eraser crumbs that fall from where you erased */
export function EraserCrumbs() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let last = 0;
    const erase = (e: Event) => {
      const area = e.target;
      const kind = (e as InputEvent).inputType ?? "";
      if (!(area instanceof HTMLTextAreaElement) || !area.classList.contains("ruled") || !kind.startsWith("delete")) return;
      const { selectionStart: from, selectionEnd: to } = area;
      if (from === to && (kind.includes("Backward") ? from === 0 : from === area.value.length)) return;
      const now = performance.now();
      if (now - last < 70) return;
      last = now;
      const spot = caretAt(area, from);
      if (spot.inside) crumble(spot.x, spot.y, to > from + 1 ? 7 : 2 + Math.round(Math.random()));
    };
    document.addEventListener("beforeinput", erase, true);
    return () => document.removeEventListener("beforeinput", erase, true);
  }, []);
  return null;
}
