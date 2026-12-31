import Link from "next/link";
import type { CatalogCompany } from "@/lib/catalog-data";
import { getCompanyRecency, getSimilarCompanies } from "@/lib/queries";
import { countLabel, levelsLabel, listLabel } from "@/lib/site";

/** Plain-language summary of a company's questions, written from the data. */
export async function CompanySummary({
  company,
  topics,
}: {
  company: CatalogCompany;
  topics: { name: string; count: number }[];
}) {
  const [recency, similar] = await Promise.all([
    getCompanyRecency(company.id),
    getSimilarCompanies(company.id),
  ]);
  const { name, totalQuestions: total } = company;
  const updated = company.lastSyncedAt?.toLocaleDateString("en-US", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

  return (
    <section className="mt-16 border-t border-border pt-8" aria-labelledby="about-questions">
      <h2 id="about-questions" className="headline text-3xl sm:text-4xl">
        What {name} asks
      </h2>
      <div className="mt-5 max-w-3xl space-y-3 leading-relaxed text-muted-foreground">
        <p>
          {countLabel(total, "LeetCode question")} {total === 1 ? "is" : "are"} tagged {name}:{" "}
          {levelsLabel(company)}.
          {topics.length > 0 &&
            ` The most common topics are ${listLabel(
              topics.slice(0, 3).map((t) => `${t.name} (${t.count.toLocaleString("en-US")})`)
            )}.`}
        </p>
        <p>
          Questions are ranked by frequency, from 0 to 100: the higher the number, the more often it is
          reported for {name}.
          {updated &&
            ` The list was last updated on ${updated}.${
              recency.last6Months > 0
                ? ` In the six months before that, ${countLabel(recency.last6Months, "question")} came up${
                    recency.last30Days > 0 ? `, ${recency.last30Days.toLocaleString("en-US")} of them in the last 30 days` : ""
                  }.`
                : ""
            }`}
        </p>
      </div>
      {similar.length > 0 && (
        <>
          <h3 className="eyebrow mb-3 mt-6">Companies that ask similar questions</h3>
          <ul className="flex flex-wrap gap-2">
            {similar.map((c) => (
              <li key={c.slug}>
                <Link
                  href={`/companies/${c.slug}`}
                  prefetch={false}
                  className="block rounded-full border border-border px-2.5 py-1 text-[13px] font-medium text-muted-foreground transition-colors hover:border-foreground hover:bg-foreground hover:text-background"
                >
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
