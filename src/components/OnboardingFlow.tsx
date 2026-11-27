import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Camera,
  CheckCircle2,
  Gamepad2,
  GraduationCap,
  Sparkles,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { GradeLevel } from "../types";

interface OnboardingFlowProps {
  onComplete: (level: GradeLevel) => void;
}

interface CompanySlide {
  step: string;
  title: string;
  subtitle: string;
  highlights: string[];
  icon: "book" | "camera" | "arcade";
}

const COMPANY_SLIDES: CompanySlide[] = [
  {
    step: "01",
    title: "Meet Folio — built for every learner, sharpened for High School.",
    subtitle:
      "Whether you are tackling high school geometry and biology, middle school pre-algebra, or elementary fractions, Folio turns confusing textbook pages into clear step-by-step lessons.",
    highlights: [
      "Designed primarily for High School depth and exam mastery",
      "Dedicated Middle School samples and guided reasoning",
      "Simple, friendly Basic mode for Elementary learners",
    ],
    icon: "book",
  },
  {
    step: "02",
    title: "Snap a photo, build a PDF, and learn at your own pace.",
    subtitle:
      "Take a photo of your worksheet, upload a PDF, combine multiple snapshots into a PDF, or paste textbook text—then ask follow-up questions until everything clicks.",
    highlights: [
      "Step-by-step walkthroughs with clear math and science diagrams",
      "Ask any follow-up question right beside your worksheet",
      "Choose afterward if you want a 5-question quiz or want to skip",
    ],
    icon: "camera",
  },
  {
    step: "03",
    title: "Build your weekly streak and unlock games in the Study Arcade.",
    subtitle:
      "Studying pays off literally inside the app: stay consistent across the week, read daily motivational words, and spend earned study points on arcade rounds.",
    highlights: [
      "Earn points for every lesson, follow-up question, and quiz",
      "Consecutive-day Weekly Study Streak bonuses (+10 to +25 pts)",
      "Unlock Memory Flip, Astro Dodge, and Tile Merge 2048",
    ],
    icon: "arcade",
  },
];

interface PlacementQuestion {
  id: string;
  bandLabel: string;
  prompt: string;
  options: string[];
  correctIndex: number;
}

const PLACEMENT_QUESTIONS: PlacementQuestion[] = [
  {
    id: "pq-1",
    bandLabel: "Arithmetic Warm-Up",
    prompt:
      "Sarah has 12 apples and shares them equally among 3 friends. How many apples does each friend get?",
    options: ["3 apples", "4 apples", "6 apples", "9 apples"],
    correctIndex: 1,
  },
  {
    id: "pq-2",
    bandLabel: "Fractions",
    prompt: "What is 1/2 + 1/4?",
    options: ["2/6", "1/3", "3/4", "4/4"],
    correctIndex: 2,
  },
  {
    id: "pq-3",
    bandLabel: "Pre-Algebra",
    prompt: "Solve for x: 2x + 5 = 17",
    options: ["x = 4", "x = 6", "x = 11", "x = 22"],
    correctIndex: 1,
  },
  {
    id: "pq-4",
    bandLabel: "Life Science",
    prompt:
      "Which organelle in an animal cell is known as the powerhouse because it generates ATP energy?",
    options: ["Cell membrane", "Cytoplasm", "Mitochondria", "Nucleolus"],
    correctIndex: 2,
  },
  {
    id: "pq-5",
    bandLabel: "Geometry & Functions",
    prompt:
      "A right triangle has legs of 6 cm and 8 cm. If c is the hypotenuse and f(x) = x² + 1, what is f(c)?",
    options: ["15", "29", "100", "101"],
    correctIndex: 3,
  },
];

function classifyLevel(answers: Record<string, number>): {
  level: GradeLevel;
  score: number;
} {
  let score = 0;
  for (const q of PLACEMENT_QUESTIONS) {
    if (answers[q.id] === q.correctIndex) score++;
  }
  const gotHighQuestion =
    answers["pq-5"] === PLACEMENT_QUESTIONS[4].correctIndex;
  const gotMiddleQuestions =
    answers["pq-3"] === PLACEMENT_QUESTIONS[2].correctIndex ||
    answers["pq-4"] === PLACEMENT_QUESTIONS[3].correctIndex;

  if (score >= 4 || (score >= 3 && gotHighQuestion)) {
    return { level: "high", score };
  }
  if (score >= 2 && gotMiddleQuestions) {
    return { level: "middle", score };
  }
  return { level: "elementary", score };
}

const LEVEL_INFO: Record<
  GradeLevel,
  { title: string; badge: string; summary: string }
