"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * One highlight for a whole group. It sits behind whichever element inside its
 * parent matches `to`, and slides over when that changes. With `follow`, it goes
 * to the item under the pointer first and returns when the pointer leaves; that
 * item gets a `data-over` attribute to style by.
 *
 * The parent needs `relative isolate`.
 */
export function Glide({ to, follow, className }: { to: string; follow?: string; className?: string }) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const over = React.useRef<HTMLElement | null>(null);

  const place = React.useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const pointed = over.current?.isConnected ? over.current : null;
    const target = pointed ?? el.parentElement?.querySelector<HTMLElement>(to);
    if (!target) {
      el.style.opacity = "0";
      return;
    }
    // A group that is still moving into place counts as positioned, so add up the steps.
    let x = 0;
    let y = 0;
    for (let at: HTMLElement | null = target; at && at !== el.parentElement; at = at.offsetParent as HTMLElement | null) {
      x += at.offsetLeft;
      y += at.offsetTop;
    }
    // Coming back from nowhere: turn up in the right spot instead of flying in.
    const fresh = el.style.opacity !== "1";
    if (fresh) el.style.transition = "none";
    el.style.width = `${target.offsetWidth}px`;
    el.style.height = `${target.offsetHeight}px`;
    el.style.transform = `translate(${x}px, ${y}px)`;
    if (fresh) {
      void el.offsetWidth;
      el.style.transition = "";
    }
    el.style.opacity = "1";
  }, [to]);

  React.useLayoutEffect(place);

  React.useEffect(() => {
    const parent = ref.current?.parentElement;
    if (!parent) return;
    // Things also move when the font arrives or the group changes size.
    const observer = new ResizeObserver(place);
    observer.observe(parent);

    const point = (item: HTMLElement | null) => {
      if (item === over.current) return;
      over.current?.removeAttribute("data-over");
      item?.setAttribute("data-over", "");
      over.current = item;
      place();
    };
    const enter = (e: Event) => {
      if (!follow || (e instanceof PointerEvent && e.pointerType === "touch")) return;
      const item = (e.target as Element).closest<HTMLElement>(follow);
      // Crossing the gap between two items keeps the highlight where it was.
      if (item && (e.type !== "focusin" || item.matches(":focus-visible"))) point(item);
    };
    const leave = () => point(null);
    parent.addEventListener("pointerover", enter);
    parent.addEventListener("pointerleave", leave);
    parent.addEventListener("focusin", enter);
    parent.addEventListener("focusout", leave);
    return () => {
      observer.disconnect();
      parent.removeEventListener("pointerover", enter);
      parent.removeEventListener("pointerleave", leave);
      parent.removeEventListener("focusin", enter);
      parent.removeEventListener("focusout", leave);
    };
  }, [place, follow]);

  return (
    <span
      ref={ref}
      aria-hidden
      className={cn(
        "pointer-events-none absolute left-0 top-0 -z-10 rounded-full opacity-0 transition-[transform,width,height,opacity] duration-300 ease-out",
        className
      )}
    />
  );
}
