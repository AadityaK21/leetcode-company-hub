import { unstable_cache } from "next/cache";
import { Crown } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { levelFromXp, formatNumber, cn } from "@/lib/utils";

export const metadata = { title: "Leaderboard" };

const getTopUsers = () =>
  prisma.user.findMany({
    where: {
      OR: [{ settings: { is: null } }, { settings: { publicProfile: true } }],
    },
    orderBy: { xp: "desc" },
    take: 25,
    select: {
      id: true,
      name: true,
      image: true,
      xp: true,
      _count: {
        select: {
          progress: { where: { status: { in: ["SOLVED", "MASTERED"] } } },
        },
      },
    },
  });

/** For visitors who aren't signed in, so their visits don't wake the database (see lib/catalog.ts). */
const getSavedTopUsers = unstable_cache(getTopUsers, ["leaderboard"], {
  tags: ["leaderboard"],
  revalidate: 21_600,
});

export default async function LeaderboardPage() {
  const session = await auth();
  const myId = session?.user?.id ?? null;

  const users = await (myId ? getTopUsers() : getSavedTopUsers());

  const ranked = users.filter((u) => u.xp > 0);

  // The first three get the big numbers, once there are three.
  const top = ranked.length >= 3 ? 3 : 0;

  return (
    <div>
      <PageHeader
        title="Leaderboard"
        description="Top solvers by XP. Easy is worth 10, medium 25 and hard 50, plus bonuses for achievements."
      />

      {ranked.length === 0 ? (
        <EmptyState
          icon={Crown}
          title="No solvers yet"
          description="The first solved problem claims the top spot. It could be yours."
        />
      ) : (
        <div>
          {top > 0 && (
            <ol className="mb-12 grid grid-cols-3 border-y border-border">
              {ranked.slice(0, top).map((u, i) => (
                <li key={u.id} className="min-w-0 border-border p-3 sm:p-6 [&:not(:first-child)]:border-l">
                  <p className="headline figure text-6xl sm:text-8xl">{i + 1}</p>
                  <p className="mt-6 truncate font-medium sm:text-xl">
                    {u.name ?? "Anonymous"}
                    {u.id === myId && <span className="ml-1.5 text-sm text-muted-foreground">(you)</span>}
                  </p>
                  <p className="mono mt-1 text-[13px] text-muted-foreground">
                    {formatNumber(u.xp)} XP, {u._count.progress} solved
                  </p>
                </li>
              ))}
            </ol>
          )}

          {/* Ranked list */}
          <div className="border-t border-border">
            {ranked.slice(top).map((u, i) => {
              const { level } = levelFromXp(u.xp);
              const me = u.id === myId;
              return (
                <div
                  key={u.id}
                  className={cn("flip flex items-center gap-3 border-b border-border px-2 py-3 sm:px-3", me && "bg-secondary")}
                >
                  <span className="mono w-8 shrink-0 text-[13px] text-muted-foreground">
                    {top + i + 1}
                  </span>
                  <Avatar className="size-8">
                    <AvatarImage src={u.image ?? undefined} alt="" />
                    <AvatarFallback>{(u.name ?? "?").slice(0, 2).toUpperCase()}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">
                      {u.name ?? "Anonymous"}
                      {me && <span className="ml-1.5 text-xs text-muted-foreground">(you)</span>}
                    </p>
                    <p className="mono text-xs text-muted-foreground">
                      Level {level}, {u._count.progress} solved
                    </p>
                  </div>
                  <span className="mono text-sm font-semibold">{formatNumber(u.xp)} XP</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
