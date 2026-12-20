import { useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";
const watch = (changed: () => void) => {
  const media = window.matchMedia(QUERY);
  media.addEventListener("change", changed);
  return () => media.removeEventListener("change", changed);
};

/** True when someone has asked for less motion. Starts false, like on the server, so text that depends on it matches the page that was sent. */
export const useStill = () => useSyncExternalStore(watch, () => window.matchMedia(QUERY).matches, () => false);
