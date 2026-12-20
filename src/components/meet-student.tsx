"use client";
import { useStart } from "@/lib/use-start";
import { BusyButton } from "./busy-button";

export function MeetStudent({ id, name, signedIn }: { id: string; name: string; signedIn: boolean }) {
  const { busy, error, start } = useStart(signedIn);
  return (
    <>
      <BusyButton busy={busy !== null} onClick={() => start({ studentId: id })} className="mt-7 px-10 text-lg">Help {name}</BusyButton>
      {error && <p role="alert" className="pt-4 font-bold text-pen">{error}</p>}
    </>
  );
}
