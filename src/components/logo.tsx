import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

/*
  The name is written, not typeset: these are the pen's strokes in the order a hand
  makes them, drawn upright and slanted together. Each one comes with its length, so
  the logo can be written out at an even speed.
*/
const WORD = [
  ["M65 -75 C60 -91 50 -100 37 -100 C14 -100 0 -78 0 -48 C0 -18 14 0 37 0 C73 0 101 -20 101 -50", 271],
  ["M138 -100 C115 -100 101 -80 101 -50 C101 -20 117 0 138 0 C161 0 175 -20 175 -50 C175 -80 159 -100 138 -100 Z", 278],
  ["M150 -98 C168 -86 187 -84 217 -92", 70],
  ["M217 -112 L217 0", 112],
  ["M217 -46 C219 -80 233 -100 252 -100 C268 -100 277 -88 277 -64 L277 0", 184],
  ["M277 -46 C279 -80 293 -100 312 -100 C328 -100 337 -88 337 -64 L337 -34 C337 -10 346 0 361 0 C374.4 0 389 -22 389 -52", 262],
  ["M389 -112 L389 78", 190],
  ["M389 -50 C389 -82 405 -100 428 -100 C451 -100 465 -80 465 -50 C465 -20 450 0 426 0 C405 0 393 -12 389 -30", 265],
  ["M552 -78 C544 -93 532 -100 515 -100 C492 -100 478 -80 478 -50 C478 -20 491 0 512 0 C533 0 548 -14 552 -36", 242],
  ["M552 -112 L552 -34 C552 -10 561 0 576 0 C589.4 0 604 -22 604 -52", 189],
  ["M604 -112 L604 0", 112],
  ["M604 -46 C606 -80 620 -100 639 -100 C655 -100 664 -88 664 -64 L664 -34 C664 -10 673 0 688 0 C701.4 0 716 -22 716 -52", 262],
  ["M716 -112 L716 -40 C716 -14 726 0 743 0 C762 0 775 -14 778 -40", 185],
  ["M778 -112 L778 18 C778 54 762 72 732 72 C720 72 710 70 700 65", 244],
  ["M836 -196 L836 0", 196],
  ["M836 -46 C838 -80 852 -100 871 -100 C887 -100 896 -88 896 -64 L896 -34 C896 -10 905 0 920 0 C933.4 0 948 -22 948 -52", 262],
  ["M948 -112 L948 -40 C948 -14 958 0 975 0 C994 0 1007 -14 1010 -40", 185],
  ["M1010 -112 L1010 -34 C1010 -10 1019 0 1034 0 C1047.4 0 1062 -22 1062 -52", 189],
  ["M1062 -196 L1062 -46 C1062 -16 1078 0 1099 0 C1124 0 1138 -20 1138 -50 C1138 -80 1123 -100 1101 -100 C1080 -100 1066 -88 1062 -66", 414],
] as const;

/** "ch", for places too small for the whole name. */
const MARK = [
  ["M65 -75 C60 -91 50 -100 37 -100 C14 -100 0 -78 0 -48 C0 -18 14 0 37 0 C72 0 100 -20 100 -56", 275],
  ["M100 -180 L100 0", 180],
  ["M100 -46 C102 -80 116 -100 135 -100 C151 -100 160 -88 160 -64 L160 -34 C160 -10 168 0 182 0 C194 0 202 -6 209 -17", 230],
] as const;

function Strokes({ strokes, weight, writes }: { strokes: typeof WORD | typeof MARK; weight: number; writes?: boolean }) {
  const total = strokes.reduce((sum, [, length]) => sum + length, 0);
  let before = 0;
  return (
    <g
      transform="matrix(1 0 -0.2867 1 0 0)"
      fill="none"
      stroke="currentColor"
      strokeWidth={weight}
      strokeLinejoin="round"
      className={writes ? "writes" : undefined}
    >
      {strokes.map(([d, length]) => {
        const style = { "--at": (before / total).toFixed(3), "--for": (length / total).toFixed(3) } as CSSProperties;
        before += length;
        return <path key={d} d={d} pathLength={1} style={writes ? style : undefined} />;
      })}
    </g>
  );
}

/** The name in full. `writes` draws it stroke by stroke when it first appears. */
export function Logo({ height = 32, writes, className }: { height?: number; writes?: boolean; className?: string }) {
  return (
    <svg
      viewBox="-3 -196 1172 281"
      height={height}
      width={Math.round((height * 1172) / 281)}
      className={cn("shrink-0", className)}
      aria-hidden
    >
      <Strokes strokes={WORD} weight={26} writes={writes} />
    </svg>
  );
}

export function LogoMark({ size = 32, className }: { size?: number; className?: string }) {
  return (
    <svg viewBox="-6 -180 230 196" height={size * 0.8} width={size} className={cn("shrink-0", className)} aria-hidden>
      <Strokes strokes={MARK} weight={31} />
    </svg>
  );
}
