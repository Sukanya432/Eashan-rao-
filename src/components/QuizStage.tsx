import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Gamepad2,
  KeyRound,
  Loader2,
  RotateCcw,
  Trophy,
  XCircle,
} from "lucide-react";
import { motion } from "motion/react";
import { QuizData } from "../types";
import { MarkdownMath } from "./MarkdownMath";

interface QuizStageProps {
  quiz: QuizData;
  hasLesson: boolean;
  onBackToLesson: () => void;
  onFinishQuiz: (score: number, total: number) => void;
  onAskAboutMissed: (missedTopicsPrompt: string) => void;
  onRegenerateQuiz: () => Promise<void>;
  isGeneratingQuiz: boolean;
  onNewStudy: () => void;
  onOpenGames: () => void;
}

const OPTION_LETTERS = ["A", "B", "C", "D"];

function getVerdictText(score: number, total: number): string {
  const ratio = total > 0 ? score / total : 0;
  if (ratio === 1) return "Perfect score! You completely mastered this.";
  if (ratio >= 0.8) return "Awesome work! Your focus is paying off.";
  if (ratio >= 0.6) return "Solid effort! Review the missed clue below to lock it in.";
  return "Good warm-up! Every tricky question is a step forward.";
}

export function QuizStage({
  quiz,
  hasLesson,
  onBackToLesson,
  onFinishQuiz,
  onAskAboutMissed,
  onRegenerateQuiz,
  isGeneratingQuiz,
  onNewStudy,
  onOpenGames,
}: QuizStageProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [showAnswerKey, setShowAnswerKey] = useState(false);

  const questions = quiz.questions;
  const currentQuestion = questions[currentIndex];
  const selectedOption = currentQuestion
    ? answers[currentQuestion.id]
    : undefined;
  const hasAnsweredCurrent = selectedOption !== undefined;

  const handleSelectOption = (optionIndex: number) => {
    if (!currentQuestion || hasAnsweredCurrent) return;
    setAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: optionIndex,
    }));
  };

  const handleNext = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex((i) => i + 1);
    } else {
      const score = questions.reduce(
        (acc, q) => (answers[q.id] === q.correctIndex ? acc + 1 : acc),
        0
      );
      setSubmitted(true);
      onFinishQuiz(score, questions.length);
    }
  };

  if (!currentQuestion && !submitted) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12 text-center space-y-4">
        <p className="text-slate-300">No quiz questions were generated.</p>
        <button
          type="button"
          onClick={hasLesson ? onBackToLesson : onNewStudy}
          className="px-4 py-2 rounded-lg bg-sky-500 text-slate-950 text-sm font-semibold cursor-pointer"
        >
          {hasLesson ? "Back to Explanation" : "Back to Capture"}
        </button>
      </div>
    );
  }

  if (showAnswerKey) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setShowAnswerKey(false)}
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-400 hover:text-white whitespace-nowrap cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            {submitted ? "Back to Quiz Results" : "Back to Interactive Quiz"}
          </button>
          <span className="text-xs text-slate-400 tabular-nums">
            {questions.length} Questions · Answer Key
          </span>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="pb-4 border-b border-slate-800 space-y-1">
            <p className="text-xs text-slate-400">
              Complete Answer Key &amp; Explanations
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-white">
              {quiz.quizTitle}
            </h1>
          </div>

          <div className="space-y-4">
            {questions.map((q, idx) => (
              <div
                key={q.id}
                className="rounded-xl border border-slate-800 p-5 space-y-2.5 bg-slate-950/60"
              >
                <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                  <span className="tabular-nums">
                    Question {idx + 1} · {q.conceptTag}
                  </span>
                  <span className="font-mono font-semibold text-emerald-400">
                    Answer: {OPTION_LETTERS[q.correctIndex]}
                  </span>
                </div>
                <MarkdownMath
                  content={q.prompt}
                  className="text-sm font-medium text-white"
                />
                <div className="text-sm text-emerald-300">
                  <span className="font-semibold">
                    {OPTION_LETTERS[q.correctIndex]}.{" "}
                  </span>
                  <MarkdownMath
                    content={q.options[q.correctIndex]}
                    className="inline [&_p]:inline text-emerald-300"
                  />
                </div>
                <div className="pt-2 border-t border-slate-800 text-xs text-slate-300">
                  <MarkdownMath content={q.explanation} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (submitted) {
    const score = questions.reduce(
      (acc, q) => (answers[q.id] === q.correctIndex ? acc + 1 : acc),
      0
    );
    const earnedPoints = 5 + score * 4;
    const missedQuestions = questions.filter(
      (q) => answers[q.id] !== q.correctIndex
    );

    const handleReviewMissedWithTutor = () => {
      const summary = missedQuestions
        .map(
          (q, idx) =>
            `${idx + 1}. (${q.conceptTag}) "${q.prompt}" — I picked "${q.options[answers[q.id]] ?? "none"}", but the right answer is "${q.options[q.correctIndex]}".`
        )
        .join("\n");
      onAskAboutMissed(
        `Can you help me understand the questions I missed on the quiz?\n\n${summary}`
      );
    };

    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-800">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-xs text-amber-300 font-medium">
                <Trophy className="w-4 h-4" />
                <span className="tabular-nums">
                  Quiz Complete · +{earnedPoints} study points earned
                </span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-semibold text-white">
                {quiz.quizTitle}
              </h1>
              <p className="text-sm text-slate-300">
                {getVerdictText(score, questions.length)}
              </p>
            </div>
            <div className="text-left sm:text-right shrink-0">
              <p className="text-xs text-slate-400">Final Score</p>
              <p className="font-mono text-3xl font-semibold text-white tabular-nums">
                {score} / {questions.length}
              </p>
            </div>
          </div>

          <div className="space-y-4">
            {questions.map((q, idx) => {
              const userChoice = answers[q.id];
              const isCorrect = userChoice === q.correctIndex;
              return (
                <div
                  key={q.id}
                  className="rounded-xl border border-slate-800 p-5 space-y-3 bg-slate-950/60"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs text-slate-400 tabular-nums">
                      Question {idx + 1} · {q.conceptTag}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                        isCorrect ? "text-emerald-400" : "text-red-400"
                      }`}
                    >
                      {isCorrect ? (
                        <>
                          <CheckCircle2 className="w-4 h-4" />
                          Correct
                        </>
                      ) : (
                        <>
                          <XCircle className="w-4 h-4" />
                          Needs Review
                        </>
                      )}
                    </span>
                  </div>

                  <MarkdownMath
                    content={q.prompt}
                    className="text-sm font-medium text-white"
                  />

                  <div className="text-xs space-y-1 pt-1">
                    {!isCorrect && userChoice !== undefined && (
                      <div className="text-red-300">
                        <span className="font-semibold">
                          Your answer ({OPTION_LETTERS[userChoice]}):{" "}
                        </span>
                        <MarkdownMath
                          content={q.options[userChoice]}
                          className="inline [&_p]:inline text-red-300"
                        />
                      </div>
                    )}
                    <div className="text-emerald-300">
                      <span className="font-semibold">
                        Answer Key ({OPTION_LETTERS[q.correctIndex]}):{" "}
                      </span>
                      <MarkdownMath
                        content={q.options[q.correctIndex]}
                        className="inline [&_p]:inline text-emerald-300"
                      />
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-800 text-xs text-slate-300">
                    <MarkdownMath content={q.explanation} />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="flex flex-wrap items-center gap-2.5">
              {hasLesson && (
                <button
                  type="button"
                  onClick={onBackToLesson}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[42px] rounded-xl border border-slate-700 bg-slate-800 text-sm font-medium text-slate-100 hover:bg-slate-700 whitespace-nowrap cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Back to Explanation
                </button>
              )}
              {hasLesson && missedQuestions.length > 0 && (
                <button
                  type="button"
                  onClick={handleReviewMissedWithTutor}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[42px] rounded-xl bg-sky-500 text-slate-950 text-sm font-semibold hover:bg-sky-400 whitespace-nowrap cursor-pointer"
                >
                  Ask Tutor About Missed Questions
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowAnswerKey(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[42px] rounded-xl border border-slate-700 bg-slate-800 text-sm font-medium text-slate-100 hover:bg-slate-700 whitespace-nowrap cursor-pointer"
              >
                <KeyRound className="w-4 h-4" />
                Summary Answer Key
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onOpenGames}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[42px] rounded-xl bg-amber-400 text-slate-950 text-sm font-semibold hover:bg-amber-300 whitespace-nowrap cursor-pointer"
              >
                <Gamepad2 className="w-4 h-4" />
                Play Games
              </button>
              <button
                type="button"
                disabled={isGeneratingQuiz}
                onClick={() => void onRegenerateQuiz()}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[42px] rounded-xl border border-slate-700 bg-slate-800 text-sm font-medium text-slate-100 hover:bg-slate-700 disabled:opacity-50 whitespace-nowrap cursor-pointer"
              >
                {isGeneratingQuiz ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <RotateCcw className="w-4 h-4" />
                )}
                New Quiz
              </button>
              <button
                type="button"
                onClick={onNewStudy}
                className="px-4 py-2.5 min-h-[42px] rounded-xl bg-sky-500 text-slate-950 text-sm font-semibold hover:bg-sky-400 whitespace-nowrap cursor-pointer"
              >
                Study Another Page
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    );
  }

  const isCurrentCorrect = selectedOption === currentQuestion.correctIndex;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={hasLesson ? onBackToLesson : onNewStudy}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-400 hover:text-white whitespace-nowrap cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          {hasLesson ? "Back to Explanation" : "Back to Capture"}
        </button>
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => setShowAnswerKey(true)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-400 hover:text-sky-300 whitespace-nowrap cursor-pointer"
          >
            <KeyRound className="w-3.5 h-3.5" />
            View Answer Key
          </button>
          <span className="text-xs font-mono text-slate-400 tabular-nums">
            Question {currentIndex + 1} of {questions.length}
          </span>
        </div>
      </div>

      {/* Linear Progress */}
      <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
        <div
          className="h-full bg-sky-400 transition-all duration-200"
          style={{
            width: `${
              ((currentIndex + (hasAnsweredCurrent ? 1 : 0)) /
                questions.length) *
              100
            }%`,
          }}
        />
      </div>

      <motion.section
        key={currentQuestion.id}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
        className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6"
      >
        <div className="space-y-2">
          <p className="text-xs text-slate-400">
            {quiz.quizTitle} · {currentQuestion.conceptTag}
          </p>
          <MarkdownMath
            content={currentQuestion.prompt}
            className="text-lg sm:text-xl font-semibold text-white"
          />
        </div>

        <div className="space-y-3">
          {currentQuestion.options.map((optionText, idx) => {
            const isSelected = selectedOption === idx;
            const isCorrectOption = idx === currentQuestion.correctIndex;

            let optionStyle =
              "border-slate-700 bg-slate-950/60 hover:border-slate-500 hover:bg-slate-800/80 text-slate-100";
            if (hasAnsweredCurrent) {
              if (isCorrectOption) {
                optionStyle =
                  "border-emerald-500 bg-emerald-500/15 text-white";
              } else if (isSelected && !isCorrectOption) {
                optionStyle = "border-red-500/80 bg-red-500/15 text-white";
              } else {
                optionStyle =
                  "border-slate-800 bg-slate-950/40 text-slate-500";
              }
            }

            return (
              <button
                key={idx}
                type="button"
                disabled={hasAnsweredCurrent}
                onClick={() => handleSelectOption(idx)}
                className={`w-full text-left rounded-xl border p-4 min-h-[52px] transition-colors flex items-start gap-3.5 cursor-pointer disabled:cursor-default ${optionStyle}`}
              >
                <span className="font-mono text-xs font-semibold w-6 h-6 rounded-md border border-slate-700 bg-slate-900 text-slate-200 flex items-center justify-center shrink-0 mt-0.5">
                  {OPTION_LETTERS[idx]}
                </span>
                <div className="flex-1 min-w-0">
                  <MarkdownMath
                    content={optionText}
                    className="text-sm sm:text-base [&_p]:my-0"
                  />
                </div>
                {hasAnsweredCurrent && isCorrectOption && (
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                )}
                {hasAnsweredCurrent && isSelected && !isCorrectOption && (
                  <XCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                )}
              </button>
            );
          })}
        </div>

        {hasAnsweredCurrent && (
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.14 }}
            className={`rounded-xl border p-4 space-y-1.5 ${
              isCurrentCorrect
                ? "border-emerald-500/40 bg-emerald-500/10"
                : "border-amber-500/40 bg-amber-500/10"
            }`}
          >
            <div className="flex items-center gap-2 text-xs font-semibold">
              {isCurrentCorrect ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span className="text-emerald-300">
                    Correct (+4 bonus pts!)
                  </span>
                </>
              ) : (
                <>
                  <XCircle className="w-4 h-4 text-amber-300" />
                  <span className="text-amber-200">
                    Not quite — the correct answer is{" "}
                    {OPTION_LETTERS[currentQuestion.correctIndex]}
                  </span>
                </>
              )}
            </div>
            <MarkdownMath
              content={currentQuestion.explanation}
              className="text-sm text-slate-200"
            />
          </motion.div>
        )}

        <div className="flex items-center justify-end pt-2">
          <button
            type="button"
            disabled={!hasAnsweredCurrent}
            onClick={handleNext}
            className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[42px] rounded-xl bg-sky-500 text-slate-950 text-sm font-semibold hover:bg-sky-400 disabled:opacity-40 transition-colors whitespace-nowrap cursor-pointer"
          >
            {currentIndex < questions.length - 1
              ? "Next Question"
              : "See Quiz Results"}
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </motion.section>
    </div>
  );
}
