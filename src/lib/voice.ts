/** Reads lines in the browser's own voice. Each student gets a slightly different pitch, always the same one. */
export function speak(name: string, lines: string[], on: { line?: (i: number) => void; end?: () => void } = {}) {
  if (!("speechSynthesis" in window)) return;
  speechSynthesis.cancel();
  const pitch = 0.9 + ([...name].reduce((sum, c) => sum + c.charCodeAt(0), 0) % 6) / 10;
  lines.forEach((line, i) => {
    const speech = new SpeechSynthesisUtterance(line);
    speech.lang = "en-US";
    speech.pitch = pitch;
    speech.onstart = () => on.line?.(i);
    speech.onerror = () => on.end?.();
    if (i === lines.length - 1) speech.onend = () => on.end?.();
    speechSynthesis.speak(speech);
  });
}

type Heard = { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> };
export type Listener = {
  lang: string; continuous: boolean; interimResults: boolean;
  onresult: ((e: Heard) => void) | null; onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null;
  start(): void; stop(): void; abort(): void;
};

/** Speech to text that comes with Chrome, Edge and Safari. Firefox doesn't have it. */
export function newListener(): Listener | null {
  const w = window as unknown as Record<string, new () => Listener>;
  const Kind = w.SpeechRecognition ?? w.webkitSpeechRecognition;
  return Kind ? new Kind() : null;
}
export const canListen = () => "SpeechRecognition" in window || "webkitSpeechRecognition" in window;
