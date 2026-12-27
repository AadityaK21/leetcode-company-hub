"use client";

import { Button } from "@/components/ui/button";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="font-display text-2xl font-semibold">Something went wrong</h1>
      <p className="max-w-sm text-muted-foreground">
        This page didn&apos;t load. Try again, and if it still doesn&apos;t, come back in a few minutes.
      </p>
      <Button onClick={reset}>Try again</Button>
    </div>
  );
}
