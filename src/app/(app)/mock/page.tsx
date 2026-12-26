import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { MockInterview } from "@/components/mock/mock-interview";

export const metadata: Metadata = {
  title: "Mock Coding Interview with Real Company Questions",
  description:
    "A timed mock coding interview using LeetCode questions a company really asks. Pick Google, Amazon or 650+ more, set the clock, and see the topics only at the end. Free.",
};

export default async function MockPage({
  searchParams,
}: {
  searchParams: Promise<{ company?: string | string[] }>;
}) {
  const { company: slug } = await searchParams;
  const company =
    typeof slug === "string"
      ? await prisma.company.findUnique({ where: { slug }, select: { slug: true, name: true } })
      : null;
  return <MockInterview key={company?.slug} initialCompany={company} />;
}
