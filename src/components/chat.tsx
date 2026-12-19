"use client";
import { motion } from "motion/react";
import { useState } from "react";
import { post } from "@/lib/client";
import { MAX_CHAT, type ChatMessage, type StudentReply } from "@/lib/types";
import { Avatar } from "./avatar";
import { BusyButton } from "./busy-button";

/** The conversation after the teacher's first feedback. */
export function ChatLog({ name, messages }: { name: string; messages: ChatMessage[] }) {
  return (
    <ul className="space-y-3">
      {messages.map((m, i) => (
        <motion.li key={i} initial={{ opacity: 0, y: 8, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: "spring", stiffness: 380, damping: 28 }} className={`flex items-start gap-3 ${m.from === "teacher" ? "justify-end pl-10" : ""}`}>
          {m.from === "student" && <Avatar name={name} size={44} mood={m.understood ? "happy" : "confused"} />}
          <p className={`min-w-0 rounded-2xl px-4 py-3 wrap-break-word ${m.from === "teacher" ? "rounded-tr-sm bg-blue text-white" : "rounded-tl-sm bg-wash"}`}>
            <b className="sr-only">{m.from === "teacher" ? "You said: " : `${name} says: `}</b>{m.text}
          </p>
        </motion.li>
      ))}
    </ul>
  );
}

export function Chat({ attemptId, name, messages, onChange }: { attemptId: string; name: string; messages: ChatMessage[]; onChange: (messages: ChatMessage[]) => void }) {
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const left = MAX_CHAT - messages.filter((m) => m.from === "teacher").length;
  const understood = messages.at(-1)?.understood;

  async function send() {
    const text = draft.trim();
    if (text.length < 2 || busy) return;
    const before = messages;
    setBusy(true);
    setError("");
    setDraft("");
    onChange([...before, { from: "teacher", text }]);
    try {
      const reply = await post<StudentReply>(`/api/attempts/${attemptId}/chat`, { message: text });
      onChange([...before, { from: "teacher", text }, { from: "student", ...reply }]);
    } catch (e) {
      onChange(before);
      setDraft(text);
      setError((e as Error).message);
    }
    setBusy(false);
  }

  return (
    <div className="space-y-3">
      <ChatLog name={name} messages={messages} />
      {busy && (
        <div className="flex items-center gap-3" role="status" aria-label={`${name} is writing back`}>
          <Avatar name={name} size={44} />
          <span className="flex gap-1.5 rounded-2xl rounded-tl-sm bg-wash px-4 py-4" aria-hidden>{[0, 1, 2].map((i) => <span key={i} className="dot" style={{ animationDelay: `${i * 0.15}s` }} />)}</span>
        </div>
      )}
      {left > 0 || busy ? (
        <form className="pt-2" onSubmit={(e) => { e.preventDefault(); void send(); }}>
          <label htmlFor="chat" className="block pb-2 font-bold">{understood ? `Keep talking to ${name}, if you like` : `${name} is still stuck. Keep talking?`}</label>
          <div className="flex gap-2">
            <input id="chat" value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={600} autoComplete="off" placeholder={`Write to ${name}`} className="field min-w-0" />
            <BusyButton quiet busy={busy} disabled={busy || draft.trim().length < 2}>Send</BusyButton>
          </div>
        </form>
      ) : (
        <p className="pt-2 text-soft">That&apos;s the end of this chat. {name} has to get to class.</p>
      )}
      {error && <p role="alert" className="rounded-lg bg-penwash px-4 py-3">{error}</p>}
    </div>
  );
}
