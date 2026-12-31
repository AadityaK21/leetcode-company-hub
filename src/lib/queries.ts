import { getCatalog } from "@/lib/catalog";
import type { CatalogCompany, CatalogTopic } from "@/lib/catalog-data";

/** Headline numbers. */
export async function getPlatformStats() {
  const { companies, questions, topics } = await getCatalog();
  return { companies: companies.length, questions: questions.length, topics: topics.length };
}

/** Companies with the longest lists. */
export async function getPopularCompanies(take = 8) {
  return (await getCatalog()).companies.slice(0, take);
}

/** Questions asked by the most companies. */
export async function getTrendingQuestions(take = 6) {
  return (await getCatalog()).questions.slice(0, take);
}

export async function getCompany(slug: string) {
  return (await getCatalog()).companyBySlug.get(slug) ?? null;
}

/** Every topic a company asks about, most asked first. */
export async function getCompanyTopicDistribution(companyId: string) {
  const { asksByCompany } = await getCatalog();
  const counts = new Map<CatalogTopic, number>();
  for (const { question } of asksByCompany.get(companyId) ?? []) {
    for (const topic of question.topics) counts.set(topic, (counts.get(topic) ?? 0) + 1);
  }
  return [...counts]
    .map(([{ name, slug }, count]) => ({ name, slug, count }))
    .sort((a, b) => b.count - a.count || (a.name < b.name ? -1 : 1))
    .slice(0, 50);
}

/** How many of a company's questions came up shortly before its last sync. */
export async function getCompanyRecency(companyId: string) {
  const asks = (await getCatalog()).asksByCompany.get(companyId) ?? [];
  return {
    last30Days: asks.filter((a) => a.inLast30Days).length,
    last6Months: asks.filter((a) => a.inLast6Months).length,
  };
}

/** Companies whose question lists overlap most, relative to their size. */
export async function getSimilarCompanies(companyId: string) {
  const { asksByCompany, asksByQuestion } = await getCatalog();
  const mine = asksByCompany.get(companyId) ?? [];
  const shared = new Map<CatalogCompany, number>();
  for (const { question } of mine) {
    for (const { company } of asksByQuestion.get(question.id) ?? []) {
      if (company.id !== companyId) shared.set(company, (shared.get(company) ?? 0) + 1);
    }
  }
  return [...shared]
    .map(([company, both]) => ({ company, overlap: both / (mine.length + company.totalQuestions - both) }))
    .sort((a, b) => b.overlap - a.overlap || b.company.totalQuestions - a.company.totalQuestions)
    .slice(0, 10)
    .map(({ company }) => ({ slug: company.slug, name: company.name }));
}

/**
 * Frequencies of a company's most-asked questions, highest first. Used to show
 * how much a study plan gets through.
 */
export async function getFrequencyCurves(slugs: string[], take: number) {
  const { companyBySlug, asksByCompany } = await getCatalog();
  return slugs.flatMap((slug) => {
    const company = companyBySlug.get(slug);
    if (!company) return [];
    const curve = asksByCompany.get(company.id)!.slice(0, take).map((a) => Math.round(a.frequency));
    return [{ slug, name: company.name, total: company.totalQuestions, curve }];
  });
}
