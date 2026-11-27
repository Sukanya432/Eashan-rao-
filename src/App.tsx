import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { CaptureStage } from "./components/CaptureStage";
import { GamesView } from "./components/GamesView";
import { HistoryView } from "./components/HistoryView";
import { LearnWorkspace } from "./components/LearnWorkspace";
import { OnboardingFlow } from "./components/OnboardingFlow";
import { QuizStage } from "./components/QuizStage";
import {
  AppStage,
  ChatMessage,
  GameHighScores,
  GradeLevel,
  LessonAnalysis,
  PointsState,
  QuizData,
  QuizOutcome,
  SavedSession,
  StudyDocument,
} from "./types";
import {
  calculateActiveStreak,
  getLocalDateKey,
  getStreakBonusAmount,
} from "./utils/streak";

const SESSIONS_STORAGE_KEY = "folio_study_sessions_v1";
const POINTS_STORAGE_KEY = "folio_study_points_v1";
const GRADE_STORAGE_KEY = "folio_grade_level_v1";

function loadGradeLevel(): GradeLevel | null {
  try {
    const raw = localStorage.getItem(GRADE_STORAGE_KEY);
    if (raw === "elementary" || raw === "middle" || raw === "high") {
      return raw;
    }
    return null;
  } catch {
    return null;
  }
}

function saveGradeLevel(level: GradeLevel) {
  try {
    localStorage.setItem(GRADE_STORAGE_KEY, level);
  } catch {
    // Ignore storage issues
  }
}

