"use client";

type Props = React.ComponentProps<"button"> & { busy?: boolean; quiet?: boolean };

/** A button that turns into its own progress bar while it works. */
export function BusyButton({ busy = false, quiet = false, className = "", children, disabled, ...rest }: Props) {
  return (
    <button {...rest} disabled={disabled || busy} data-busy={busy} aria-busy={busy} className={`btn ${quiet ? "btn-quiet" : ""} ${className}`}>
      {children}
      {busy && <span className="btn-progress" aria-hidden />}
    </button>
  );
}
