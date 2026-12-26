import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { Difficulty } from "@prisma/client";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * True when a keyboard event originates from any text-entry surface —
 * inputs, textareas, contenteditables, and the Monaco code editor.
 * Global shortcuts must never fire while the user is typing.
 */
export function isTypingTarget(e: KeyboardEvent): boolean {
  const el = e.target as HTMLElement | null;
  if (!el) return false;
  return (
    el.tagName === "INPUT" ||
    el.tagName === "TEXTAREA" ||
    el.tagName === "SELECT" ||
    el.isContentEditable ||
    !!el.closest?.(".monaco-editor, [role='textbox'], [contenteditable]")
  );
}

export function formatNumber(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
  return String(n);
}

export const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  EASY: "Easy",
  MEDIUM: "Medium",
  HARD: "Hard",
};

export function xpForDifficulty(d: Difficulty): number {
  return d === "EASY" ? 10 : d === "MEDIUM" ? 25 : 50;
}

export function levelFromXp(xp: number): { level: number; current: number; next: number } {
  const level = Math.floor(Math.sqrt(xp / 100)) + 1;
  const floor = (level - 1) ** 2 * 100;
  const ceil = level ** 2 * 100;
  return { level, current: xp - floor, next: ceil - floor };
}

/** "Dec 20, 2026". List dates are calendar days, so they are read in UTC. */
export function formatDay(date: Date): string {
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}
