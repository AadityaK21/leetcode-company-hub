import Image from "next/image";
import { LOGOS } from "@/data/logos";
import { cn } from "@/lib/utils";

/** A company's icon, served from our own site, or its initials if we have none. */
export function CompanyLogo({
  slug,
  name,
  size = 40,
  className,
}: {
  slug: string;
  name: string;
  size?: number;
  className?: string;
}) {
  if (LOGOS.has(slug)) {
    return (
      <Image
        src={`/logos/${slug}.png`}
        alt=""
        width={size}
        height={size}
        loading="lazy"
        unoptimized
        className={cn("shrink-0 bg-white object-contain ring-1 ring-black/10", className)}
        style={{ width: size, height: size, padding: Math.round(size * 0.12), borderRadius: Math.round(size * 0.28) }}
      />
    );
  }

  const initials = name
    .replace(/[^\p{L}\p{N} ]/gu, "")
    .split(" ")
    .filter(Boolean)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center bg-secondary font-semibold text-secondary-foreground",
        className
      )}
      style={{ width: size, height: size, fontSize: Math.max(9, size * 0.36), borderRadius: Math.round(size * 0.28) }}
      aria-hidden
    >
      {initials}
    </span>
  );
}
