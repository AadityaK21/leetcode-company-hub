import Image from "next/image";
import Link from "next/link";
import { Archivo } from "next/font/google";
import { ArrowRight, Plus } from "lucide-react";
import deep from "@/assets/deep.jpg";
import forest from "@/assets/forest.jpg";
import peak from "@/assets/peak.jpg";
import rain from "@/assets/rain.jpg";
import { ArrowLink } from "@/components/landing/arrow-link";
import { CompanySearch } from "@/components/landing/company-search";
import { PlanPreview } from "@/components/landing/plan-preview";
import { ScrollText } from "@/components/landing/scroll-text";
import { SiteHeader } from "@/components/landing/site-header";
import { Logo } from "@/components/logo";
import { CompanyLogo } from "@/components/shared/company-logo";
import { DifficultyBadge } from "@/components/shared/difficulty-badge";
import { DifficultySpectrum } from "@/components/shared/difficulty-spectrum";
import { JsonLd } from "@/components/shared/json-ld";
import { auth } from "@/lib/auth";
import { getDailyChallenge } from "@/lib/daily";
import { prisma } from "@/lib/prisma";
import { getFrequencyCurves, getPlatformStats, getPopularCompanies, getTrendingQuestions } from "@/lib/queries";
import { SITE_URL } from "@/lib/site";
import { companySheetSlug } from "@/data/sheets";

const archivo = Archivo({ subsets: ["latin"], variable: "--font-landing" });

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

