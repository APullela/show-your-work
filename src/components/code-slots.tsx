"use client";
import { motion } from "motion/react";
import { useState } from "react";

type Props = Omit<React.ComponentProps<"input">, "value" | "onChange"> & { length: number; clean: (text: string) => string; value: string; onChange: (code: string) => void };

/** A code with one box per character. It is one ordinary input underneath, so pasting, autofill and screen readers all work. */
export function CodeSlots({ length, clean, value, onChange, ...input }: Props) {
  const [focused, setFocused] = useState(false);
  const next = Math.min(value.length, length - 1);
  return (
    <span className="relative flex gap-2">
      {Array.from({ length }, (_, i) => (
        <span key={i} aria-hidden className={`grid h-16 min-w-0 grow basis-0 place-items-center rounded-xl border-2 font-mono text-3xl font-bold transition-[background-color,border-color,box-shadow] duration-150 ${value[i] ? "border-ink bg-white" : "border-[#8586a4] bg-white"} ${focused && i === next ? "border-ink shadow-[0_0_0_4px_var(--color-desk)]" : ""}`}>
          {value[i] ? <motion.span key={value[i]} initial={{ y: 14, scale: 0.6, opacity: 0 }} animate={{ y: 0, scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 520, damping: 24 }}>{value[i]}</motion.span>
            : focused && i === next ? <span className="caret h-7 w-0.5 bg-ink" /> : null}
        </span>
      ))}
      <input
        {...input}
        value={value}
        onChange={(e) => onChange(clean(e.target.value).slice(0, length))}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        // Typing always goes on at the end, where the lit box is.
        onSelect={(e) => { const at = e.currentTarget; if (at.selectionStart === at.selectionEnd && at.selectionEnd !== at.value.length) at.setSelectionRange(at.value.length, at.value.length); }}
        className="absolute inset-0 size-full cursor-text rounded-xl text-transparent caret-transparent opacity-0"
      />
    </span>
  );
}
