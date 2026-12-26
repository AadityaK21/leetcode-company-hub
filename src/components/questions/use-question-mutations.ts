"use client";

import { useMutation, useQueryClient, type QueryKey } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import type { QuestionRow, QuestionsResponse } from "@/lib/question-filters";

type UserState = NonNullable<QuestionRow["user"]>;
type Snapshot = [QueryKey, QuestionsResponse | undefined][];

export async function postJson(url: string, body: unknown, method = "POST") {
  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15_000), // fail fast on dead connections, then retry
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Something went wrong");
  return data;
}

/** Shared mutations for question rows and the detail page. */
export function useQuestionMutations() {
  const queryClient = useQueryClient();
  const { status: authStatus } = useSession();
  const router = useRouter();

  function guard(): boolean {
    if (authStatus !== "authenticated") {
      toast("Sign in to track your prep", {
        action: { label: "Sign in", onClick: () => router.push("/login") },
      });
      return false;
    }
    return true;
  }

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["questions"] });
    queryClient.invalidateQueries({ queryKey: ["question"] });
    queryClient.invalidateQueries({ queryKey: ["revisions"] });
    queryClient.invalidateQueries({ queryKey: ["bookmarks"] });
  };

  /** Show a change in every loaded list straight away; returns the old lists. */
  async function patchRow(questionId: string | undefined, change: (u: UserState) => Partial<UserState>) {
    await queryClient.cancelQueries({ queryKey: ["questions"] });
    const before: Snapshot = queryClient.getQueriesData<QuestionsResponse>({ queryKey: ["questions"] });
    queryClient.setQueriesData<QuestionsResponse>({ queryKey: ["questions"] }, (list) =>
      list && {
        ...list,
        rows: list.rows.map((row) => {
          if (row.id !== questionId) return row;
          const user = row.user ?? { status: "TODO", verified: false, bookmarked: false, hasNote: false, revision: null };
          return { ...row, user: { ...user, ...change(user) } };
        }),
      }
    );
    return { before };
  }

  function undo(e: Error, context: { before: Snapshot } | undefined) {
    for (const [key, list] of context?.before ?? []) queryClient.setQueryData(key, list);
    toast.error(e.message);
  }

  const setStatus = useMutation({
    mutationFn: (vars: { questionId: string; status: string }) => postJson("/api/progress", vars),
    onMutate: (vars) => patchRow(vars.questionId, () => ({ status: vars.status })),
    onSettled: invalidate,
    onSuccess: (_, vars) => {
      if (vars.status === "SOLVED") toast.success("Marked solved");
      if (vars.status === "MASTERED") toast.success("Marked mastered");
    },
    onError: (e: Error, _, context) => undo(e, context),
  });

  const toggleBookmark = useMutation({
    mutationFn: (vars: { questionId?: string; companyId?: string; sheetId?: string }) =>
      postJson("/api/bookmarks", vars),
    // It's a toggle: repeating a request that did get through would undo it.
    retry: false,
    onMutate: (vars) => patchRow(vars.questionId, (u) => ({ bookmarked: !u.bookmarked })),
    onSettled: invalidate,
    onSuccess: (data) => {
      toast.success(data.bookmarked ? "Bookmarked" : "Bookmark removed");
    },
    onError: (e: Error, _, context) => undo(e, context),
  });

  const revise = useMutation({
    mutationFn: (vars: {
      questionId: string;
      action: "schedule" | "review" | "master" | "remove";
      grade?: "easy" | "medium" | "hard" | "forgot";
    }) =>
      postJson("/api/revisions", vars),
    onSuccess: (_, vars) => {
      invalidate();
      if (vars.action === "schedule") toast.success("Added to your revision queue");
      if (vars.action === "review") {
        toast.success(
          vars.grade === "forgot"
            ? "Back in tomorrow's list"
            : "Reviewed. The next date is set."
        );
      }
      if (vars.action === "master") toast.success("Marked mastered");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return { setStatus, toggleBookmark, revise, guard };
}
