"use client";
import { flyPlane } from "@/lib/fly-plane";
import { motion } from "motion/react";
import { useState } from "react";
import { post } from "@/lib/client";
import { MAX_CHAT, type ChatMessage, type StudentReply } from "@/lib/types";
import { speak } from "@/lib/voice";
import { Avatar } from "./avatar";
import { BusyButton } from "./busy-button";
import { MicButton } from "./mic-button";
import { Writing } from "./writing";

/** The conversation after the teacher's first feedback. */
export function ChatLog({ name, messages }: { name: string; messages: ChatMessage[] }) {
  return (
    <ul className="space-y-3">
      {messages.map((m, i) => (
        <motion.li key={i} initial={{ opacity: 0, y: 8, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: "spring", stiffness: 380, damping: 28 }} className={`flex items-start gap-3 ${m.from === "teacher" ? "justify-end pl-10" : ""}`}>
          {m.from === "student" && <Avatar name={name} size={44} mood={m.understood ? "happy" : "confused"} />}
          <p className={`min-w-0 wrap-break-word ${m.from === "teacher" ? "rounded-2xl rounded-tr-sm bg-blue px-4 py-3 text-white" : "note-scrap hand-neat"}`} style={m.from === "student" ? { "--r": `${i % 4 === 0 ? -0.8 : 0.6}deg` } as React.CSSProperties : undefined}>
            <b className="sr-only">{m.from === "teacher" ? "You said: " : `${name} says: `}</b>{m.text}
          </p>
        </motion.li>
      ))}
    </ul>
  );
}

export function Chat({ attemptId, name, messages, onChange, outLoud = false }: { attemptId: string; name: string; messages: ChatMessage[]; onChange: (messages: ChatMessage[]) => void; /** The teacher talked, so the student talks back */ outLoud?: boolean }) {
  const [talking, setTalking] = useState(outLoud);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const left = MAX_CHAT - messages.filter((m) => m.from === "teacher").length;
  const understood = messages.at(-1)?.understood;

  async function send() {
    const text = draft.trim();
    if (text.length < 2 || busy) return;
    const before = messages;
    flyPlane(document.getElementById("chat"), document.querySelector("article.sheet header svg"));
    setBusy(true);
    setError("");
    setDraft("");
    onChange([...before, { from: "teacher", text }]);
    try {
      const reply = await post<StudentReply>(`/api/attempts/${attemptId}/chat`, { message: text });
      onChange([...before, { from: "teacher", text }, { from: "student", ...reply }]);
      if (talking) speak(name, [reply.text]);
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
          <span className="note-scrap py-1!" aria-hidden><Writing /></span>
        </div>
      )}
      {left > 0 || busy ? (
        <form className="pt-2" onSubmit={(e) => { e.preventDefault(); void send(); }}>
          <label htmlFor="chat" className="block pb-2 font-bold">{understood ? `Keep talking to ${name}, if you like` : `${name} is still stuck. Keep talking?`}</label>
          <div className="flex flex-wrap gap-2">
            <input id="chat" value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={600} autoComplete="off" placeholder={`Write to ${name}`} className="field w-auto! min-w-0 flex-1 basis-32" />
            <MicButton small value={draft} disabled={busy} onChange={(text) => { setDraft(text); setTalking(true); }} />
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
