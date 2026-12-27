"use client";

import * as React from "react";

/**
 * Lets everything marked `.fill` or `.reveal` play once, when it comes into view.
 * Only what is still below the window is held back, so nothing on screen blinks,
 * and without this script the page is simply all there.
 */
export function PlayInView() {
  React.useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver(
      (entries) => {
        let n = 0;
        for (const { isIntersecting, target } of entries) {
          if (!isIntersecting) continue;
          const el = target as HTMLElement;
          // Things that arrive together come in one after another.
          el.style.setProperty("--wait", `${n++ * 70}ms`);
          el.dataset.play = "now";
          observer.unobserve(el);
        }
      },
      { rootMargin: "0px 0px -10% 0px" }
    );
    for (const el of document.querySelectorAll<HTMLElement>(".fill, .reveal")) {
      if (el.getBoundingClientRect().top < window.innerHeight) continue;
      el.dataset.play = "later";
      observer.observe(el);
    }
    return () => observer.disconnect();
  }, []);
  return null;
}