/** Each line of the headline starts further along, and they part ways as you scroll. */
const HERO_INDENT = ["", "ml-[9vw] lg:ml-[17vw]", "ml-[3vw] lg:ml-[5vw]"];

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
    <div className={`${archivo.variable} landing min-h-dvh`}>
      <JsonLd data={{ "@type": "WebSite", name: "CompanyHub", alternateName: "companyhub.fun", url: `${SITE_URL}/` }} />
      <SiteHeader />

      <div className="relative bg-black text-white">
        <section className="hero-stage relative h-svh min-h-[600px] overflow-clip">
          <div className="hero-photo absolute inset-0">
            <Image
              src={forest}
              alt=""
              fill
              priority
              quality={85}
              // Tall windows crop the sides, so the photo is drawn wider than the window. Phone
              // screens are dense enough to look sharp with half of that.
              sizes="(max-width: 640px) 75vh, max(100vw, 150vh)"
              placeholder="blur"
              className="settle object-cover object-[42%_62%]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 via-45% to-transparent to-75%" />
          </div>
          <div className="hero-copy relative flex h-full flex-col justify-end px-5 pb-6 pt-24 sm:px-8 sm:pb-8">
            <div className="grid grid-cols-1 items-end gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,1fr)_26rem]">
              <h1 className="headline text-[clamp(3.4rem,min(11vw,17svh),10.5rem)]">
                {["The exact", "questions", "they’ll ask."].map((line, i) => (
                  <span key={line} className="hero-line line-mask">
                    <span className={HERO_INDENT[i]} style={{ animationDelay: `${120 + i * 110}ms` }}>
                      {line}{" "}
                    </span>
                  </span>
                ))}
              </h1>
              <div className="fade-in" style={{ animationDelay: "650ms" }}>
                <p className="mb-5 max-w-sm text-lg font-medium leading-snug sm:text-xl">
                  Company-wise LeetCode questions, ranked by how often each one comes up in interviews. Free.
                </p>
                <CompanySearch />
                {daily && (
                  <Link
                    href={`/problems/${daily.slug}`}
                    className="group mt-6 hidden items-center gap-4 border-t border-white/35 pt-4 text-sm sm:flex"
                  >
                    <span className="text-white/75">Today&apos;s question</span>
                    <span className="min-w-0 flex-1 truncate text-right font-medium">{daily.title}</span>
                    <ArrowRight className="size-4 shrink-0 transition-transform duration-300 group-hover:translate-x-1" />
                  </Link>
                )}
              </div>
            </div>
          </div>
        </section>

        <section className="story relative bg-black" aria-label="What CompanyHub does">
          <div className="story-stage">
            <p className="headline max-w-[13ch] text-balance px-5 text-[clamp(2.5rem,5.6vw,5.75rem)]">
              <ScrollText enter={[-8, 9]} leave={[15, 20]}>
                LeetCode has thousands of questions.
              </ScrollText>
            </p>
            <p className="headline flex w-full max-w-7xl flex-col items-center justify-between gap-2 text-[clamp(4.5rem,13vw,13rem)] sm:flex-row sm:gap-0">
              <span className="sm:w-[42%] sm:text-right">
                <ScrollText heavy enter={[20, 26]} leave={[38, 42]}>
                  Guess
                </ScrollText>
              </span>
              <span className="text-[clamp(1.75rem,3.4vw,3.4rem)]">
                <ScrollText enter={[25, 28]} leave={[37, 40]}>
                  or
                </ScrollText>
              </span>
              <span className="sm:w-[42%] sm:text-left">
                <ScrollText heavy enter={[27, 33]} leave={[39, 43]}>
                  know
                </ScrollText>
              </span>
            </p>
            <p className="headline max-w-[16ch] text-balance px-5 text-[clamp(2.5rem,5.6vw,5.75rem)]">
              <ScrollText enter={[42, 54]} leave={[59, 63]}>
                What does your company actually ask?
              </ScrollText>
            </p>
            <div className="story-end">
              <div className="story-photo absolute inset-0 overflow-clip">
                <Image
                  src={deep}
                  alt=""
                  fill
                  quality={85}
                  sizes="(max-width: 640px) 67vh, max(100vw, 134vh)"
                  placeholder="blur"
                  className="object-cover object-[52%_55%]"
                />
                <div className="absolute inset-0 bg-black/35" />
              </div>
              <span className="sr-only">CompanyHub.</span>
              <Logo height={200} writes className="relative h-auto w-[min(86vw,68rem)]" />
              <p className="story-facts relative mt-8 max-w-xl text-balance px-6 text-lg font-medium leading-snug sm:mt-12 sm:text-2xl">
                {companyCount} companies and {questionCount} questions, ranked by how often each one is asked.
              </p>
            </div>
          </div>
        </section>
      </div>

      <main className="relative bg-background">
        <section className="grid grid-cols-1 gap-12 px-5 py-24 sm:px-8 lg:grid-cols-2 lg:gap-16 lg:py-36">
          <div className="lg:sticky lg:top-32 lg:self-start">
            <h2 className="fill headline max-w-lg text-5xl sm:text-6xl">
              <ScrollText enter={[8, 42]}>Start with who’s interviewing you</ScrollText>
            </h2>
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
                <Link href={`/companies/${c.slug}`} className="flip flex items-center gap-4 px-2 py-5 sm:gap-5 sm:px-4 sm:py-6">
                  <CompanyLogo slug={c.slug} name={c.name} size={40} />
                  <span className="min-w-0 flex-1 truncate text-2xl font-medium tracking-tight sm:text-4xl">
                    {c.name}
                  </span>
                  <DifficultySpectrum
                    easy={c.easyCount}
                    medium={c.mediumCount}
                    hard={c.hardCount}
                    className="hidden w-28 sm:flex"
                  />
                  <span className="mono w-14 text-right">
                    {c.totalQuestions.toLocaleString("en-US")}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="border-t border-border px-5 py-24 sm:px-8 lg:py-36">
          <div className="grid grid-cols-1 gap-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-20">
            <div className="reveal">
              <h2 className="fill headline max-w-lg text-5xl sm:text-6xl">
              <ScrollText enter={[8, 42]}>Plan back from the interview date</ScrollText>
            </h2>
              <p className="mt-6 max-w-md text-lg text-muted-foreground">
                You won&apos;t finish the whole list, and you don&apos;t need to. The shape here is one
                company&apos;s questions, from asked most to asked least. Start at the tall end.
              </p>
            </div>
            <div className="reveal">
              <PlanPreview companies={curves} />
            </div>
          </div>
        </section>

        <section className="open-wide relative overflow-clip bg-black text-white">
          <Image
            src={rain}
            alt=""
            fill
            sizes="(max-width: 640px) 75vh, max(100vw, 150vh)"
            placeholder="blur"
            className="drift object-cover object-[50%_20%]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 to-black/35" />
          <div className="relative flex min-h-[85svh] flex-col justify-between gap-24 px-5 py-20 sm:px-8 lg:py-28">
            <h2 className="fill headline max-w-4xl text-[clamp(3rem,8vw,7.5rem)]">
              <ScrollText enter={[10, 45]}>Then make it stick.</ScrollText>
            </h2>
            <ul className="grid grid-cols-1 gap-10 md:grid-cols-3">
              {TOOLS.map((t) => (
                <li key={t.href} className="reveal border-t border-white pt-5">
                  <Link href={t.href} className="group block">
                    <h3 className="flex items-start justify-between gap-4 text-2xl font-medium tracking-tight">
                      {t.title}
                      <ArrowRight className="mt-1 size-5 shrink-0 transition-transform duration-500 ease-out group-hover:translate-x-1.5" />
                    </h3>
                    <p className="mt-3 max-w-sm text-white/85">{t.body}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="grid grid-cols-1 gap-16 px-5 py-24 sm:px-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-20 lg:py-36">
          <div>
            <h2 className="fill headline max-w-xl text-4xl sm:text-5xl">
              <ScrollText enter={[8, 38]}>Asked by the most companies</ScrollText>
            </h2>
            <ol className="mt-10 border-t border-border">
              {trending.map((q) => (
                <li key={q.slug} className="reveal border-b border-border">
                  <Link href={`/problems/${q.slug}`} className="flip flex items-center gap-4 px-2 py-4 sm:px-3">
                    <span className="truncate text-lg font-medium">{q.title}</span>
                    <span aria-hidden className="leader" />
                    <DifficultyBadge difficulty={q.difficulty} />
                    <span className="mono hidden w-28 text-right text-[13px] text-muted-foreground sm:block">
                      {q._count.companies} companies
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          </div>
          <div>
            <h2 className="fill headline text-4xl sm:text-5xl">
              <ScrollText enter={[8, 38]}>Study sheets</ScrollText>
            </h2>
            <ul className="mt-10 border-t border-border">
              {sheets.map((s) => (
                <li key={s.slug} className="reveal border-b border-border">
                  <Link href={`/sheets/${s.slug}`} className="flip flex items-center gap-4 px-2 py-4 sm:px-3">
                    <span className="truncate text-lg font-medium">{s.title}</span>
                    <span aria-hidden className="leader" />
                    <span className="mono text-sm text-muted-foreground">{s._count.questions} questions</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="grid grid-cols-1 gap-10 border-t border-border px-5 py-24 sm:px-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-20 lg:py-32">
          <h2 className="fill headline text-4xl sm:text-5xl">
              <ScrollText enter={[8, 38]}>Questions people ask us</ScrollText>
            </h2>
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

      <section className="relative flex min-h-[115svh] flex-col justify-between overflow-clip bg-[#0a5fa8] text-white lg:min-h-[130svh]">
        <Image
          src={peak}
          alt=""
          fill
          sizes="100vw"
          placeholder="blur"
          className="drift object-cover object-[50%_30%]"
        />
        <div className="relative px-5 pt-24 sm:px-8 lg:pt-32">
          <h2 className="fill headline max-w-4xl text-[clamp(3.25rem,10vw,9.5rem)]">
            <ScrollText enter={[10, 45]}>Walk in ready.</ScrollText>
          </h2>
          <p className="reveal mt-6 max-w-md text-lg font-medium sm:text-xl">
            Pick your company, set the date, and start with the question they ask most.
          </p>
          <ArrowLink href={session?.user ? "/dashboard" : "/login"} className="arrow-link-solid reveal mt-8">
            {session?.user ? "Open your dashboard" : "Create a free account"}
          </ArrowLink>
        </div>
        <footer className="relative mt-40 bg-gradient-to-t from-black via-black/60 via-60% to-transparent px-5 pb-8 pt-40 text-sm text-white/90 sm:px-8">
          <Logo height={200} className="mb-12 h-auto w-full" />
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
