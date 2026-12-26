import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

/** The home page's one button style: a boxed label with a circled arrow. */
export function ArrowLink({
  href,
  children,
  className,
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Link href={href} className={cn("arrow-link", className)}>
      <span>{children}</span>
      <span aria-hidden>
        <ArrowRight />
      </span>
    </Link>
  );
}
