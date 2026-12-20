"use client";
import { Paper } from "./paper";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { post } from "@/lib/client";
import type { LiveState } from "@/lib/live-types";
import { Avatar } from "./avatar";
import { BusyButton } from "./busy-button";
import { LABELS, Tick } from "./coaching-card";
import { useLive } from "./use-live";
import { WorkSheet } from "./work-sheet";

const KEY = "live_player";
/** A random id for this phone. It's the only thing the round knows about it. */
function thisPhone() {
  try {
    const saved = localStorage.getItem(KEY) ?? crypto.randomUUID();
    localStorage.setItem(KEY, saved);
    return saved;
  } catch {
    return crypto.randomUUID();
  }
}

const Center = ({ face, title, children }: { face?: string; title: string; children?: React.ReactNode }) => (
  <div className="m-auto w-full max-w-md py-12 text-center" aria-live="polite">
    {face && <span className="mx-auto mb-6 block w-fit rounded-full border-2 border-ink"><Avatar name={face} mood="happy" size={120} /></span>}
    <h1 className="text-3xl font-bold">{title}</h1>
    <div className="pt-3 text-lg">{children}</div>
  </div>
);

/** One phone in the room. It joins by itself, then follows the big screen. */
export function LivePhone({ code }: { code: string }) {
  const [player, setPlayer] = useState("");
  const [live, setLive] = useLive(code, null, player);
  const [problem, setProblem] = useState("");
  useEffect(() => {
    let here = true;
    const id = thisPhone();
    post<LiveState>(`/api/live/${code}/join`, { player: id }).then((s) => { if (here) { setPlayer(id); setLive(s); } }).catch((e: Error) => { if (here) setProblem(e.message); });
    return () => { here = false; };
  }, [code, setLive]);

  let body: React.ReactNode;
  if (problem) body = <Center title="We couldn't join">{problem} <p className="pt-5"><button className="btn" onClick={() => location.reload()}>Try again</button></p></Center>;
  else if (!live) body = <Center title="Joining…" />;
  else if (!live.me) body = <Center title="This round is full">You can still follow along on the big screen.</Center>;
  else if (live.summary) {
    const { mine, rows } = live.summary;
    body = <Center face={live.me.face} title={`You found ${mine} of ${rows.length}`}>{mine === rows.length ? "You'd be great at this with real students." : "That's what practice is for."} Want to keep going?<p className="pt-6"><Link href="/today" className="btn w-full">Meet today&apos;s student</Link></p></Center>;
  } else if (live.step < 0) body = <Center face={live.me.face} title="You're in!">This is your face on the big screen. The first student will show up here soon.</Center>;
  else body = <Turn key={live.step} live={live} player={player} onSent={setLive} />;

  return <main className="under-nav dots flex grow bg-[#8ec5ff]"><Paper /><div className="wrap flex max-w-2xl py-6">{body}</div></main>;
}

function Turn({ live, player, onSent }: { live: LiveState; player: string; onSent: (s: LiveState) => void }) {
  const { student, result, me, code, step, total } = live;
  const [line, setLine] = useState<number | null | undefined>(undefined);
  const [feedback, setFeedback] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const s = student!;
  const mine = me!.answer;
  const open = !mine && !result;
  // The first tap opens the box with the Send button, which would be below the screen on a phone.
  const box = useRef<HTMLDivElement>(null);
  const picked = line !== undefined;
  useEffect(() => {
    if (picked) box.current?.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [picked]);
  const send = async () => {
    setBusy(true);
    setError("");
    try {
      onSent(await post<LiveState>(`/api/live/${code}/answer`, { player, step, line, feedback }));
      window.scrollTo({ top: 0 });
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  };
  return (
    <div className="w-full">
      <div aria-live="polite">
        {result ? (
          <div className={`mb-5 rounded-2xl p-4 shadow-md ${mine && mine.line === result.wrongLine ? "bg-[#7fdfae]" : "bg-mark"}`}>
            <h1 className="text-2xl font-bold">{!mine ? "Time's up" : mine.line === result.wrongLine ? "You got it!" : result.wrongLine === null ? "This one was right" : "Not quite this time"}</h1>
            <p className="pt-1">{result.wrongLine === null ? `${s.name} made no mistake here.` : `It was line ${result.wrongLine + 1}. ${result.misconception}.`}</p>
            {mine?.met && <ul className="grid gap-2.5 pt-4 sm:grid-cols-2">{Object.values(LABELS).map(([label], i) => <li key={label} className="flex items-center gap-2.5"><Tick ok={mine.met![i]} />{label}</li>)}</ul>}
          </div>
        ) : mine ? (
          <div className="mb-5 flex items-center gap-4 rounded-2xl bg-mark p-4 shadow-md"><Avatar name={me!.face} mood="happy" size={52} /><div><h1 className="text-2xl font-bold">Sent!</h1><p>Look up. The results will be on the big screen.</p></div></div>
        ) : (
          <div className="pb-4"><h1 className="text-2xl font-bold">Tap the line that goes wrong</h1><p>Student {step + 1} of {total}</p></div>
        )}
      </div>
      <WorkSheet studentName={s.name} personality={s.personality} prompt={s.prompt} lines={s.lines} isCode={s.isCode} selected={mine ? mine.line : line} onSelect={open ? setLine : undefined} result={result} />
      {open && (
        <div className="pt-5">
          <button aria-pressed={line === null} onClick={() => setLine(null)} className={`lift w-full rounded-2xl border-2 border-ink px-5 py-3 text-lg font-bold ${line === null ? "bg-ink text-white" : "bg-white"}`}>There&apos;s no mistake</button>
          {picked && (
            <div ref={box} className="pop-card mt-5 scroll-mb-5 bg-white">
              <label htmlFor="say" className="block text-lg font-bold">What would you say to {s.name}? <span className="font-normal text-soft">(if you like)</span></label>
              <textarea id="say" rows={3} maxLength={300} value={feedback} onChange={(e) => setFeedback(e.target.value)} className="field mt-2" />
              <p className="pt-1 pb-4 text-base text-soft">It may go on the big screen, without your name.</p>
              <BusyButton busy={busy} onClick={send} className="w-full text-lg">Send</BusyButton>
            </div>
          )}
          {error && <p role="alert" className="mt-4 rounded-lg bg-penwash px-4 py-3 font-bold text-pen">{error}</p>}
        </div>
      )}
    </div>
  );
}
