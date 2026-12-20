"use client";
import { useEffect } from "react";

const COLORS = ["#ffd23f", "#ff9fb8", "#7fdfae", "#8ec5ff", "#fff"];
const COUNT = 12;

/** A small burst of sparks where a button or card is pressed. Only transforms and opacity move, so it stays light. */
export function ClickSparks() {
  useEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const press = (e: PointerEvent) => {
      const on = (e.target as Element).closest?.(".btn, .lift");
      if (!on || still.matches || on.matches(":disabled")) return;
      const burst = document.createElement("div");
      burst.className = "sparks no-print";
      burst.ariaHidden = "true";
      burst.style.left = `${e.clientX}px`;
      burst.style.top = `${e.clientY}px`;
      const moves = Array.from({ length: COUNT }, (_, i) => {
        const spark = document.createElement("i");
        spark.style.background = COLORS[i % COLORS.length];
        burst.append(spark);
        const turn = `rotate(${(360 / COUNT) * i}deg)`, far = i % 2 ? 92 : 64;
        return () => spark.animate(
          [{ transform: `${turn} translateY(-12px) scaleY(0.3)` }, { transform: `${turn} translateY(-${far * 0.85}px) scaleY(1)`, offset: 0.78 }, { transform: `${turn} translateY(-${far}px) scaleY(0)` }],
          { duration: 560, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)", fill: "both" },
        );
      });
      document.body.append(burst);
      moves.forEach((move) => move());
      setTimeout(() => burst.remove(), 600);
    };
    document.addEventListener("pointerdown", press, { passive: true });
    return () => document.removeEventListener("pointerdown", press);
  }, []);
  return null;
}
