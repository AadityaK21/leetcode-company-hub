"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CompanyLogo } from "@/components/shared/company-logo";
import { CompanyPicker } from "@/components/shared/company-picker";
import { SAVED_PLAN } from "@/components/plan/plan-view";

const POPULAR = [
  { slug: "google", name: "Google" },
  { slug: "amazon", name: "Amazon" },
  { slug: "microsoft", name: "Microsoft" },
  { slug: "meta", name: "Meta" },
  { slug: "uber", name: "Uber" },
  { slug: "goldman-sachs", name: "Goldman Sachs" },
  { slug: "tcs", name: "TCS" },
  { slug: "infosys", name: "Infosys" },
];

/** First step: pick a company. Goes straight to your last plan if you have one. */
export function PlanStart() {
  const router = useRouter();

  React.useEffect(() => {
    const saved = localStorage.getItem(SAVED_PLAN);
    if (saved?.startsWith("/plan?")) router.replace(saved);
  }, [router]);

  return (
    <div className="max-w-xl">
      <CompanyPicker onPick={(c) => router.push(`/plan?company=${c.slug}`)} />
      <ul className="mt-6 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {POPULAR.map((c) => (
          <li key={c.slug}>
            <Link
              href={`/plan?company=${c.slug}`}
              className="flex items-center gap-3 rounded-lg border border-border bg-card px-3 py-2.5 text-sm font-medium transition-colors hover:border-foreground/40"
            >
              <CompanyLogo slug={c.slug} name={c.name} size={26} />
              {c.name}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