> = {
  elementary: {
    title: "Elementary School (Basic Mode)",
    badge: "Grades K–5 · Basic",
    summary:
      "We'll keep Folio extra simple and friendly—with easy upload/photo tools, elementary math & science sample pages, and clear everyday explanations.",
  },
  middle: {
    title: "Middle School",
    badge: "Grades 6–8 · Balanced",
    summary:
      "You get the full Folio study workspace with Middle School Pre-Algebra and Life Science sample pages, step-by-step tutoring, quizzes, and the Arcade.",
  },
  high: {
    title: "High School",
    badge: "Grades 9–12 · Full Depth",
    summary:
      "You're set up in Folio's flagship High School workspace—featuring Geometry & Biology sample pages, multi-page PDF creation, 5-question challenging quizzes, and the Arcade.",
  },
};

export function OnboardingFlow({ onComplete }: OnboardingFlowProps) {
  const [phase, setPhase] = useState<"slides" | "quiz" | "result">("slides");
  const [slideIndex, setSlideIndex] = useState(0);
  const [quizIndex, setQuizIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [selectedLevel, setSelectedLevel] = useState<GradeLevel>("high");
  const [quizScore, setQuizScore] = useState(0);

  const currentSlide = COMPANY_SLIDES[slideIndex];
  const currentQuestion = PLACEMENT_QUESTIONS[quizIndex];

  const handleAnswerPlacement = (optIdx: number) => {
    const nextAnswers = { ...answers, [currentQuestion.id]: optIdx };
    setAnswers(nextAnswers);

    if (quizIndex < PLACEMENT_QUESTIONS.length - 1) {
      setQuizIndex((i) => i + 1);
    } else {
      const result = classifyLevel(nextAnswers);
      setSelectedLevel(result.level);
      setQuizScore(result.score);
      setPhase("result");
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Minimal Onboarding Header */}
      <header className="border-b border-slate-800 bg-slate-900/80">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <span className="font-display text-xl font-bold tracking-tight text-white">
            Folio
          </span>
          <span className="text-xs text-slate-400">
            {phase === "slides"
              ? `Welcome · Slide ${slideIndex + 1} of ${COMPANY_SLIDES.length}`
              : phase === "quiz"
              ? `Level Finder · Question ${quizIndex + 1} of ${PLACEMENT_QUESTIONS.length}`
              : "Your Recommended Workspace"}
          </span>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 py-10">
        <div className="w-full max-w-3xl">
          {phase === "slides" && (
            <AnimatePresence mode="wait">
              <motion.section
                key={currentSlide.step}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-10 space-y-8"
              >
                <div className="flex items-center justify-between gap-4">
                  <div className="w-12 h-12 rounded-xl bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-sky-400">
                    {currentSlide.icon === "book" ? (
                      <BookOpen className="w-6 h-6" />
                    ) : currentSlide.icon === "camera" ? (
                      <Camera className="w-6 h-6" />
                    ) : (
                      <Gamepad2 className="w-6 h-6" />
                    )}
                  </div>
                  <span className="font-mono text-xs text-slate-400 tabular-nums">
                    Slide {currentSlide.step} / 0{COMPANY_SLIDES.length}
                  </span>
                </div>

                <div className="space-y-3">
                  <h1 className="font-display text-2xl sm:text-4xl font-semibold text-white leading-tight">
                    {currentSlide.title}
                  </h1>
                  <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                    {currentSlide.subtitle}
                  </p>
                </div>

                <ul className="space-y-3 rounded-xl border border-slate-800 bg-slate-950/60 p-5">
                  {currentSlide.highlights.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 text-sm text-slate-200"
                    >
                      <CheckCircle2 className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>

                <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                  <div className="flex items-center gap-2">
                    {COMPANY_SLIDES.map((s, idx) => (
                      <button
                        key={s.step}
                        type="button"
                        aria-label={`Go to slide ${idx + 1}`}
                        onClick={() => setSlideIndex(idx)}
                        className={`h-2 rounded-full transition-all cursor-pointer ${
                          idx === slideIndex
                            ? "w-7 bg-sky-400"
                            : "w-2 bg-slate-700 hover:bg-slate-600"
                        }`}
                      />
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    {slideIndex > 0 ? (
                      <button
                        type="button"
                        onClick={() => setSlideIndex((i) => i - 1)}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[42px] rounded-xl border border-slate-700 bg-slate-800 text-sm font-medium text-slate-200 hover:bg-slate-700 cursor-pointer"
                      >
                        <ArrowLeft className="w-4 h-4" />
                        Back
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setPhase("quiz")}
                        className="px-4 py-2.5 min-h-[42px] rounded-xl text-sm font-medium text-slate-400 hover:text-white cursor-pointer"
                      >
                        Skip to Quiz
                      </button>
                    )}

                    {slideIndex < COMPANY_SLIDES.length - 1 ? (
                      <button
                        type="button"
                        onClick={() => setSlideIndex((i) => i + 1)}
                        className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[42px] rounded-xl bg-sky-500 text-slate-950 text-sm font-semibold hover:bg-sky-400 cursor-pointer"
                      >
                        Next Slide
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setPhase("quiz")}
                        className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[42px] rounded-xl bg-sky-500 text-slate-950 text-sm font-semibold hover:bg-sky-400 cursor-pointer"
                      >
                        Take Quick Level Quiz
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </motion.section>
            </AnimatePresence>
          )}

          {phase === "quiz" && (
            <motion.section
              key={currentQuestion.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-10 space-y-6"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                  <span>Quick Placement Check · {currentQuestion.bandLabel}</span>
                  <span className="font-mono tabular-nums">
                    {quizIndex + 1} / {PLACEMENT_QUESTIONS.length}
                  </span>
                </div>
                <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-sky-400 transition-all duration-200"
                    style={{
                      width: `${((quizIndex + 1) / PLACEMENT_QUESTIONS.length) * 100}%`,
                    }}
                  />
                </div>
              </div>

              <h2 className="font-display text-xl sm:text-2xl font-semibold text-white leading-snug">
                {currentQuestion.prompt}
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {currentQuestion.options.map((option, idx) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => handleAnswerPlacement(idx)}
                    className="text-left p-4 min-h-[54px] rounded-xl border border-slate-700 bg-slate-950/70 hover:border-sky-400 hover:bg-slate-800 text-sm sm:text-base font-medium text-white transition-colors cursor-pointer"
                  >
                    {option}
                  </button>
                ))}
              </div>

              <div className="flex items-center justify-between pt-2 text-xs text-slate-400">
                <button
                  type="button"
                  onClick={() => {
                    if (quizIndex > 0) setQuizIndex((i) => i - 1);
                    else setPhase("slides");
                  }}
                  className="hover:text-white cursor-pointer"
                >
                  ← Back
                </button>
                <span>5 quick questions to tailor your workspace</span>
              </div>
            </motion.section>
          )}

          {phase === "result" && (
            <motion.section
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.18 }}
              className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-10 space-y-6"
            >
              <div className="flex items-center gap-3 text-amber-300 text-xs font-semibold">
                <Sparkles className="w-4 h-4" />
                <span className="tabular-nums">
                  Placement Complete · {quizScore} / {PLACEMENT_QUESTIONS.length} answered correctly
                </span>
              </div>

              <div className="space-y-2">
                <p className="text-xs text-sky-400 font-medium">
                  {LEVEL_INFO[selectedLevel].badge}
                </p>
                <h1 className="font-display text-2xl sm:text-3xl font-semibold text-white">
                  Your Folio level: {LEVEL_INFO[selectedLevel].title}
                </h1>
                <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                  {LEVEL_INFO[selectedLevel].summary}
                </p>
              </div>

              {/* Manual Switcher if they want to adjust */}
              <div className="space-y-2 pt-2">
                <p className="text-xs text-slate-400">
                  Or switch level manually before entering:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {(["elementary", "middle", "high"] as GradeLevel[]).map(
                    (lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setSelectedLevel(lvl)}
                        className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                          selectedLevel === lvl
                            ? "border-sky-400 bg-sky-500/15 text-white"
                            : "border-slate-800 bg-slate-950/60 text-slate-400 hover:text-white hover:border-slate-700"
                        }`}
                      >
                        <div className="flex items-center gap-2 text-xs font-semibold">
                          <GraduationCap className="w-4 h-4 shrink-0" />
                          <span>
                            {lvl === "elementary"
                              ? "Elementary"
                              : lvl === "middle"
                              ? "Middle School"
                              : "High School"}
                          </span>
                        </div>
                      </button>
                    )
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setAnswers({});
                    setQuizIndex(0);
                    setPhase("quiz");
                  }}
                  className="px-4 py-2.5 min-h-[42px] rounded-xl border border-slate-700 bg-slate-800 text-xs font-medium text-slate-200 hover:bg-slate-700 cursor-pointer"
                >
                  Retake Placement Quiz
                </button>
                <button
                  type="button"
                  onClick={() => onComplete(selectedLevel)}
                  className="inline-flex items-center gap-2 px-6 py-3 min-h-[44px] rounded-xl bg-sky-500 text-slate-950 text-sm font-semibold hover:bg-sky-400 cursor-pointer"
                >
                  Enter Folio
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </motion.section>
          )}
        </div>
      </main>
    </div>
  );
}
