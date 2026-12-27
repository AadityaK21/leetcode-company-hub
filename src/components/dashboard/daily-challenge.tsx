import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import rain from "@/assets/rain.jpg";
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
      className="group relative flex min-h-60 flex-col justify-between overflow-hidden rounded-3xl bg-black p-6 text-white sm:min-h-72 sm:p-8"
    >
      <Image
        src={rain}
        alt=""
        fill
        sizes="(min-width: 1280px) 1280px, 130vw"
        placeholder="blur"
        className="object-cover object-[50%_35%] transition-transform duration-1000 ease-out group-hover:scale-[1.04]"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/30 to-transparent" />
      <p className="relative text-sm font-medium text-white/80">Today&apos;s question</p>
      <div className="relative flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div className="min-w-0">
          <p className="headline max-w-2xl text-4xl sm:text-6xl">{question.title}</p>
          <p className="mono mt-3.5 text-[13px] text-white/85">
            {DIFFICULTY_LABEL[question.difficulty]}, asked by {question.companiesCount}{" "}
            {question.companiesCount === 1 ? "company" : "companies"}
          </p>
        </div>
        <span className="flex h-10 items-center gap-2 rounded-full bg-white px-5 text-sm font-semibold text-black">
          {solved ? (
            <>
              <CheckCircle2 className="size-4 text-easy" /> Solved today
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
