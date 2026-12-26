import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { listQuestions } from "@/lib/question-list";
import { questionQuerySchema } from "@/lib/validations";

export async function GET(req: Request) {
  const params = Object.fromEntries(new URL(req.url).searchParams);
  const parsed = questionQuerySchema.safeParse(params);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid query" }, { status: 400 });
  }
  const session = await auth();
  return NextResponse.json(await listQuestions(parsed.data, session?.user?.id ?? null));
}
