import { ArrowRight, BookOpen, Trash2 } from "lucide-react";
import { SavedSession } from "../types";

interface HistoryViewProps {
  sessions: SavedSession[];
  onReopenSession: (session: SavedSession) => void;
  onDeleteSession: (id: string) => void;
  onStartNew: () => void;
}

export function HistoryView({
  sessions,
  onReopenSession,
  onDeleteSession,
  onStartNew,
}: HistoryViewProps) {
  const completedQuizzes = sessions.filter(
    (s) => s.quizOutcome.status === "completed" && (s.quizOutcome.total ?? 0) > 0
  );
  const totalScore = completedQuizzes.reduce(
    (acc, s) => acc + (s.quizOutcome.score ?? 0),
    0
  );
  const totalPossible = completedQuizzes.reduce(
    (acc, s) => acc + (s.quizOutcome.total ?? 0),
    0
  );

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-white">
            Study History
          </h1>
          <p className="text-sm text-slate-400">
            Revisit explanations and notes from your previous textbook and
            worksheet sessions.
          </p>
        </div>
        <button
          type="button"
          onClick={onStartNew}
          className="px-4 py-2.5 min-h-[42px] rounded-xl bg-sky-500 text-slate-950 text-sm font-semibold hover:bg-sky-400 whitespace-nowrap cursor-pointer"
        >
          New Question
        </button>
      </div>

      {sessions.length > 0 && (
        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400 pb-3 border-b border-slate-800 tabular-nums">
          <span>{sessions.length} saved lessons</span>
          <span aria-hidden="true">·</span>
          <span>{completedQuizzes.length} quizzes finished</span>
          {totalPossible > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span>
                Overall quiz accuracy:{" "}
                {Math.round((totalScore / totalPossible) * 100)}% ({totalScore}/
                {totalPossible})
              </span>
            </>
          )}
        </div>
      )}

      {sessions.length === 0 ? (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-10 text-center space-y-3">
          <div className="mx-auto w-12 h-12 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-sky-400">
            <BookOpen className="w-5 h-5" />
          </div>
          <p className="text-base font-medium text-white">
            No study sessions saved yet
          </p>
          <p className="text-sm text-slate-400 max-w-md mx-auto">
            Upload a PDF, snap a photo, or try one of the sample worksheets to
            save your first guided lesson here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {sessions.map((session) => {
            const dateLabel = new Date(session.createdAt).toLocaleDateString(
              undefined,
              { month: "short", day: "numeric", year: "numeric" }
            );
            const quizLabel =
              session.quizOutcome.status === "completed"
                ? `Quiz ${session.quizOutcome.score}/${session.quizOutcome.total}`
                : session.quizOutcome.status === "skipped"
                ? "Quiz skipped"
                : "No quiz taken";

            return (
              <div
                key={session.id}
                className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                    <span>{session.subject}</span>
                    <span aria-hidden="true">·</span>
                    <span>{dateLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{quizLabel}</span>
                  </div>
                  <h2 className="text-base font-semibold text-white truncate">
                    {session.title}
                  </h2>
                  <p className="text-sm text-slate-400 line-clamp-1">
                    {session.summary}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onReopenSession(session)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-lg border border-slate-700 bg-slate-800 text-xs font-semibold text-white hover:bg-slate-700 whitespace-nowrap cursor-pointer"
                  >
                    Open Lesson
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteSession(session.id)}
                    aria-label="Delete session"
                    className="p-2 min-h-[40px] min-w-[40px] rounded-lg border border-slate-700 bg-slate-800 text-slate-400 hover:text-red-400 hover:bg-red-950/50 flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
