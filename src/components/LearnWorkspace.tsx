import { useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  FileText,
  Gamepad2,
  HelpCircle,
  Loader2,
  Send,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import {
  ChatMessage,
  GradeLevel,
  LessonAnalysis,
  QuizOutcome,
  StudyDocument,
} from "../types";
import { MarkdownMath } from "./MarkdownMath";

interface LearnWorkspaceProps {
  gradeLevel: GradeLevel;
  document: StudyDocument | null;
  lesson: LessonAnalysis;
  chatHistory: ChatMessage[];
  quizOutcome: QuizOutcome;
  studyPoints: number;
  onSendFollowUp: (message: string) => Promise<void>;
  isSendingChat: boolean;
  onStartQuiz: (count: number, difficulty: "match" | "challenge") => Promise<void>;
  isGeneratingQuiz: boolean;
  onSkipQuiz: () => void;
  onNewQuestion: () => void;
  onOpenGames: () => void;
  onViewExistingQuiz?: () => void;
  hasExistingQuiz?: boolean;
  error: string | null;
}

export function LearnWorkspace({
  gradeLevel,
  document: studyDoc,
  lesson,
  chatHistory,
  quizOutcome,
  studyPoints,
  onSendFollowUp,
  isSendingChat,
  onStartQuiz,
  isGeneratingQuiz,
  onSkipQuiz,
  onNewQuestion,
  onOpenGames,
  onViewExistingQuiz,
  hasExistingQuiz,
  error,
}: LearnWorkspaceProps) {
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [expandAllSteps, setExpandAllSteps] = useState(false);
  const [followUpInput, setFollowUpInput] = useState("");
  const [zoom, setZoom] = useState(1);
  const [quizCount, setQuizCount] = useState<number>(
    gradeLevel === "elementary" ? 3 : 5
  );
  const [quizDifficulty, setQuizDifficulty] = useState<"match" | "challenge">(
    gradeLevel === "elementary" ? "match" : "challenge"
  );

  const handleAskSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = followUpInput.trim();
    if (!trimmed || isSendingChat) return;
    setFollowUpInput("");
    await onSendFollowUp(trimmed);
  };

  const handleDownloadPdf = () => {
    if (!studyDoc || studyDoc.mimeType !== "application/pdf") return;
    const link = window.document.createElement("a");
    link.href = studyDoc.previewUrl;
    link.download = studyDoc.fileName;
    window.document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const isPdf = studyDoc?.mimeType === "application/pdf";
  const isText = studyDoc?.sourceMode === "text";

  return (
    <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Workspace Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <button
          type="button"
          onClick={onNewQuestion}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-400 hover:text-white transition-colors whitespace-nowrap cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Capture
        </button>

        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
          <span>{lesson.subject}</span>
          <span aria-hidden="true">·</span>
          <span>{studyDoc?.fileName || "Saved lesson"}</span>
          {studyDoc?.pageCount && (
            <>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{studyDoc.pageCount} pages</span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={onOpenGames}
            className="inline-flex items-center gap-1.5 text-amber-300 hover:text-amber-200 font-medium tabular-nums cursor-pointer"
          >
            <Gamepad2 className="w-3.5 h-3.5" />
            {studyPoints} pts
          </button>
        </div>
      </div>

      {/* Two-Zone Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Zone: Source Material Reference */}
        <aside className="lg:col-span-5 lg:sticky lg:top-20 space-y-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-3 bg-slate-950/70">
              <span className="text-xs font-medium text-slate-300 truncate">
                {studyDoc?.fileName || "Reference Material"}
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                {!isPdf && !isText && studyDoc && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setZoom((z) => Math.max(1, Number((z - 0.25).toFixed(2))))
                      }
                      disabled={zoom <= 1}
                      aria-label="Zoom out"
                      className="p-1.5 rounded-md text-slate-400 hover:bg-slate-800 hover:text-white disabled:opacity-35 cursor-pointer"
                    >
                      <ZoomOut className="w-4 h-4" />
                    </button>
                    <span className="text-xs font-mono tabular-nums text-slate-300 w-10 text-center">
                      {Math.round(zoom * 100)}%
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setZoom((z) =>
                          Math.min(2.25, Number((z + 0.25).toFixed(2)))
                        )
                      }
                      disabled={zoom >= 2.25}
                      aria-label="Zoom in"
                      className="p-1.5 rounded-md text-slate-400 hover:bg-slate-800 hover:text-white disabled:opacity-35 cursor-pointer"
                    >
                      <ZoomIn className="w-4 h-4" />
                    </button>
                  </>
                )}
                {isPdf && studyDoc && (
                  <button
                    type="button"
                    onClick={handleDownloadPdf}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-slate-700 bg-slate-800 text-xs font-medium text-slate-200 hover:bg-slate-700 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download PDF
                  </button>
                )}
              </div>
            </div>

            <div className="bg-slate-950 max-h-[640px] overflow-auto">
              {!studyDoc ? (
                <div className="p-8 text-center space-y-2">
                  <FileText className="w-8 h-8 text-slate-500 mx-auto" />
                  <p className="text-sm font-medium text-slate-200">
                    Reopened from Study History
                  </p>
                  <p className="text-xs text-slate-400">
                    The original file isn’t stored in browser history to save
                    space, but your full explanation and notes are preserved.
                  </p>
                </div>
              ) : isText ? (
                <div className="p-6 bg-slate-950 text-sm text-slate-200 leading-relaxed whitespace-pre-wrap font-sans tracking-[0.01em]">
                  {studyDoc.textContent}
                </div>
              ) : isPdf ? (
                <object
                  data={studyDoc.previewUrl}
                  type="application/pdf"
                  className="w-full h-[520px] bg-slate-900"
                >
                  <div className="p-8 text-center space-y-3">
                    <FileText className="w-8 h-8 text-slate-400 mx-auto" />
                    <p className="text-sm text-slate-300">
                      PDF preview is ready ({studyDoc.fileName}).
                    </p>
                    <button
                      type="button"
                      onClick={handleDownloadPdf}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-sky-500 text-slate-950 text-xs font-semibold cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download PDF
                    </button>
                  </div>
                </object>
              ) : (
                <div className="p-3 flex items-center justify-center min-h-[320px]">
                  <img
                    src={studyDoc.previewUrl}
                    alt={studyDoc.fileName}
                    style={{
                      transform: `scale(${zoom})`,
                      transformOrigin: "top center",
                    }}
                    className="max-w-full rounded-lg transition-transform duration-150"
                  />
                </div>
              )}
            </div>
          </div>
        </aside>

        {/* Right Zone: Guided Explanation, Follow-Up Chat & Quiz Choice */}
        <main className="lg:col-span-7 space-y-6">
          {/* Lesson Overview Card */}
          <section className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <span>{lesson.subject}</span>
                <span aria-hidden="true">·</span>
                <span>{lesson.keyConcept}</span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-semibold text-white leading-tight">
                {lesson.title}
              </h1>
              <div className="text-slate-300 text-sm sm:text-base pt-1">
                <MarkdownMath content={lesson.summary} />
              </div>
            </div>

            {/* Key Formula or Rule */}
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 sm:p-5 space-y-1.5">
              <p className="text-xs font-semibold text-sky-400">
                Core Concept / Formula
              </p>
              <MarkdownMath
                content={lesson.keyFormulaOrRule}
                className="text-white font-medium"
              />
            </div>

            {/* Progressive Step-by-Step Walkthrough */}
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-base font-semibold text-white">
                  Step-by-step walkthrough
                </h2>
                <button
                  type="button"
                  onClick={() => setExpandAllSteps((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-400 hover:text-sky-300 cursor-pointer"
                >
                  {expandAllSteps ? (
                    <>
                      <ChevronUp className="w-3.5 h-3.5" />
                      Focus one step at a time
                    </>
                  ) : (
                    <>
                      <ChevronDown className="w-3.5 h-3.5" />
                      Show all {lesson.steps.length} steps
                    </>
                  )}
                </button>
              </div>

              {!expandAllSteps && lesson.steps.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-950 border border-slate-800 rounded-xl">
                  {lesson.steps.map((step, idx) => (
                    <button
                      key={step.stepNumber}
                      type="button"
                      onClick={() => setActiveStepIndex(idx)}
                      className={`px-3 py-2 rounded-lg text-xs font-medium transition-colors tabular-nums whitespace-nowrap cursor-pointer ${
                        activeStepIndex === idx
                          ? "bg-sky-500 text-slate-950 font-semibold"
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      Step {String(step.stepNumber).padStart(2, "0")}
                    </button>
                  ))}
                </div>
              )}

              <AnimatePresence mode="wait">
                <motion.div
                  key={expandAllSteps ? "all" : `step-${activeStepIndex}`}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                  className="space-y-4"
                >
                  {(expandAllSteps
                    ? lesson.steps
                    : lesson.steps[activeStepIndex]
                    ? [lesson.steps[activeStepIndex]]
                    : []
                  ).map((step) => (
                    <div
                      key={step.stepNumber}
                      className="rounded-xl border border-slate-800 bg-slate-950/60 p-5 space-y-3"
                    >
                      <div className="flex items-baseline gap-2.5">
                        <span className="font-mono text-xs font-medium text-sky-400 tabular-nums shrink-0">
                          {String(step.stepNumber).padStart(2, "0")}.
                        </span>
                        <h3 className="text-base font-semibold text-white">
                          {step.title}
                        </h3>
                      </div>
                      <MarkdownMath content={step.explanation} />
                      <div className="pt-2 border-t border-slate-800 text-xs text-slate-400">
                        <span className="font-semibold text-slate-200">
                          Key takeaway:{" "}
                        </span>
                        {step.takeaway}
                      </div>
                    </div>
                  ))}
                </motion.div>
              </AnimatePresence>

              {!expandAllSteps && lesson.steps.length > 1 && (
                <div className="flex items-center justify-between pt-1">
                  <button
                    type="button"
                    onClick={() => setActiveStepIndex((i) => Math.max(0, i - 1))}
                    disabled={activeStepIndex === 0}
                    className="px-3.5 py-2 min-h-[40px] rounded-lg border border-slate-700 bg-slate-800 text-xs font-medium text-slate-200 hover:bg-slate-700 disabled:opacity-40 cursor-pointer"
                  >
                    Previous Step
                  </button>
                  <span className="text-xs text-slate-400 tabular-nums">
                    Step {activeStepIndex + 1} of {lesson.steps.length}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveStepIndex((i) =>
                        Math.min(lesson.steps.length - 1, i + 1)
                      )
                    }
                    disabled={activeStepIndex === lesson.steps.length - 1}
                    className="px-3.5 py-2 min-h-[40px] rounded-lg border border-slate-700 bg-slate-800 text-xs font-medium text-slate-200 hover:bg-slate-700 disabled:opacity-40 cursor-pointer"
                  >
                    Next Step
                  </button>
                </div>
              )}
            </div>

            {/* Final Answer / Synthesis */}
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-5 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Solution &amp; Summary</span>
              </div>
              <MarkdownMath
                content={lesson.finalAnswerOrConclusion}
                className="text-slate-100"
              />
            </div>
          </section>

          {/* Interactive Follow-Up Questions */}
          <section className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div className="space-y-1">
                <h2 className="text-base font-semibold text-white">
                  Ask a follow-up question
                </h2>
                <p className="text-xs text-slate-400">
                  Curious about a step? Ask anything—each question earns +5 study
                  points toward arcade games.
                </p>
              </div>
            </div>

            {chatHistory.length > 0 && (
              <div className="space-y-4 max-h-[380px] overflow-y-auto pr-1">
                {chatHistory.map((msg) => (
                  <div
                    key={msg.id}
                    className={`rounded-xl p-4 ${
                      msg.role === "user"
                        ? "bg-sky-500/15 border border-sky-500/30 text-white ml-6 sm:ml-12"
                        : "bg-slate-950/70 border border-slate-800 mr-4 sm:mr-8"
                    }`}
                  >
                    <p className="text-xs font-medium text-slate-400 mb-1">
                      {msg.role === "user" ? "You" : "Folio Tutor"}
                    </p>
                    <MarkdownMath content={msg.text} className="text-sm" />
                  </div>
                ))}
              </div>
            )}

            {lesson.suggestedFollowUps.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {lesson.suggestedFollowUps.map((promptText) => (
                  <button
                    key={promptText}
                    type="button"
                    disabled={isSendingChat || !studyDoc}
                    onClick={() => void onSendFollowUp(promptText)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-800/80 text-xs font-medium text-slate-200 hover:bg-slate-800 hover:text-white transition-colors disabled:opacity-50 text-left cursor-pointer"
                  >
                    <HelpCircle className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                    <span>{promptText}</span>
                  </button>
                ))}
              </div>
            )}

            <form onSubmit={handleAskSubmit} className="flex items-center gap-2.5">
              <input
                type="text"
                value={followUpInput}
                onChange={(e) => setFollowUpInput(e.target.value)}
                disabled={!studyDoc || isSendingChat}
                placeholder={
                  studyDoc
                    ? "Ask about a step, formula, or check your answer..."
                    : "Reopen or upload a file to ask live follow-up questions"
                }
                className="flex-1 px-4 py-2.5 min-h-[44px] rounded-xl border border-slate-700 bg-slate-950 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500/25 focus:border-sky-400 disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={!studyDoc || isSendingChat || !followUpInput.trim()}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-sky-500 text-slate-950 text-sm font-semibold hover:bg-sky-400 disabled:opacity-45 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isSendingChat ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                Ask
              </button>
            </form>
          </section>

          {/* Optional Quiz Choice Card */}
          <section className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="space-y-1">
                <h2 className="font-display text-xl font-semibold text-white">
                  Ready to test your brain for bonus points?
                </h2>
                <p className="text-sm text-slate-300">
                  Take a tailored quiz to earn up to +25 study points, or skip it
                  if you already feel confident!
                </p>
              </div>
              {quizOutcome.status === "completed" && (
                <div className="text-xs font-medium text-emerald-400 shrink-0 tabular-nums">
                  Completed · {quizOutcome.score} / {quizOutcome.total}
                </div>
              )}
              {quizOutcome.status === "skipped" && (
                <div className="text-xs font-medium text-slate-400 shrink-0">
                  Quiz skipped
                </div>
              )}
            </div>

            {quizOutcome.status === "skipped" && (
              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 text-sm text-slate-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <span>
                  Quiz skipped! Keep asking questions above, visit the Arcade
                  to spend your points, or study another page.
                </span>
                <button
                  type="button"
                  onClick={onNewQuestion}
                  className="px-3.5 py-2 min-h-[40px] rounded-lg border border-slate-700 bg-slate-800 text-xs font-semibold text-white hover:bg-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Study Another Page
                </button>
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
              <div className="flex flex-wrap items-center gap-3">
                <div className="inline-flex items-center gap-1 p-1 bg-slate-950 border border-slate-800 rounded-lg">
                  {[3, 4, 5].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setQuizCount(num)}
                      className={`px-2.5 py-1.5 rounded-md text-xs font-medium tabular-nums whitespace-nowrap cursor-pointer ${
                        quizCount === num
                          ? "bg-slate-800 text-white"
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      {num} Questions
                    </button>
                  ))}
                </div>

                <div className="inline-flex items-center gap-1 p-1 bg-slate-950 border border-slate-800 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setQuizDifficulty("match")}
                    className={`px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer ${
                      quizDifficulty === "match"
                        ? "bg-slate-800 text-white"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    Match Level
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuizDifficulty("challenge")}
                    className={`px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer ${
                      quizDifficulty === "challenge"
                        ? "bg-slate-800 text-white"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    Challenging
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                {quizOutcome.status !== "skipped" && (
                  <button
                    type="button"
                    onClick={onSkipQuiz}
                    disabled={isGeneratingQuiz}
                    className="px-4 py-2.5 min-h-[42px] rounded-xl border border-slate-700 bg-slate-800 text-sm font-medium text-slate-200 hover:bg-slate-700 whitespace-nowrap cursor-pointer"
                  >
                    No Thanks, Skip Quiz
                  </button>
                )}

                {hasExistingQuiz && onViewExistingQuiz && (
                  <button
                    type="button"
                    onClick={onViewExistingQuiz}
                    className="px-4 py-2.5 min-h-[42px] rounded-xl border border-slate-700 bg-slate-800 text-sm font-medium text-white hover:bg-slate-700 whitespace-nowrap cursor-pointer"
                  >
                    Resume Quiz
                  </button>
                )}

                <button
                  type="button"
                  disabled={!studyDoc || isGeneratingQuiz}
                  onClick={() => void onStartQuiz(quizCount, quizDifficulty)}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[42px] rounded-xl bg-sky-500 text-slate-950 text-sm font-semibold hover:bg-sky-400 disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
                >
                  {isGeneratingQuiz ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Building Quiz...
                    </>
                  ) : quizOutcome.status === "completed" ? (
                    "Generate New Quiz"
                  ) : (
                    "Take Practice Quiz"
                  )}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-800/80 bg-red-950/60 px-4 py-3 text-sm text-red-200"
              >
                {error}
              </div>
            )}
          </section>
        </main>
      </div>
    </div>
  );
}
