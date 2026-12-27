import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { Layers } from "lucide-react";
import deep from "@/assets/deep.jpg";
import forest from "@/assets/forest.jpg";
import peak from "@/assets/peak.jpg";
import rain from "@/assets/rain.jpg";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { CompanyLogo } from "@/components/shared/company-logo";
import { TOPIC_SHEETS, sheetCompany } from "@/data/sheets";

export const metadata = {
  title: "LeetCode Study Sheets: Blind 75, Company Top 50 and Topics",
  description:
    "Free LeetCode sheets with progress tracking: Blind 75, the top 50 for Google, Amazon, Microsoft, Meta, TCS and more, SQL, and topic lists built from the questions companies ask most.",
};

const COVERS: { photo: StaticImageData; at: string }[] = [
  { photo: peak, at: "object-[50%_42%]" },
  { photo: forest, at: "object-[45%_50%]" },
  { photo: deep, at: "object-[52%_50%]" },
  { photo: rain, at: "object-[60%_50%]" },
];

export default async function SheetsPage() {
  const session = await auth();
  const userId = session?.user?.id ?? null;

  const sheets = await prisma.studySheet.findMany({
    where: { isOfficial: true },
    orderBy: { createdAt: "asc" },
    include: { _count: { select: { questions: true } } },
  });

  const solvedBySheet: Record<string, number> = {};
  if (userId) {
    await Promise.all(
      sheets.map(async (sheet) => {
        solvedBySheet[sheet.id] = await prisma.progress.count({
          where: {
            userId,
            status: { in: ["SOLVED", "MASTERED"] },
            question: { sheetItems: { some: { sheetId: sheet.id } } },
          },
        });
      }),
    );
  }

  const rows: SheetRow[] = sheets.map((s) => ({
    slug: s.slug,
    title: s.title,
    description: s.description,
    total: s._count.questions,
    solved: userId ? (solvedBySheet[s.id] ?? 0) : null,
  }));
  const isTopic = (slug: string) => TOPIC_SHEETS.some((t) => t.slug === slug);
  const general = rows.filter((s) => !sheetCompany(s.slug) && !isTopic(s.slug));
  const byCompany = rows.filter((s) => sheetCompany(s.slug));
  const byTopic = rows.filter((s) => isTopic(s.slug));

  return (
    <div>
      <PageHeader
        title="Study sheets"
        description="Short lists to work through in order. Blind 75, plus sheets made from the questions companies ask most."
      />

      {sheets.length === 0 ? (
        <EmptyState icon={Layers} title="No sheets yet" description="Study sheets will show up here soon." />
      ) : (
        <>
          <ul className="grid grid-cols-2 gap-2 sm:gap-3 xl:grid-cols-4">
            {general.map((sheet, i) => (
              <li key={sheet.slug} className="card-enter" style={{ animationDelay: `${i * 70}ms` }}>
                <CoverTile sheet={sheet} cover={COVERS[i % COVERS.length]} />
              </li>
            ))}
          </ul>
          <div className="mt-16 grid grid-cols-1 gap-x-12 gap-y-14 xl:grid-cols-2">
            <SheetList title="By company" sheets={byCompany} />
            <SheetList title="By topic" sheets={byTopic} />
          </div>
        </>
      )}
    </div>
  );
}

interface SheetRow {
  slug: string;
  title: string;
  description: string | null;
  total: number;
  /** Null when signed out. */
  solved: number | null;
}

const share = (s: SheetRow) => (s.total > 0 ? (s.solved ?? 0) / s.total : 0);

function CoverTile({ sheet, cover }: { sheet: SheetRow; cover: (typeof COVERS)[number] }) {
  return (
    <Link
      href={`/sheets/${sheet.slug}`}
      className="group relative flex aspect-[3/4] flex-col justify-between overflow-clip rounded-2xl bg-black p-4 text-white sm:aspect-[4/5] sm:p-5"
    >
      <Image
        src={cover.photo}
        alt=""
        fill
        // Wide photos in tall tiles: the part that shows is about half of what is drawn.
        sizes="(min-width: 1280px) 45vw, 95vw"
        placeholder="blur"
        className={`object-cover ${cover.at} transition-transform duration-1000 ease-out group-hover:scale-[1.06]`}
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-black/30" />
      <span className="mono relative flex items-center gap-2.5 text-xs">
        {sheet.solved === null ? `${sheet.total} questions` : `${sheet.solved} / ${sheet.total}`}
        {sheet.solved !== null && (
          <>
            <span aria-hidden className="leader hidden opacity-50 sm:block" />
            <span className="hidden sm:inline">{Math.round(share(sheet) * 100)}%</span>
          </>
        )}
      </span>
      <div className="relative">
        <h2 className="headline text-[1.6rem] sm:text-4xl">{sheet.title}</h2>
        <p className="mt-3 line-clamp-3 hidden text-sm leading-snug text-white/80 sm:block">{sheet.description}</p>
      </div>
      <span
        aria-hidden
        className="absolute inset-x-0 bottom-0 h-1 origin-left bg-white"
        style={{ transform: `scaleX(${share(sheet)})` }}
      />
    </Link>
  );
}

function SheetList({ title, sheets }: { title: string; sheets: SheetRow[] }) {
  if (sheets.length === 0) return null;
  return (
    <section>
      <h2 className="headline mb-5 text-3xl">{title}</h2>
      <ul className="border-t border-border">
        {sheets.map((sheet) => {
          const company = sheetCompany(sheet.slug);
          return (
            <li key={sheet.slug} className="border-b border-border">
              <Link href={`/sheets/${sheet.slug}`} className="flip relative flex h-14 items-center gap-3 px-2 sm:px-3">
                {company && <CompanyLogo slug={company} name={sheet.title} size={26} />}
                <span className="truncate font-medium">{sheet.title.replace(/ Sheet$/, "")}</span>
                <span aria-hidden className="leader" />
                <span className="mono text-[13px] text-muted-foreground">
                  {sheet.solved === null ? sheet.total : `${sheet.solved} / ${sheet.total}`}
                </span>
                {share(sheet) > 0 && (
                  <span
                    aria-hidden
                    className="absolute inset-x-0 -bottom-px h-px origin-left bg-lime"
                    style={{ transform: `scaleX(${share(sheet)})` }}
                  />
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
