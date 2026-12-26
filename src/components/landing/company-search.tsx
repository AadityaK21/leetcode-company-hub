"use client";

import { useRouter } from "next/navigation";
import { CompanyPicker } from "@/components/shared/company-picker";

/** Type a company, press Enter, land on its list. */
export function CompanySearch() {
  const router = useRouter();
  return (
    <CompanyPicker
      variant="photo"
      onPick={(c) => router.push(`/companies/${c.slug}`)}
      onUnmatched={(typed) => router.push(typed ? `/companies?q=${encodeURIComponent(typed)}` : "/companies")}
    />
  );
}
