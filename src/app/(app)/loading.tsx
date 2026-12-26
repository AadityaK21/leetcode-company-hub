import { Skeleton } from "@/components/ui/skeleton";

/** The shape most pages share: a big title, then ruled rows. */
export default function Loading() {
  return (
    <div className="pt-2 lg:pt-6">
      <Skeleton className="h-16 w-[min(100%,34rem)]" />
      <Skeleton className="mt-6 h-5 w-[min(80%,24rem)]" />
      <div className="mt-16 border-t border-foreground">
        {Array.from({ length: 9 }).map((_, i) => (
          <div key={i} className="flex h-16 items-center gap-4 border-b border-border">
            <Skeleton className="size-8" />
            <Skeleton className="h-4 w-[min(50%,16rem)]" />
            <Skeleton className="ml-auto h-4 w-16" />
          </div>
        ))}
      </div>
    </div>
  );
}
