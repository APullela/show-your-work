"use client";
import { useState } from "react";
import { Avatar } from "./avatar";

/** Students looking over the top of the login card. They follow what's typed, and don't look at passwords. */
export function Peekers({ children }: { children: React.ReactNode }) {
  const [hide, setHide] = useState(false);
  const [look, setLook] = useState<number | null>(null);
  const follow = (target: EventTarget) => {
    if (!(target instanceof HTMLInputElement)) return;
    setHide(target.type === "password");
    setLook(Math.min(target.value.length, 26) / 26 * 5 - 2.5);
  };
  return (
    <div className="w-full max-w-md" onFocus={(e) => follow(e.target)} onInput={(e) => follow(e.target)} onBlur={() => { setHide(false); setLook(null); }}>
      <div className="peekers" data-hide={hide} aria-hidden style={{ "--look": `${look ?? 0}px`, "--down": look === null ? "0px" : "2.5px" } as React.CSSProperties}>
        {["Maya", "Jordan", "Owen"].map((n, i) => <span key={n} style={{ animationDelay: `${0.15 + i * 0.1}s` }}><Avatar name={n} mood="happy" size={112} peek /></span>)}
      </div>
      <div className="relative">{children}</div>
    </div>
  );
}
