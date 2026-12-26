"use client";

import * as React from "react";

const never = () => () => {};

/** Whether to show ⌘ or Ctrl. The server can't know, so it says Ctrl. */
export function useIsMac(): boolean {
  return React.useSyncExternalStore(
    never,
    () => /mac|iphone|ipad/i.test(navigator.platform),
    () => false
  );
}
