export type AppStage = "capture" | "learn" | "quiz" | "games" | "history";

export type GradeLevel = "elementary" | "middle" | "high";

export interface StudyDocument {
  id: string;
  fileName: string;
  mimeType: string;
  base64Data: string;
  previewUrl: string;
  textContent?: string;
  sourceMode: "upload" | "camera" | "pdf-builder" | "text" | "sample";
  pageCount?: number;
  createdAt: number;
}

export interface LessonStep {
  stepNumber: number;
  title: string;
  explanation: string;
  takeaway: string;
}

export interface LessonAnalysis {
  title: string;
  subject: string;
  summary: string;
  keyConcept: string;
  keyFormulaOrRule: string;
  steps: LessonStep[];
  finalAnswerOrConclusion: string;
  suggestedFollowUps: string[];
}

export interface ChatMessage {
  id: string;
  role: "user" | "model";
  text: string;
  timestamp: number;
}

export interface QuizQuestion {
  id: string;
  conceptTag: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface QuizData {
  quizTitle: string;
  questions: QuizQuestion[];
}

export interface QuizOutcome {
  status: "not-decided" | "skipped" | "completed";
  score?: number;
  total?: number;
  completedAt?: number;
}

export interface SavedSession {
  id: string;
  title: string;
  subject: string;
  summary: string;
  fileName: string;
  createdAt: number;
  quizOutcome: QuizOutcome;
  lesson: LessonAnalysis;
  chatHistory: ChatMessage[];
}

export interface PdfBuilderPage {
  id: string;
  kind: "image" | "text";
  label: string;
  imageDataUrl?: string;
  textHeading?: string;
  textBody?: string;
}

export interface GameHighScores {
  memoryBestMoves?: number;
  astroBestScore?: number;
  mergeBestScore?: number;
}

export interface PointsState {
  balance: number;
  lifetimeEarned: number;
  gamesPlayed: number;
  highScores: GameHighScores;
  studyDays: string[];
  bestStreak: number;
  lastStreakBonusDate?: string;
  lastStreakBonusAmount?: number;
}
