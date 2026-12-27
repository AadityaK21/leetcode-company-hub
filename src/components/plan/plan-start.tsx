"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { CompanyLogo } from "@/components/shared/company-logo";
import { CompanyPicker } from "@/components/shared/company-picker";
import { SavedPlanCard } from "@/components/plan/saved-plan";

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

/** First step: pick a company, or carry on with the plan you have. */
export function PlanStart() {
  const router = useRouter();

  return (
    <div className="grid grid-cols-1 items-start gap-x-14 gap-y-8 lg:grid-cols-[minmax(0,36rem)_minmax(0,24rem)]">
      <SavedPlanCard className="lg:order-last" />
      <div>
        <CompanyPicker onPick={(c) => router.push(`/plan?company=${c.slug}`)} />
        <ul className="mt-6 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {POPULAR.map((c) => (
            <li key={c.slug}>
              <Link
                href={`/plan?company=${c.slug}`}
                className="flex items-center gap-3 rounded-2xl border border-border bg-card px-3 py-2.5 text-[15px] font-semibold transition-colors hover:border-foreground/40"
              >
                <CompanyLogo slug={c.slug} name={c.name} size={26} />
                {c.name}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
