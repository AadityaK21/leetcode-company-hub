import type { CSSProperties } from "react";

/** A figure whose digits spin up to their value. Screen readers and copying get the plain number. */
export function RollingNumber({ value }: { value: string | number }) {
  const text = String(value);
  return (
    <span className="relative whitespace-nowrap">
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {[...text].map((c, i) =>
          /\d/.test(c) ? (
            <span key={i} className="digit" data-mark={c} style={{ "--n": c, "--i": i } as CSSProperties} />
          ) : (
            <span key={i} data-mark={c} />
          )
        )}
      </span>
    </span>
  );
}
