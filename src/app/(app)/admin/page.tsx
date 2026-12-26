import { redirect } from "next/navigation";
import { Activity, CheckCircle2, ExternalLink, UserPlus, Users } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CompanyLogo } from "@/components/shared/company-logo";
import { Button } from "@/components/ui/button";
import { getUserStats } from "@/lib/user-stats";

export const metadata = { title: "Admin" };

export default async function AdminPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login?callbackUrl=/admin");
  if (session.user.role !== "ADMIN") redirect("/dashboard");

  const [companies, questions, stats, lastSynced, recentUsers] = await Promise.all([
    prisma.company.count(),
    prisma.question.count(),
    getUserStats(),
    prisma.company.findFirst({
      orderBy: { lastSyncedAt: "desc" },
      select: { lastSyncedAt: true },
    }),
    prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
      select: { id: true, name: true, email: true, xp: true, createdAt: true, role: true },
    }),
  ]);

  const busiest = Math.max(1, ...stats.weeks.map((w) => Math.max(w.signups, w.active)));

  return (
    <div className="space-y-6">
      <PageHeader title="Admin" description="How the site is doing. Only admins can see this." />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard icon={Users} label="Accounts" value={stats.total} hint={`${stats.solvers} have solved something`} />
        <StatCard icon={UserPlus} label="New in 30 days" value={stats.new30} hint={`${stats.new7} in the last 7`} />
        <StatCard icon={Activity} label="Active in 30 days" value={stats.active30} hint={`${stats.active7} in the last 7`} />
        <StatCard icon={CheckCircle2} label="Solved in 7 days" value={stats.solves7} hint="Questions ticked off" />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Week by week</CardTitle>
            <CardDescription>
              Signed-in activity only. Visits without an account are in Vercel, under Analytics.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <table className="w-full text-sm">
              <thead>
                <tr className="eyebrow border-b border-border text-left">
                  <th className="py-2 font-semibold">Week of</th>
                  <th className="py-2 font-semibold">New accounts</th>
                  <th className="py-2 font-semibold">Active people</th>
                </tr>
              </thead>
              <tbody>
                {stats.weeks.map((w) => (
                  <tr key={w.start.toISOString()} className="border-b border-border/50 last:border-0">
                    <td className="figure py-2 text-muted-foreground">
                      {w.start.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" })}
                    </td>
                    {[w.signups, w.active].map((n, i) => (
                      <td key={i} className="w-2/5 py-2 pr-4">
                        <span className="flex items-center gap-2">
                          <span className="figure w-6 text-right font-medium">{n}</span>
                          <span
                            aria-hidden
                            className={i === 0 ? "h-2 rounded-sm bg-foreground/25" : "h-2 rounded-sm bg-lime"}
                            style={{ width: `${(n / busiest) * 75}%` }}
                          />
                        </span>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Most saved companies</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {stats.topCompanies.length === 0 && <p className="text-sm text-muted-foreground">Nobody has saved one yet.</p>}
            {stats.topCompanies.map((c) => (
              <div key={c.slug} className="flex items-center gap-3 text-sm">
                <CompanyLogo slug={c.slug} name={c.name} size={24} />
                <span className="flex-1 truncate font-medium">{c.name}</span>
                <span className="figure text-muted-foreground">{c.saves}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Question data</CardTitle>
          <CardDescription>
            {companies.toLocaleString("en-US")} companies and {questions.toLocaleString("en-US")} questions.
            {lastSynced?.lastSyncedAt &&
              ` The newest lists are from ${lastSynced.lastSyncedAt.toLocaleDateString("en-US", { dateStyle: "medium" })}.`}{" "}
            GitHub checks for new ones every morning.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild variant="outline" size="sm">
            <a
              href="https://github.com/AadityaK21/leetcode-company-hub/actions/workflows/update-data.yml"
              target="_blank"
              rel="noreferrer"
            >
              See runs or update now <ExternalLink />
            </a>
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="font-display text-lg">Recent signups</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[480px] text-sm">
              <thead>
                <tr className="border-b border-border/70 text-left">
                  <th className="eyebrow p-2 font-normal">User</th>
                  <th className="eyebrow p-2 font-normal">Role</th>
                  <th className="eyebrow p-2 font-normal">XP</th>
                  <th className="eyebrow p-2 font-normal">Joined</th>
                </tr>
              </thead>
              <tbody>
                {recentUsers.map((u) => (
                  <tr key={u.id} className="border-b border-border/40 last:border-0">
                    <td className="p-2">
                      <p className="font-medium">{u.name ?? "—"}</p>
                      <p className="text-xs text-muted-foreground">{u.email}</p>
                    </td>
                    <td className="p-2 text-xs">{u.role}</td>
                    <td className="figure p-2">{u.xp}</td>
                    <td className="figure p-2 text-xs text-muted-foreground">
                      {u.createdAt.toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
