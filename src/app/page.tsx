import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";
import lake from "@/assets/lake.jpg";
import river from "@/assets/river.jpg";
import summit from "@/assets/summit.jpg";
import { ArrowLink } from "@/components/landing/arrow-link";
import { CompanySearch } from "@/components/landing/company-search";
import { PlanPreview } from "@/components/landing/plan-preview";
import { SiteHeader } from "@/components/landing/site-header";
import { CompanyLogo } from "@/components/shared/company-logo";
import { DifficultyBadge } from "@/components/shared/difficulty-badge";
import { DifficultySpectrum } from "@/components/shared/difficulty-spectrum";
import { JsonLd } from "@/components/shared/json-ld";
import { auth } from "@/lib/auth";
import { getDailyChallenge } from "@/lib/daily";
import { prisma } from "@/lib/prisma";
import { getFrequencyCurves, getPlatformStats, getPopularCompanies, getTrendingQuestions } from "@/lib/queries";
import { SITE_URL } from "@/lib/site";
import { DIFFICULTY_LABEL } from "@/lib/utils";
import { companySheetSlug } from "@/data/sheets";

const FAQ = [
  {
    q: "Where does the data come from?",
    a: "Question lists per company come from two public GitHub repositories, liquidslr/leetcode-company-wise-problems and snehasishroy/leetcode-companywise-interview-questions, which collect LeetCode's company tags. Each company page shows when its list was last updated. Each question carries a frequency score and a recency bucket (30 days to all time).",
  },
  {
    q: "Is this free?",
    a: "Yes. Every feature is free: company lists, sheets, interview plans, progress tracking, notes and revision. Some listed questions are LeetCode Premium problems, which is marked on each row.",
  },
  {
    q: "How does revision scheduling work?",
    a: "When you flag a question for revision, it joins a spaced-repetition queue. Each successful review doubles the gap (1, 2, 4, 8 days and so on) until you mark it mastered.",
  },
  {
    q: "Can I track sheets like Blind 75?",
    a: "Yes. Blind 75 is built in, along with a top 50 for the biggest companies, SQL, and topic sheets. A question you solve anywhere on the site is ticked off everywhere else too.",
  },
];

const TOOLS = [
  { href: "/mock", title: "Practise against the clock", body: "Two or three questions from one company, with a timer and no hints about the topic." },
  { href: "/revisions", title: "Revise before you forget", body: "Flag a question and it comes back after 1, 2, 4 and 8 days, until you know it cold." },
  { href: "/compare", title: "Prepare for two at once", body: "Put companies side by side and see which questions they both ask." },
];

/** Sheets to show first; any others fill the gaps. */
const FEATURED_SHEETS = [
  "blind-75",
  "start-here",
  "asked-recently",
  companySheetSlug("google"),
  companySheetSlug("amazon"),
  "sql",
];
const sheetRank = (slug: string) => {
  const i = FEATURED_SHEETS.indexOf(slug);
  return i < 0 ? FEATURED_SHEETS.length : i;
};

