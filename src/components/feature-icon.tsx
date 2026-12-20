const ART = {
  one: <><circle cx="12" cy="8" r="4" /><path d="M4.5 20.5c.6-4.2 3.7-6 7.5-6s6.900 1.800 7.500 6" /></>,
  class: <><circle cx="9" cy="8.500" r="3.500" /><path d="M2.500 20c.5-3.800 3-5.500 6.500-5.500s6 1.700 6.500 5.500M16 5.300a3.500 3.500 0 0 1 0 6.400M18.500 14.900c1.800.8 2.800 2.500 3 5.100" /></>,
  mine: <><path d="M6 3h8.500L19 7.500V21H6z" /><path d="M9.500 12h6M9.500 16h4" /></>,
  weak: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="4.500" /><path d="M12 12h.01" /></>,
  live: <><rect x="3" y="4" width="18" height="12" rx="2" /><path d="M12 16v4M8 20.500h8" /></>,
  warm: <><circle cx="12" cy="13.500" r="7.500" /><path d="M12 13.500V9.500M9.500 2.500h5" /></>,
  fix: <><path d="M3.500 12a8.500 8.500 0 1 0 2.700-6.200L3.500 8.300" /><path d="M3.500 3.500v5h5M8.500 12.500l2.500 2.500 4.500-5" /></>,
  book: <><path d="M12 6.500C10 4.800 7 4.200 3 4.500v14c4-.3 7 .3 9 2 2-1.700 5-2.300 9-2v-14c-4-.3-7 .3-9 2zM12 6.500v14" /></>,
  print: <><path d="M7 8V3h10v5M7 17H4V8h16v9h-3" /><path d="M7 14h10v7H7z" /></>,
};

/** One small line drawing per feature, the same one everywhere. */
export function FeatureIcon({ name, size = 22, className = "" }: { name: keyof typeof ART; size?: number; className?: string }) {
  return <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${className}`} aria-hidden>{ART[name]}</svg>;
}
