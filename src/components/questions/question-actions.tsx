"use client";

import * as React from "react";
import { Bookmark, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import { useQuestionMutations } from "@/components/questions/use-question-mutations";

const STATUS_STEPS = [
  { value: "TODO", label: "To do" },
  { value: "ATTEMPTED", label: "Attempted" },
  { value: "SOLVED", label: "Solved" },
  { value: "MASTERED", label: "Mastered" },
] as const;

export function QuestionActions({
  questionId,
  initialStatus,
  initialBookmarked,
  initialRevision,
}: {
  questionId: string;
  initialStatus: string;
  initialBookmarked: boolean;
  initialRevision: string | null;
}) {
  const { setStatus, toggleBookmark, revise, guard } = useQuestionMutations();
  const [status, setLocalStatus] = React.useState(initialStatus);
  const [bookmarked, setBookmarked] = React.useState(initialBookmarked);
  const [revision, setRevision] = React.useState(initialRevision);

  function updateStatus(next: string) {
    if (!guard()) return;
    setLocalStatus(next); // optimistic
    setStatus.mutate(
      { questionId, status: next },
      { onError: () => setLocalStatus(status) }
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      {/* Status stepper */}
      <Segmented
        label="Progress status"
        options={STATUS_STEPS}
        value={status}
        onChange={updateStatus}
        className="max-sm:w-full max-sm:[&>button]:flex-1"
      />

      <Button
        variant="outline"
        size="sm"
        onClick={() => {
          if (!guard()) return;
          setBookmarked((b) => !b);
          toggleBookmark.mutate({ questionId }, { onError: () => setBookmarked(bookmarked) });
        }}
      >
        <Bookmark className={cn(bookmarked && "fill-lime text-lime")} />
        {bookmarked ? "Bookmarked" : "Bookmark"}
      </Button>

      {revision && revision !== "MASTERED" ? (
        <div className="flex gap-1">
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              guard() &&
              revise.mutate({ questionId, action: "review", grade: "medium" }, { onSuccess: () => setRevision("REVISED") })
            }
          >
            <RotateCcw /> Reviewed
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              guard() &&
              revise.mutate({ questionId, action: "remove" }, { onSuccess: () => setRevision(null) })
            }
          >
            Remove
          </Button>
        </div>
      ) : (
        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            guard() &&
            revise.mutate(
              { questionId, action: "schedule" },
              { onSuccess: () => setRevision("NEEDS_REVISION") }
            )
          }
        >
          <RotateCcw /> Revise later
        </Button>
      )}
    </div>
  );
}
