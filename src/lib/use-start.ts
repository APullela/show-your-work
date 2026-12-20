"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "./auth-client";
import { post } from "./client";

/** Lets someone try things without an account. */
export async function becomeGuest() {
  const { error } = await authClient.signIn.anonymous();
  if (error) throw new Error(error.status === 429 ? "Too many tries. Wait a minute, then try again." : "We couldn't connect. Please try again.");
}

/** Opens a practice session. Someone who isn't signed in becomes a guest first. */
export function useStart(signedIn: boolean) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  async function start(body: object, key = "start") {
    setBusy(key);
    setError("");
    try {
      if (!signedIn) await becomeGuest();
      router.push(`/practice/${(await post<{ id: string }>("/api/practice", body)).id}`);
      if (!signedIn) router.refresh();
    } catch (e) {
      setError((e as Error).message);
      setBusy(null);
    }
  }
  return { busy, error, start };
}
