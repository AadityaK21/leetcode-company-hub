import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import river from "@/assets/river.jpg";
import { DIFFICULTY_LABEL } from "@/lib/utils";
import type { Difficulty } from "@prisma/client";

/** The question of the day, the same one for everybody. */
export function DailyChallenge({
  question,
  solved,
}: {
  question: { slug: string; title: string; difficulty: Difficulty; companiesCount: number } | null;
  solved: boolean;
}) {
  if (!question) return null;

  return (
    <Link
      href={`/problems/${question.slug}`}
      className="group relative flex min-h-52 flex-col justify-between overflow-hidden rounded-xl bg-[#0c1412] p-6 text-[#f5f2e9] sm:p-7"
    >
      <Image
        src={river}
        alt=""
        fill
        sizes="(min-width: 1280px) 1200px, 100vw"
        placeholder="blur"
        className="object-cover object-[50%_42%] transition-transform duration-1000 ease-out group-hover:scale-[1.04]"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/45 to-black/10" />
      <p className="relative text-sm font-medium text-white/80">Today&apos;s question</p>
      <div className="relative flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div className="min-w-0">
          <p className="headline max-w-2xl text-3xl sm:text-4xl">{question.title}</p>
          <p className="mt-2.5 text-sm text-white/80">
            {DIFFICULTY_LABEL[question.difficulty]}, asked by {question.companiesCount}{" "}
            {question.companiesCount === 1 ? "company" : "companies"}
          </p>
        </div>
        <span className="flex items-center gap-2 text-sm font-semibold">
          {solved ? (
            <>
              <CheckCircle2 className="size-4 text-emerald-300" /> Solved today
            </>
          ) : (
            <>
              Solve it
              <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
            </>
          )}
        </span>
      </div>
    </Link>
  );
}