function loadSessions(): SavedSession[] {
  try {
    const raw = localStorage.getItem(SESSIONS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveSessions(sessions: SavedSession[]) {
  try {
    localStorage.setItem(
      SESSIONS_STORAGE_KEY,
      JSON.stringify(sessions.slice(0, 25))
    );
  } catch {
    // Ignore storage quota issues gracefully
  }
}

function loadPoints(): PointsState {
  try {
    const raw = localStorage.getItem(POINTS_STORAGE_KEY);
    if (!raw) {
      return {
        balance: 0,
        lifetimeEarned: 0,
        gamesPlayed: 0,
        highScores: {},
        studyDays: [],
        bestStreak: 0,
      };
    }
    const parsed = JSON.parse(raw) as Partial<PointsState>;
    return {
      balance: Number(parsed.balance) || 0,
      lifetimeEarned: Number(parsed.lifetimeEarned) || 0,
      gamesPlayed: Number(parsed.gamesPlayed) || 0,
      highScores: parsed.highScores ?? {},
      studyDays: Array.isArray(parsed.studyDays) ? parsed.studyDays : [],
      bestStreak: Number(parsed.bestStreak) || 0,
      lastStreakBonusDate: parsed.lastStreakBonusDate,
      lastStreakBonusAmount: parsed.lastStreakBonusAmount,
    };
  } catch {
    return {
      balance: 0,
      lifetimeEarned: 0,
      gamesPlayed: 0,
      highScores: {},
      studyDays: [],
      bestStreak: 0,
    };
  }
}

function savePoints(points: PointsState) {
  try {
    localStorage.setItem(POINTS_STORAGE_KEY, JSON.stringify(points));
  } catch {
    // Ignore storage quota issues gracefully
  }
}

export default function App() {
  const [gradeLevel, setGradeLevel] = useState<GradeLevel | null>(() =>
    loadGradeLevel()
  );
  const [showOnboarding, setShowOnboarding] = useState<boolean>(
    () => loadGradeLevel() === null
  );

  const [stage, setStage] = useState<AppStage>("capture");
  const [activeDoc, setActiveDoc] = useState<StudyDocument | null>(null);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [lesson, setLesson] = useState<LessonAnalysis | null>(null);
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [quizData, setQuizData] = useState<QuizData | null>(null);
  const [quizOutcome, setQuizOutcome] = useState<QuizOutcome>({
    status: "not-decided",
  });
  const [lastQuizParams, setLastQuizParams] = useState<{
    count: number;
    difficulty: "match" | "challenge";
  }>({ count: 5, difficulty: "challenge" });

  const [sessions, setSessions] = useState<SavedSession[]>(() => loadSessions());
  const [points, setPoints] = useState<PointsState>(() => loadPoints());
  const [pointsNotice, setPointsNotice] = useState<string | null>(null);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isSendingChat, setIsSendingChat] = useState(false);
  const [isGeneratingQuiz, setIsGeneratingQuiz] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    saveSessions(sessions);
  }, [sessions]);

  useEffect(() => {
    savePoints(points);
  }, [points]);

  const handleCompleteOnboarding = (level: GradeLevel) => {
    setGradeLevel(level);
    saveGradeLevel(level);
    setShowOnboarding(false);
    setStage("capture");
  };

  const awardPoints = (amount: number, reason: string) => {
    if (amount <= 0) return;
    const todayKey = getLocalDateKey();
    const studyDays = points.studyDays.includes(todayKey)
      ? points.studyDays
      : [...points.studyDays, todayKey];

    const { currentStreak } = calculateActiveStreak(studyDays);
    const shouldAwardStreakBonus =
      currentStreak >= 2 && points.lastStreakBonusDate !== todayKey;
    const streakBonus = shouldAwardStreakBonus
      ? getStreakBonusAmount(currentStreak)
      : 0;

    const totalAwarded = amount + streakBonus;
    const noticeText =
      streakBonus > 0
        ? `+${totalAwarded} pts · ${reason} + ${currentStreak}-day streak bonus (+${streakBonus})`
        : `+${amount} pts · ${reason}`;

    setPoints((prev) => {
      const prevDays = prev.studyDays.includes(todayKey)
        ? prev.studyDays
        : [...prev.studyDays, todayKey];
      const { currentStreak: latestStreak } = calculateActiveStreak(prevDays);
      const giveBonus =
        latestStreak >= 2 && prev.lastStreakBonusDate !== todayKey;
      const bonus = giveBonus ? getStreakBonusAmount(latestStreak) : 0;

      return {
        ...prev,
        balance: prev.balance + amount + bonus,
        lifetimeEarned: prev.lifetimeEarned + amount + bonus,
        studyDays: prevDays,
        bestStreak: Math.max(prev.bestStreak, latestStreak),
        lastStreakBonusDate: giveBonus ? todayKey : prev.lastStreakBonusDate,
        lastStreakBonusAmount: giveBonus ? bonus : prev.lastStreakBonusAmount,
      };
    });

    setPointsNotice(noticeText);
    setTimeout(() => {
      setPointsNotice((curr) => (curr === noticeText ? null : curr));
    }, 3600);
  };

  const handleSpendPoints = (cost: number): boolean => {
    if (points.balance < cost) return false;
    setPoints((prev) => ({
      ...prev,
      balance: prev.balance - cost,
      gamesPlayed: prev.gamesPlayed + 1,
    }));
    return true;
  };

  const handleUpdateHighScore = (
    key: keyof GameHighScores,
    value: number,
    lowerIsBetter = false
  ) => {
    setPoints((prev) => {
      const current = prev.highScores[key];
      const isBetter =
        current === undefined
          ? true
          : lowerIsBetter
          ? value < current
          : value > current;
      if (!isBetter) return prev;
      return {
        ...prev,
        highScores: {
          ...prev.highScores,
          [key]: value,
        },
      };
    });
  };

  const syncSessionToHistory = (
    sessionId: string,
    updatedLesson: LessonAnalysis,
    updatedChat: ChatMessage[],
    updatedOutcome: QuizOutcome,
    docFileName: string
  ) => {
    setSessions((prev) => {
      const existing = prev.find((s) => s.id === sessionId);
      const record: SavedSession = {
        id: sessionId,
        title: updatedLesson.title,
        subject: updatedLesson.subject,
        summary: updatedLesson.summary,
        fileName: docFileName,
        createdAt: existing?.createdAt ?? Date.now(),
        quizOutcome: updatedOutcome,
        lesson: updatedLesson,
        chatHistory: updatedChat,
      };
      const rest = prev.filter((s) => s.id !== sessionId);
      return [record, ...rest];
    });
  };

  const activeGrade: GradeLevel = gradeLevel ?? "high";

  const handleStartStudy = async (doc: StudyDocument, question: string) => {
    setError(null);
    setIsAnalyzing(true);
    try {
      const response = await fetch("/api/study/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mimeType: doc.mimeType,
          data: doc.base64Data,
          textContent: doc.textContent,
          fileName: doc.fileName,
          question,
          gradeLevel: activeGrade,
        }),
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload.error || "Could not analyze your material.");
      }

      const newLesson = payload as LessonAnalysis;
      const newSessionId = crypto.randomUUID();
      const initialChat: ChatMessage[] = question.trim()
        ? [
            {
              id: crypto.randomUUID(),
              role: "user",
              text: question.trim(),
              timestamp: Date.now(),
            },
          ]
        : [];
      const initialOutcome: QuizOutcome = { status: "not-decided" };

      setActiveDoc(doc);
      setActiveSessionId(newSessionId);
      setLesson(newLesson);
      setChatHistory(initialChat);
      setQuizData(null);
      setQuizOutcome(initialOutcome);
      syncSessionToHistory(
        newSessionId,
        newLesson,
        initialChat,
        initialOutcome,
        doc.fileName
      );
      awardPoints(10, "Lesson studied");
      setStage("learn");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while analyzing your material."
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSendFollowUp = async (message: string) => {
    if (!activeDoc || !lesson || !activeSessionId) return;
    setError(null);

    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      text: message,
      timestamp: Date.now(),
    };
    const nextHistory = [...chatHistory, userMsg];
    setChatHistory(nextHistory);
    setIsSendingChat(true);

    try {
      const response = await fetch("/api/study/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mimeType: activeDoc.mimeType,
          data: activeDoc.base64Data,
          textContent: activeDoc.textContent,
          history: nextHistory.map((m) => ({ role: m.role, text: m.text })),
          message,
          gradeLevel: activeGrade,
        }),
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload.error || "Unable to get a follow-up answer.");
      }

      const modelMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: "model",
        text: payload.reply,
        timestamp: Date.now(),
      };
      const finalHistory = [...nextHistory, modelMsg];
      setChatHistory(finalHistory);
      syncSessionToHistory(
        activeSessionId,
        lesson,
        finalHistory,
        quizOutcome,
        activeDoc.fileName
      );
      awardPoints(5, "Follow-up question");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to send follow-up question."
      );
    } finally {
      setIsSendingChat(false);
    }
  };

  const handleStartQuiz = async (
    count: number,
    difficulty: "match" | "challenge",
    docOverride?: StudyDocument
  ) => {
    const targetDoc = docOverride ?? activeDoc;
    if (!targetDoc) return;

    setError(null);
    setIsGeneratingQuiz(true);
    setLastQuizParams({ count, difficulty });

    try {
      const response = await fetch("/api/study/quiz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mimeType: targetDoc.mimeType,
          data: targetDoc.base64Data,
          textContent: targetDoc.textContent,
          lessonTitle: lesson?.title ?? targetDoc.fileName,
          lessonSummary: lesson?.summary ?? "",
          chatHistory: chatHistory.map((m) => ({ role: m.role, text: m.text })),
          count,
          difficulty,
          gradeLevel: activeGrade,
        }),
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload.error || "Could not generate quiz.");
      }

      if (docOverride) {
        setActiveDoc(docOverride);
        setLesson(null);
        setChatHistory([]);
        setActiveSessionId(null);
        setQuizOutcome({ status: "not-decided" });
      }

      setQuizData(payload as QuizData);
      setStage("quiz");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while creating the quiz."
      );
    } finally {
      setIsGeneratingQuiz(false);
    }
  };

  const handleDirectQuiz = async (doc: StudyDocument) => {
    await handleStartQuiz(
      activeGrade === "elementary" ? 3 : 5,
      activeGrade === "elementary" ? "match" : "challenge",
      doc
    );
  };

  const handleSkipQuiz = () => {
    const skippedOutcome: QuizOutcome = { status: "skipped" };
    setQuizOutcome(skippedOutcome);
    if (activeSessionId && lesson) {
      syncSessionToHistory(
        activeSessionId,
        lesson,
        chatHistory,
        skippedOutcome,
        activeDoc?.fileName || "Study Page"
      );
    }
  };

  const handleFinishQuiz = (score: number, total: number) => {
    const completedOutcome: QuizOutcome = {
      status: "completed",
      score,
      total,
      completedAt: Date.now(),
    };
    setQuizOutcome(completedOutcome);
    if (activeSessionId && lesson) {
      syncSessionToHistory(
        activeSessionId,
        lesson,
        chatHistory,
        completedOutcome,
        activeDoc?.fileName || "Study Page"
      );
    }
    const earned = 5 + score * 4;
    awardPoints(earned, `Quiz (${score}/${total})`);
  };

  const handleAskAboutMissed = (missedTopicsPrompt: string) => {
    setStage("learn");
    void handleSendFollowUp(missedTopicsPrompt);
  };

  const handleNewQuestion = () => {
    setError(null);
    setStage("capture");
  };

  const handleReopenSession = (session: SavedSession) => {
    setError(null);
    setActiveDoc(null);
    setActiveSessionId(session.id);
    setLesson(session.lesson);
    setChatHistory(session.chatHistory);
    setQuizOutcome(session.quizOutcome);
    setQuizData(null);
    setStage("learn");
  };

  const handleDeleteSession = (id: string) => {
    setSessions((prev) => prev.filter((s) => s.id !== id));
    if (activeSessionId === id) {
      setActiveSessionId(null);
      setLesson(null);
      setActiveDoc(null);
      setQuizData(null);
      setStage("capture");
    }
  };

  const quizzesCompleted = sessions.filter(
    (s) => s.quizOutcome.status === "completed"
  ).length;

  if (showOnboarding) {
    return <OnboardingFlow onComplete={handleCompleteOnboarding} />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
      {/* Strict 3-Zone Top Bar */}
      <header className="bg-slate-900/95 backdrop-blur border-b border-slate-800 sticky top-0 z-20">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text wordmark */}
          <button
            type="button"
            onClick={() => setStage("capture")}
            className="font-display text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            Folio
          </button>

          {/* Zone 2: Clean single-line text nav links */}
          <nav
            aria-label="Primary"
            className="flex items-center gap-4 sm:gap-6 text-sm font-medium"
          >
            <button
              type="button"
              onClick={() => setStage("capture")}
              className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                stage === "capture"
                  ? "text-white underline underline-offset-8 decoration-2 decoration-sky-400"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Capture
            </button>
            <button
              type="button"
              disabled={!lesson}
              onClick={() => lesson && setStage("learn")}
              className={`hidden sm:inline-block py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                stage === "learn"
                  ? "text-white underline underline-offset-8 decoration-2 decoration-sky-400"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Learn
            </button>
            <button
              type="button"
              disabled={!quizData}
              onClick={() => quizData && setStage("quiz")}
              className={`hidden sm:inline-block py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                stage === "quiz"
                  ? "text-white underline underline-offset-8 decoration-2 decoration-sky-400"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Quiz
            </button>
            <button
              type="button"
              onClick={() => setStage("games")}
              className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                stage === "games"
                  ? "text-white underline underline-offset-8 decoration-2 decoration-amber-400"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Games
            </button>
            <button
              type="button"
              onClick={() => setStage("history")}
              className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                stage === "history"
                  ? "text-white underline underline-offset-8 decoration-2 decoration-sky-400"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              History
            </button>
          </nav>

          {/* Zone 3: Single primary action */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleNewQuestion}
              className="px-4 py-2 min-h-[40px] rounded-lg bg-sky-500 text-slate-950 text-xs sm:text-sm font-semibold hover:bg-sky-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              New Question
            </button>
          </div>
        </div>
      </header>

      {/* Earned Points Toast */}
      <AnimatePresence>
        {pointsNotice && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.18 }}
            className="fixed bottom-5 right-5 z-30 rounded-xl border border-amber-400/50 bg-slate-900 px-4 py-2.5 shadow-lg flex items-center gap-2 text-xs font-semibold text-amber-300"
          >
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>{pointsNotice}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex-1">
        {stage === "capture" && (
          <CaptureStage
            gradeLevel={activeGrade}
            onRetakeOnboarding={() => setShowOnboarding(true)}
            onStartStudy={handleStartStudy}
            onDirectQuiz={handleDirectQuiz}
            isAnalyzing={isAnalyzing}
            isGeneratingQuiz={isGeneratingQuiz}
            error={error}
            sessionCount={sessions.length}
            quizzesCompleted={quizzesCompleted}
            points={points}
          />
        )}

        {stage === "learn" && lesson && (
          <LearnWorkspace
            gradeLevel={activeGrade}
            document={activeDoc}
            lesson={lesson}
            chatHistory={chatHistory}
            quizOutcome={quizOutcome}
            studyPoints={points.balance}
            onSendFollowUp={handleSendFollowUp}
            isSendingChat={isSendingChat}
            onStartQuiz={(count, difficulty) =>
              handleStartQuiz(count, difficulty)
            }
            isGeneratingQuiz={isGeneratingQuiz}
            onSkipQuiz={handleSkipQuiz}
            onNewQuestion={handleNewQuestion}
            onOpenGames={() => setStage("games")}
            hasExistingQuiz={Boolean(quizData)}
            onViewExistingQuiz={() => setStage("quiz")}
            error={error}
          />
        )}

        {stage === "quiz" && quizData && (
          <QuizStage
            key={quizData.quizTitle + quizData.questions.length}
            quiz={quizData}
            hasLesson={Boolean(lesson)}
            onBackToLesson={() => setStage("learn")}
            onFinishQuiz={handleFinishQuiz}
            onAskAboutMissed={handleAskAboutMissed}
            onRegenerateQuiz={() =>
              handleStartQuiz(lastQuizParams.count, lastQuizParams.difficulty)
            }
            isGeneratingQuiz={isGeneratingQuiz}
            onNewStudy={handleNewQuestion}
            onOpenGames={() => setStage("games")}
          />
        )}

        {stage === "games" && (
          <GamesView
            points={points}
            onSpendPoints={handleSpendPoints}
            onUpdateHighScore={handleUpdateHighScore}
            onGoStudy={handleNewQuestion}
          />
        )}

        {stage === "history" && (
          <HistoryView
            sessions={sessions}
            onReopenSession={handleReopenSession}
            onDeleteSession={handleDeleteSession}
            onStartNew={handleNewQuestion}
          />
        )}
      </div>
    </div>
  );
}
