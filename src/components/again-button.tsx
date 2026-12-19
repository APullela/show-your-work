"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { post } from "@/lib/client";
import { BusyButton } from "./busy-button";

export function AgainButton({ courseId, unitNumber, children }: { courseId: string; unitNumber: number | null; children: React.ReactNode }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <div>
      <BusyButton busy={busy} className="text-lg" onClick={async () => {
        setBusy(true);
        setError("");
        try {
          router.push(`/practice/${(await post<{ id: string }>("/api/practice", { courseId, unitNumber })).id}`);
        } catch (e) {
          setError((e as Error).message);
          setBusy(false);
        }
      }}>{children}</BusyButton>
      {error && <p role="alert" className="pt-2 font-bold text-pen">{error}</p>}
    </div>
  );
}
