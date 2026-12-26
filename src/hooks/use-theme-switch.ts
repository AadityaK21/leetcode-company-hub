"use client";

import { flushSync } from "react-dom";
import { useTheme } from "next-themes";

const DURATION = 800;
let latest: ViewTransition | null = null;

/**
 * Changes the theme with the dark page growing out of whatever was pressed, or
 * shrinking back into it. Browsers without view transitions, and people who ask
 * for less motion, get the change at once.
 */
export function useThemeSwitch() {
  const { theme, resolvedTheme, setTheme } = useTheme();

  function switchTheme(next: string, from?: Element | null) {
    const root = document.documentElement;
    const toDark =
      next === "system" ? window.matchMedia("(prefers-color-scheme: dark)").matches : next === "dark";
    const still =
      root.classList.contains("app-reduce-motion") ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (still || toDark === root.classList.contains("dark") || !document.startViewTransition) {
      setTheme(next);
      return;
    }

    const box = from?.getBoundingClientRect();
    const x = box ? box.left + box.width / 2 : window.innerWidth / 2;
    const y = box ? box.top + box.height / 2 : window.innerHeight / 2;
    const reach = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    const disc = (r: number) => `circle(${r}px at ${x}px ${y}px)`;

    root.dataset.themeTo = toDark ? "dark" : "light";
    const transition = document.startViewTransition(() => flushSync(() => setTheme(next)));
    latest = transition;
    let growth: Animation | undefined;
    transition.ready
      .then(() => {
        growth = root.animate(
          { clipPath: toDark ? [disc(0), disc(reach)] : [disc(reach), disc(0)] },
          {
            duration: DURATION,
            easing: "cubic-bezier(0.7, 0, 0.2, 1)",
            fill: "both",
            pseudoElement: `::view-transition-${toDark ? "new" : "old"}(root)`,
          }
        );
      })
      // Skipped, because the tab is hidden or it was pressed again. The theme has still changed.
      .catch(() => {});
    // The browser gives clicks during a view transition to the page itself. End it and press what was meant.
    const press = (e: MouseEvent) => {
      if (e.target !== root) return;
      transition.skipTransition();
      transition.finished.then(() =>
        document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("a, button, label, input")?.click()
      );
    };
    document.addEventListener("click", press);

    transition.finished.finally(() => {
      document.removeEventListener("click", press);
      // Left in place, its last frame would clip the page in the next change.
      growth?.cancel();
      // A second press ends this one early, and by then the mark belongs to the second.
      if (latest === transition) delete root.dataset.themeTo;
    });
  }

  return { theme, resolvedTheme, switchTheme };
}