export default async function LandingPage() {
  const [session, stats, companies, trending, allSheets, daily] = await Promise.all([
    auth(),
    getPlatformStats(),
    getPopularCompanies(8),
    getTrendingQuestions(6),
    prisma.studySheet.findMany({
      where: { isOfficial: true },
      orderBy: { createdAt: "asc" },
      select: { slug: true, title: true, _count: { select: { questions: true } } },
    }),
    getDailyChallenge(),
  ]);
  const curves = await getFrequencyCurves(["google", "amazon", "microsoft", "meta", "tcs", "infosys"], 360);
  const sheets = allSheets.sort((a, b) => sheetRank(a.slug) - sheetRank(b.slug)).slice(0, FEATURED_SHEETS.length);
  const companyCount = stats.companies.toLocaleString("en-US");
  const questionCount = stats.questions.toLocaleString("en-US");

  return (
    <div className="min-h-dvh">
      <JsonLd data={{ "@type": "WebSite", name: "CompanyHub", alternateName: "companyhub.fun", url: `${SITE_URL}/` }} />
      <SiteHeader photosId="photos" />

      <div id="photos" className="relative bg-[#0c1412] text-[#f5f2e9]">
        <section className="hero-stage h-svh min-h-[600px] overflow-clip">
          <div className="hero-photo absolute inset-0">
            <Image
              src={river}
              alt=""
              fill
              priority
              sizes="100vw"
              placeholder="blur"
              className="settle object-cover object-[52%_50%]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/5 to-black/25" />
          </div>
          <div className="hero-copy relative flex h-full flex-col justify-between gap-8 px-5 pb-8 pt-24 sm:px-8 sm:pb-10 sm:pt-28">
            <h1 className="headline text-[clamp(3.4rem,min(11.5vw,17.5svh),11rem)]">
              {["The exact", "questions", "they’ll ask."].map((line, i) => (
                <span key={line} className="line-mask">
                  <span style={{ animationDelay: `${120 + i * 110}ms` }}>{line} </span>
                </span>
              ))}
            </h1>
            <div className="fade-in flex flex-wrap items-end justify-between gap-8" style={{ animationDelay: "650ms" }}>
              <div className="w-full max-w-md">
                <p className="mb-6 max-w-sm text-lg font-medium leading-snug sm:text-xl">
                  Company-wise LeetCode questions, ranked by how often each one comes up in interviews. Free.
                </p>
                <CompanySearch />
              </div>
              {daily && (
                <Link
                  href={`/problems/${daily.slug}`}
                  className="group hidden w-72 border border-white/40 bg-black/35 p-5 transition-colors duration-300 hover:bg-black/60 md:block"
                >
                  <span className="flex items-center justify-between text-sm text-white/75">
                    Today&apos;s question
                    <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
                  </span>
                  <span className="mt-4 block text-xl font-medium leading-tight tracking-tight">{daily.title}</span>
                  <span className="mt-1.5 block text-sm text-white/75">
                    {DIFFICULTY_LABEL[daily.difficulty]}, asked by {daily._count.companies} companies
                  </span>
                </Link>
              )}
            </div>
          </div>
        </section>

        <section className="pin relative bg-[#0c1412]">
          <div className="pin-stage overflow-clip px-5 text-center sm:px-8">
            <div className="absolute inset-0 -z-0">
              <Image src={lake} alt="" fill sizes="100vw" placeholder="blur" className="object-cover object-[40%_60%]" />
              <div className="absolute inset-0 bg-[#0a1512]/55" />
            </div>
            <p className="pin-line headline relative text-[clamp(2.75rem,9vw,8.5rem)]">{companyCount} companies.</p>
            <p className="pin-line headline relative text-[clamp(2.75rem,9vw,8.5rem)]">{questionCount} questions.</p>
            <p className="pin-line headline relative text-[clamp(2.75rem,9vw,8.5rem)]">
              Only the ones
              <br /> you need.
            </p>
          </div>
        </section>
      </div>

      <main className="relative bg-background">
        <section className="grid grid-cols-1 gap-12 px-5 py-24 sm:px-8 lg:grid-cols-2 lg:gap-16 lg:py-36">
          <div className="lg:sticky lg:top-32 lg:self-start">
            <h2 className="headline max-w-lg text-5xl sm:text-6xl">Start with who&apos;s interviewing you</h2>
            <p className="mt-6 max-w-md text-lg text-muted-foreground">
              Every list is ranked by frequency and shows the date it was last updated, so you know how fresh it is.
            </p>
            <ArrowLink href="/companies" className="mt-8">
              All {companyCount} companies
            </ArrowLink>
          </div>
          <ul className="border-t border-border">
            {companies.map((c) => (
              <li key={c.slug} className="reveal border-b border-border">
                <Link href={`/companies/${c.slug}`} className="group flex items-center gap-4 py-5 sm:gap-5 sm:py-6">
                  <CompanyLogo slug={c.slug} name={c.name} size={40} />
                  <span className="min-w-0 flex-1 truncate text-2xl font-medium tracking-tight transition-transform duration-500 ease-out group-hover:translate-x-2 sm:text-3xl">
                    {c.name}
                  </span>
                  <DifficultySpectrum
                    easy={c.easyCount}
                    medium={c.mediumCount}
                    hard={c.hardCount}
                    className="hidden w-28 sm:flex"
                  />
                  <span className="figure w-14 text-right text-lg text-muted-foreground">
                    {c.totalQuestions.toLocaleString("en-US")}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="border-t border-border bg-card px-5 py-24 sm:px-8 lg:py-36">
          <div className="grid grid-cols-1 gap-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-20">
            <div className="reveal">
              <h2 className="headline max-w-lg text-5xl sm:text-6xl">Plan back from the interview date</h2>
              <p className="mt-6 max-w-md text-lg text-muted-foreground">
                You won&apos;t finish the whole list, and you don&apos;t need to. The shape here is one
                company&apos;s questions, from asked most to asked least. Start at the tall end.
              </p>
            </div>
            <div className="reveal">
              <PlanPreview companies={curves} />
            </div>
          </div>
          <ul className="mt-24 grid grid-cols-1 gap-10 md:grid-cols-3 lg:mt-32">
            {TOOLS.map((t) => (
              <li key={t.href} className="reveal border-t border-foreground pt-5">
                <Link href={t.href} className="group block">
                  <h3 className="flex items-start justify-between gap-4 text-2xl font-medium tracking-tight">
                    {t.title}
                    <ArrowRight className="mt-1 size-5 shrink-0 transition-transform duration-500 ease-out group-hover:translate-x-1.5" />
                  </h3>
                  <p className="mt-3 max-w-sm text-muted-foreground">{t.body}</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="grid grid-cols-1 gap-16 border-t border-border px-5 py-24 sm:px-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-20 lg:py-36">
          <div>
            <h2 className="headline max-w-xl text-4xl sm:text-5xl">Asked by the most companies</h2>
            <ol className="mt-10 border-t border-border">
              {trending.map((q) => (
                <li key={q.slug} className="reveal border-b border-border">
                  <Link href={`/problems/${q.slug}`} className="group flex items-center gap-4 py-4">
                    <span className="min-w-0 flex-1 truncate text-lg font-medium transition-transform duration-500 ease-out group-hover:translate-x-1.5">
                      {q.title}
                    </span>
                    <DifficultyBadge difficulty={q.difficulty} />
                    <span className="figure hidden w-28 text-right text-sm text-muted-foreground sm:block">
                      {q._count.companies} companies
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          </div>
          <div>
            <h2 className="headline text-4xl sm:text-5xl">Study sheets</h2>
            <ul className="mt-10 border-t border-border">
              {sheets.map((s) => (
                <li key={s.slug} className="reveal border-b border-border">
                  <Link href={`/sheets/${s.slug}`} className="group flex items-center gap-4 py-4">
                    <span className="min-w-0 flex-1 truncate text-lg font-medium transition-transform duration-500 ease-out group-hover:translate-x-1.5">
                      {s.title}
                    </span>
                    <span className="figure text-sm text-muted-foreground">{s._count.questions} questions</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="grid grid-cols-1 gap-10 border-t border-border px-5 py-24 sm:px-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-20 lg:py-32">
          <h2 className="headline text-4xl sm:text-5xl">Questions people ask us</h2>
          <div className="border-t border-border">
            {FAQ.map((item) => (
              <details key={item.q} className="group border-b border-border">
                <summary className="flex cursor-pointer items-center justify-between gap-6 py-5 text-lg font-medium">
                  {item.q}
                  <Plus className="size-5 shrink-0 text-muted-foreground transition-transform duration-300 group-open:rotate-45" />
                </summary>
                <p className="max-w-2xl pb-6 text-muted-foreground">{item.a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>

      <section className="relative flex min-h-svh flex-col justify-between overflow-clip bg-[#1b2130] text-[#1d1420]">
        <Image src={summit} alt="" fill sizes="100vw" placeholder="blur" className="drift object-cover object-[50%_100%]" />
        <div className="relative px-5 pt-24 sm:px-8 lg:pt-32">
          <h2 className="headline reveal max-w-4xl text-[clamp(3.25rem,10vw,9.5rem)]">Walk in ready.</h2>
          <p className="reveal mt-6 max-w-md text-lg font-medium sm:text-xl">
            Pick your company, set the date, and start with the question they ask most.
          </p>
          <ArrowLink href={session?.user ? "/dashboard" : "/login"} className="reveal mt-8">
            {session?.user ? "Open your dashboard" : "Create a free account"}
          </ArrowLink>
        </div>
        <footer className="relative mt-40 bg-gradient-to-t from-[#10141f] to-transparent px-5 pb-8 pt-24 text-sm text-white/80 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <p className="max-w-sm">Built on open interview data. Not affiliated with LeetCode.</p>
            <nav className="flex flex-wrap gap-x-6 gap-y-2 font-medium" aria-label="Footer">
              <Link href="/companies" className="hover:text-white">Companies</Link>
              <Link href="/problems" className="hover:text-white">Problems</Link>
              <Link href="/sheets" className="hover:text-white">Sheets</Link>
              <Link href="/plan" className="hover:text-white">Plan</Link>
              <a
                href="https://github.com/liquidslr/leetcode-company-wise-problems"
                target="_blank"
                rel="noreferrer"
                className="hover:text-white"
              >
                Data source
              </a>
            </nav>
          </div>
        </footer>
      </section>
    </div>
  );
}
