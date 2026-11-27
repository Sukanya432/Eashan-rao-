import { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  BookText,
  Camera,
  Download,
  FilePlus2,
  FileText,
  FileUp,
  Image as ImageIcon,
  ListChecks,
  Loader2,
  Plus,
  Trash2,
  Type as TypeIcon,
} from "lucide-react";
import { GradeLevel, PdfBuilderPage, PointsState, StudyDocument } from "../types";
import { buildPdfFromPages, fileToBase64, imageUrlToBase64 } from "../utils/pdfBuilder";
import { CameraCapture } from "./CameraCapture";
import { WeeklyMotivation } from "./WeeklyMotivation";
import { WeeklyStreakWidget } from "./WeeklyStreakWidget";

type CaptureMode = "upload" | "camera" | "pdf-builder" | "text";

interface CaptureStageProps {
  gradeLevel: GradeLevel;
  onRetakeOnboarding: () => void;
  onStartStudy: (doc: StudyDocument, question: string) => Promise<void>;
  onDirectQuiz: (doc: StudyDocument) => Promise<void>;
  isAnalyzing: boolean;
  isGeneratingQuiz: boolean;
  error: string | null;
  sessionCount: number;
  quizzesCompleted: number;
  points: PointsState;
}

interface SampleWorksheetItem {
  id: string;
  title: string;
  subject: string;
  meta: string;
  imageUrl: string;
  defaultQuestion: string;
}

const SAMPLES_BY_LEVEL: Record<GradeLevel, SampleWorksheetItem[]> = {
  elementary: [
    {
      id: "sample-elementary-math",
      title: "Fun With Math: Fractions & Multiplication",
      subject: "Elementary Math",
      meta: "Fractions, multiplication & apple word problem",
      imageUrl: "/src/assets/images/sample_elementary_math_1795773260579.jpg",
      defaultQuestion:
        "Show me how to add 1/2 + 1/4 and solve the apple sharing problem in easy steps!",
    },
    {
      id: "sample-elementary-science",
      title: "Learning Science: The Water Cycle",
      subject: "Elementary Science",
      meta: "Evaporation, clouds & review question",
      imageUrl: "/src/assets/images/sample_elementary_science_1795773262073.jpg",
      defaultQuestion:
        "Explain how clouds form in the picture and help me answer the review question.",
    },
  ],
  middle: [
    {
      id: "sample-middle-algebra",
      title: "Pre-Algebra: Solving Equations & Ratios",
      subject: "Middle School Math",
      meta: "Linear equations & marble ratio word problem",
      imageUrl: "/src/assets/images/sample_middle_algebra_1795773262025.jpg",
      defaultQuestion:
        "Walk me through solving 2x + 5 = 17 and the blue marbles ratio problem step-by-step.",
    },
    {
      id: "sample-middle-science",
      title: "Life Science: Animal Cell Structure",
      subject: "Middle School Science",
      meta: "Cell organelles diagram & review questions",
      imageUrl: "/src/assets/images/sample_middle_science_1795773262203.jpg",
      defaultQuestion:
        "Explain Figure 3.4 and help me answer both review questions at the bottom.",
    },
  ],
  high: [
    {
      id: "sample-geometry",
      title: "Geometry Worksheet: Pythagorean Theorem",
      subject: "Geometry",
      meta: "2 right-triangle practice problems",
      imageUrl: "/src/assets/images/sample_geometry_worksheet_1795770783457.jpg",
      defaultQuestion: "Walk me through Problem #1 and Problem #2 step-by-step.",
    },
    {
      id: "sample-biology",
      title: "Biology Textbook: Photosynthesis in Chloroplasts",
      subject: "Biology",
      meta: "Chloroplast diagram & Section 6.1 review",
      imageUrl: "/src/assets/images/sample_biology_textbook_1795770783661.jpg",
      defaultQuestion:
        "Explain Figure 6.2 and help me answer the Section 6.1 review question.",
    },
  ],
};

const QUICK_PROMPTS_STANDARD = [
  "Explain this step-by-step",
  "Check my work and spot any mistakes",
  "Make it super simple to understand",
];

const QUICK_PROMPTS_ELEMENTARY = [
  "Help me solve this step by step",
  "Explain with easy words",
  "Check my answer",
];

const GRADE_LABEL: Record<GradeLevel, string> = {
  elementary: "Elementary · Basic Mode",
  middle: "Middle School",
  high: "High School",
};

export function CaptureStage({
  gradeLevel,
  onRetakeOnboarding,
  onStartStudy,
  onDirectQuiz,
  isAnalyzing,
  isGeneratingQuiz,
  error,
  sessionCount,
  quizzesCompleted,
  points,
}: CaptureStageProps) {
  const isElementary = gradeLevel === "elementary";
  const [mode, setMode] = useState<CaptureMode>("upload");
  const [question, setQuestion] = useState("");
  const [textbookText, setTextbookText] = useState("");
  const [textTitle, setTextTitle] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const [pendingDoc, setPendingDoc] = useState<StudyDocument | null>(null);

  const [pdfTitle, setPdfTitle] = useState("My Study Worksheet");
  const [pdfPages, setPdfPages] = useState<PdfBuilderPage[]>([]);
  const [showNoteComposer, setShowNoteComposer] = useState(false);
  const [showBuilderCamera, setShowBuilderCamera] = useState(false);
  const [noteHeading, setNoteHeading] = useState("");
  const [noteBody, setNoteBody] = useState("");
  const [isBuildingPdf, setIsBuildingPdf] = useState(false);

  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const builderImageInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isElementary && mode === "pdf-builder") {
      setMode("upload");
    }
  }, [isElementary, mode]);

  const handleUploadedFile = async (file: File) => {
    setLocalError(null);
    const allowed =
      file.type === "application/pdf" || file.type.startsWith("image/");
    if (!allowed) {
      setLocalError("Please choose a PDF file or an image (PNG, JPG, WebP).");
      return;
    }
    if (file.size > 24 * 1024 * 1024) {
      setLocalError("File is larger than 24 MB. Please use a smaller file.");
      return;
    }

    try {
      const { base64Data, dataUrl } = await fileToBase64(file);
      setPendingDoc({
        id: crypto.randomUUID(),
        fileName: file.name,
        mimeType: file.type || "application/octet-stream",
        base64Data,
        previewUrl: dataUrl,
        sourceMode: "upload",
        createdAt: Date.now(),
      });
    } catch (err) {
      setLocalError(
        err instanceof Error ? err.message : "Could not read selected file."
      );
    }
  };

  const handleCameraPhoto = (
    dataUrl: string,
    base64Data: string,
    mimeType: string
  ) => {
    setLocalError(null);
    setPendingDoc({
      id: crypto.randomUUID(),
      fileName: `snapshot-${new Date().toISOString().slice(11, 19).replace(/:/g, "")}.jpg`,
      mimeType,
      base64Data,
      previewUrl: dataUrl,
      sourceMode: "camera",
      createdAt: Date.now(),
    });
  };

  const handleAddImagesToBuilder = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setLocalError(null);
    const added: PdfBuilderPage[] = [];
    for (const file of Array.from(files)) {
      if (!file.type.startsWith("image/")) continue;
      const { dataUrl } = await fileToBase64(file);
      added.push({
        id: crypto.randomUUID(),
        kind: "image",
        label: file.name,
        imageDataUrl: dataUrl,
      });
    }
    if (added.length === 0) {
      setLocalError("Only image files (PNG, JPG, WebP) can be added as PDF pages.");
      return;
    }
    setPdfPages((prev) => [...prev, ...added]);
  };

  const handleAddNotePage = () => {
    if (!noteHeading.trim() && !noteBody.trim()) {
      setLocalError("Enter a problem title or question text for your note page.");
      return;
    }
    setLocalError(null);
    setPdfPages((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        kind: "text",
        label: noteHeading.trim() || "Typed Question",
        textHeading: noteHeading.trim() || "Worksheet Question",
        textBody: noteBody.trim(),
      },
    ]);
    setNoteHeading("");
    setNoteBody("");
    setShowNoteComposer(false);
  };

  const moveBuilderPage = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= pdfPages.length) return;
    setPdfPages((prev) => {
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return next;
    });
  };

  const removeBuilderPage = (id: string) => {
    setPdfPages((prev) => prev.filter((p) => p.id !== id));
  };

  const handleDownloadBuiltPdf = async () => {
    setLocalError(null);
    setIsBuildingPdf(true);
    try {
      const result = await buildPdfFromPages(pdfPages, pdfTitle);
      const url = URL.createObjectURL(result.blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = result.fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setLocalError(
        err instanceof Error ? err.message : "Failed to compile PDF."
      );
    } finally {
      setIsBuildingPdf(false);
    }
  };

  const prepareActiveDocument = async (): Promise<StudyDocument | null> => {
    setLocalError(null);

    if (mode === "text") {
      if (!textbookText.trim()) {
        setLocalError(
          isElementary
            ? "Type your homework question first!"
            : "Paste or type textbook text before continuing."
        );
        return null;
      }
      return {
        id: crypto.randomUUID(),
        fileName: textTitle.trim() || (isElementary ? "Homework Question" : "Textbook Excerpt"),
        mimeType: "text/plain",
        base64Data: "",
        previewUrl: "",
        textContent: textbookText.trim(),
        sourceMode: "text",
        createdAt: Date.now(),
      };
    }

    if (mode === "pdf-builder") {
      if (pdfPages.length === 0) {
        setLocalError("Add at least one photo or typed note page to create your PDF.");
        return null;
      }
      setIsBuildingPdf(true);
      try {
        const result = await buildPdfFromPages(pdfPages, pdfTitle);
        return {
          id: crypto.randomUUID(),
          fileName: result.fileName,
          mimeType: "application/pdf",
          base64Data: result.base64Data,
          previewUrl: result.dataUrl,
          sourceMode: "pdf-builder",
          pageCount: pdfPages.length,
          createdAt: Date.now(),
        };
      } catch (err) {
        setLocalError(
          err instanceof Error ? err.message : "Failed to build PDF."
        );
        return null;
      } finally {
        setIsBuildingPdf(false);
      }
    }

    if (!pendingDoc) {
      setLocalError(
        mode === "camera"
          ? "Take a photo first before continuing."
          : "Upload a PDF or photo first before continuing."
      );
      return null;
    }

    return pendingDoc;
  };

  const handleSubmitLearn = async (e: React.FormEvent) => {
    e.preventDefault();
    const doc = await prepareActiveDocument();
    if (!doc) return;
    await onStartStudy(doc, question);
  };

  const handleDirectQuizClick = async () => {
    const doc = await prepareActiveDocument();
    if (!doc) return;
    await onDirectQuiz(doc);
  };

  const handleTrySample = async (sample: SampleWorksheetItem) => {
    setLocalError(null);
    try {
      const { base64Data, dataUrl, mimeType } = await imageUrlToBase64(
        sample.imageUrl
      );
      const doc: StudyDocument = {
        id: crypto.randomUUID(),
        fileName: `${sample.id}.jpg`,
        mimeType,
        base64Data,
        previewUrl: dataUrl,
        sourceMode: "sample",
        createdAt: Date.now(),
      };
      await onStartStudy(doc, sample.defaultQuestion);
    } catch (err) {
      setLocalError(
        err instanceof Error ? err.message : "Could not load sample page."
      );
    }
  };

  const displayError = localError || error;
  const busy = isAnalyzing || isGeneratingQuiz || isBuildingPdf;
  const sampleWorksheets = SAMPLES_BY_LEVEL[gradeLevel];
  const quickPrompts = isElementary
    ? QUICK_PROMPTS_ELEMENTARY
    : QUICK_PROMPTS_STANDARD;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-10">
      {/* Focused Hero */}
      <section className="max-w-3xl space-y-3">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 tabular-nums">
          <span className="text-sky-400 font-semibold">
            {GRADE_LABEL[gradeLevel]}
          </span>
          <span aria-hidden="true">·</span>
          <span className="text-amber-300 font-semibold">{points.balance} pts</span>
          {(sessionCount > 0 || quizzesCompleted > 0) && (
            <>
              <span aria-hidden="true">·</span>
              <span>
                {sessionCount} {sessionCount === 1 ? "lesson" : "lessons"} explored
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {quizzesCompleted} {quizzesCompleted === 1 ? "quiz" : "quizzes"} completed
              </span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={onRetakeOnboarding}
            className="text-slate-300 hover:text-white underline underline-offset-4 cursor-pointer"
          >
            Change Level
          </button>
        </div>

        <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.65rem] font-semibold tracking-tight text-white leading-[1.15]">
          {isElementary
            ? "Need help with homework? Snap a photo and learn step by step!"
            : "Crack any textbook page or worksheet without the stress."}
        </h1>
        <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl">
          {isElementary
            ? "Take a picture or upload your worksheet, ask your question, and pick if you want a fun quiz afterward."
            : "Snap a photo, upload or build a PDF, or paste textbook text—learn step by step with a friendly tutor, then decide if you want to play a 5-question challenge quiz."}
        </p>
      </section>

      {/* Weekly Study Streak & Daily Motivation */}
      <div className="space-y-5">
        <WeeklyStreakWidget points={points} />
        <WeeklyMotivation />
      </div>

      {/* Main Capture Card */}
      <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-8 space-y-6">
        {/* Segmented Mode Control */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-slate-800">
          <div
            role="tablist"
            aria-label="Input method"
            className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-950 border border-slate-800 rounded-xl"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === "upload"}
              onClick={() => {
                setMode("upload");
                setLocalError(null);
              }}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === "upload"
                  ? "bg-sky-500 text-slate-950 font-semibold"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <FileUp className="w-4 h-4" />
              {isElementary ? "Upload Photo or PDF" : "Upload PDF or Photo"}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "camera"}
              onClick={() => {
                setMode("camera");
                setLocalError(null);
              }}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === "camera"
                  ? "bg-sky-500 text-slate-950 font-semibold"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <Camera className="w-4 h-4" />
              Take a Photo
            </button>
            {!isElementary && (
              <button
                type="button"
                role="tab"
                aria-selected={mode === "pdf-builder"}
                onClick={() => {
                  setMode("pdf-builder");
                  setLocalError(null);
                }}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === "pdf-builder"
                    ? "bg-sky-500 text-slate-950 font-semibold"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <FilePlus2 className="w-4 h-4" />
                Make a PDF
              </button>
            )}
            <button
              type="button"
              role="tab"
              aria-selected={mode === "text"}
              onClick={() => {
                setMode("text");
                setLocalError(null);
              }}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === "text"
                  ? "bg-sky-500 text-slate-950 font-semibold"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <BookText className="w-4 h-4" />
              {isElementary ? "Type Question" : "Paste Textbook Text"}
            </button>
          </div>

          <p className="text-xs text-slate-400">
            PDF, PNG, JPG, WebP, or Text
          </p>
        </div>

        <form onSubmit={handleSubmitLearn} className="space-y-6">
          {/* Mode 1: Upload PDF or Photo */}
          {mode === "upload" && (
            <div className="space-y-4">
              <input
                ref={uploadInputRef}
                type="file"
                accept="application/pdf,image/png,image/jpeg,image/webp"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleUploadedFile(file);
                  e.target.value = "";
                }}
                className="hidden"
              />

              {!pendingDoc || pendingDoc.sourceMode !== "upload" ? (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    const file = e.dataTransfer.files?.[0];
                    if (file) void handleUploadedFile(file);
                  }}
                  onClick={() => uploadInputRef.current?.click()}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      uploadInputRef.current?.click();
                    }
                  }}
                  className={`border-2 border-dashed rounded-xl p-8 sm:p-10 text-center transition-colors cursor-pointer ${
                    isDragging
                      ? "border-sky-400 bg-sky-500/10"
                      : "border-slate-700 bg-slate-950/60 hover:border-slate-500 hover:bg-slate-950"
                  }`}
                >
                  <div className="mx-auto w-12 h-12 rounded-xl bg-slate-900 border border-slate-700 flex items-center justify-center text-sky-400 mb-3">
                    <FileUp className="w-5 h-5" />
                  </div>
                  <p className="text-sm font-medium text-white">
                    {isElementary
                      ? "Click here to pick a photo or PDF of your worksheet"
                      : "Drop your textbook PDF or worksheet photo here"}
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    Or click to browse from your device (up to 24 MB)
                  </p>
                </div>
              ) : (
                <div className="border border-slate-700 rounded-xl p-4 bg-slate-950/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-0">
                    {pendingDoc.mimeType === "application/pdf" ? (
                      <div className="w-16 h-16 rounded-lg bg-slate-900 border border-slate-700 flex items-center justify-center text-sky-400 shrink-0">
                        <FileText className="w-7 h-7" />
                      </div>
                    ) : (
                      <img
                        src={pendingDoc.previewUrl}
                        alt={pendingDoc.fileName}
                        className="w-16 h-16 rounded-lg object-cover border border-slate-700 shrink-0 bg-slate-900"
                      />
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-white truncate">
                        {pendingDoc.fileName}
                      </p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {pendingDoc.mimeType === "application/pdf"
                          ? "PDF document ready"
                          : "Image ready"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => uploadInputRef.current?.click()}
                      className="px-3 py-2 min-h-[40px] rounded-lg border border-slate-700 bg-slate-800 text-xs font-medium text-slate-100 hover:bg-slate-700 whitespace-nowrap cursor-pointer"
                    >
                      Replace File
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingDoc(null)}
                      aria-label="Remove file"
                      className="p-2 min-h-[40px] min-w-[40px] rounded-lg border border-slate-700 bg-slate-800 text-slate-400 hover:text-red-400 hover:bg-red-950/50 flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Mode 2: Take a Photo */}
          {mode === "camera" && (
            <CameraCapture
              onCapture={handleCameraPhoto}
              captureButtonLabel="Capture Page"
            />
          )}

          {/* Mode 3: Make a PDF (Middle & High School) */}
          {mode === "pdf-builder" && !isElementary && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                <div>
                  <label
                    htmlFor="pdf-title"
                    className="block text-xs font-medium text-slate-300 mb-1.5"
                  >
                    PDF Document Name
                  </label>
                  <input
                    id="pdf-title"
                    type="text"
                    value={pdfTitle}
                    onChange={(e) => setPdfTitle(e.target.value)}
                    placeholder="e.g., Chapter 4 Calculus Homework"
                    className="w-full px-3.5 py-2.5 min-h-[42px] rounded-lg border border-slate-700 bg-slate-950 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500/25 focus:border-sky-400"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <input
                    ref={builderImageInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    multiple
                    onChange={(e) => {
                      void handleAddImagesToBuilder(e.target.files);
                      e.target.value = "";
                    }}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => builderImageInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[42px] rounded-lg border border-slate-700 bg-slate-800 text-sm font-medium text-slate-100 hover:bg-slate-700 whitespace-nowrap cursor-pointer"
                  >
                    <ImageIcon className="w-4 h-4" />
                    Add Photos
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowBuilderCamera((v) => !v);
                      setShowNoteComposer(false);
                    }}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[42px] rounded-lg border text-sm font-medium whitespace-nowrap cursor-pointer ${
                      showBuilderCamera
                        ? "border-sky-400 bg-sky-500/15 text-sky-300"
                        : "border-slate-700 bg-slate-800 text-slate-100 hover:bg-slate-700"
                    }`}
                  >
                    <Camera className="w-4 h-4" />
                    Snap Page
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowNoteComposer((v) => !v);
                      setShowBuilderCamera(false);
                    }}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[42px] rounded-lg border text-sm font-medium whitespace-nowrap cursor-pointer ${
                      showNoteComposer
                        ? "border-sky-400 bg-sky-500/15 text-sky-300"
                        : "border-slate-700 bg-slate-800 text-slate-100 hover:bg-slate-700"
                    }`}
                  >
                    <TypeIcon className="w-4 h-4" />
                    Add Typed Note
                  </button>
                </div>
              </div>

              {showBuilderCamera && (
                <div className="p-4 rounded-xl border border-slate-800 bg-slate-950/70">
                  <CameraCapture
                    captureButtonLabel="Add Snapshot to PDF"
                    onCapture={(dataUrl) => {
                      setPdfPages((prev) => [
                        ...prev,
                        {
                          id: crypto.randomUUID(),
                          kind: "image",
                          label: `Camera Page ${prev.length + 1}`,
                          imageDataUrl: dataUrl,
                        },
                      ]);
                      setShowBuilderCamera(false);
                    }}
                  />
                </div>
              )}

              {showNoteComposer && (
                <div className="p-4 rounded-xl border border-slate-800 bg-slate-950/70 space-y-3">
                  <input
                    type="text"
                    value={noteHeading}
                    onChange={(e) => setNoteHeading(e.target.value)}
                    placeholder="Page heading (e.g., Problem 5 from Homework)"
                    className="w-full px-3.5 py-2 min-h-[40px] rounded-lg border border-slate-700 bg-slate-900 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500/25 focus:border-sky-400"
                  />
                  <textarea
                    rows={4}
                    value={noteBody}
                    onChange={(e) => setNoteBody(e.target.value)}
                    placeholder="Type or paste the textbook question, equations, or your attempted work..."
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-700 bg-slate-900 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500/25 focus:border-sky-400"
                  />
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowNoteComposer(false)}
                      className="px-3.5 py-2 min-h-[40px] rounded-lg border border-slate-700 bg-slate-800 text-xs font-medium text-slate-200 hover:bg-slate-700 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleAddNotePage}
                      className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-lg bg-sky-500 text-slate-950 text-xs font-semibold hover:bg-sky-400 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Insert Note Page
                    </button>
                  </div>
                </div>
              )}

              {pdfPages.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-700 bg-slate-950/50 p-6 text-center text-sm text-slate-400">
                  No pages added yet. Add photos of worksheet pages, snap live
                  photos, or insert typed questions to assemble your PDF.
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span className="tabular-nums">
                      {pdfPages.length}{" "}
                      {pdfPages.length === 1 ? "page" : "pages"} in PDF
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleDownloadBuiltPdf()}
                      disabled={isBuildingPdf}
                      className="inline-flex items-center gap-1.5 text-sky-400 hover:text-sky-300 font-medium cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download PDF Copy
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {pdfPages.map((page, index) => (
                      <div
                        key={page.id}
                        className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-800 bg-slate-950/70"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {page.kind === "image" && page.imageDataUrl ? (
                            <img
                              src={page.imageDataUrl}
                              alt={page.label}
                              className="w-12 h-12 rounded-lg object-cover border border-slate-700 shrink-0 bg-slate-900"
                            />
                          ) : (
                            <div className="w-12 h-12 rounded-lg bg-slate-900 border border-slate-700 flex items-center justify-center text-slate-300 shrink-0">
                              <TypeIcon className="w-5 h-5" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="text-xs text-slate-400 tabular-nums">
                              Page {index + 1}
                            </p>
                            <p className="text-sm font-medium text-white truncate">
                              {page.label}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => moveBuilderPage(index, -1)}
                            disabled={index === 0}
                            aria-label="Move page up"
                            className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowUp className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveBuilderPage(index, 1)}
                            disabled={index === pdfPages.length - 1}
                            aria-label="Move page down"
                            className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowDown className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeBuilderPage(page.id)}
                            aria-label="Remove page"
                            className="p-1.5 rounded-md text-slate-400 hover:text-red-400 hover:bg-slate-800 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Mode 4: Paste Textbook Text / Type Question */}
          {mode === "text" && (
            <div className="space-y-4">
              {!isElementary && (
                <div>
                  <label
                    htmlFor="text-title"
                    className="block text-xs font-medium text-slate-300 mb-1.5"
                  >
                    Chapter or Topic Title{" "}
                    <span className="text-slate-500 font-normal">(optional)</span>
                  </label>
                  <input
                    id="text-title"
                    type="text"
                    value={textTitle}
                    onChange={(e) => setTextTitle(e.target.value)}
                    placeholder="e.g., Chapter 7: Cellular Respiration & ATP Synthesis"
                    className="w-full px-3.5 py-2.5 min-h-[42px] rounded-lg border border-slate-700 bg-slate-950 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500/25 focus:border-sky-400"
                  />
                </div>
              )}
              <div>
                <label
                  htmlFor="text-passage"
                  className="block text-xs font-medium text-slate-300 mb-1.5"
                >
                  {isElementary
                    ? "Type or paste your homework question"
                    : "Textbook Passage or Worksheet Text"}
                </label>
                <textarea
                  id="text-passage"
                  rows={isElementary ? 4 : 6}
                  value={textbookText}
                  onChange={(e) => setTextbookText(e.target.value)}
                  placeholder={
                    isElementary
                      ? "Example: What is 3/4 + 1/4, or how does rain form in the water cycle?"
                      : "Paste the textbook section, reading excerpt, or worksheet problems you want explained or quizzed on..."
                  }
                  className="w-full px-4 py-3 rounded-xl border border-slate-700 bg-slate-950 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500/25 focus:border-sky-400 leading-relaxed"
                />
              </div>
            </div>
          )}

          {/* Question Input */}
          <div className="space-y-2.5 pt-2">
            <label
              htmlFor="study-question"
              className="block text-sm font-medium text-white"
            >
              {isElementary
                ? "Anything else you want to ask?"
                : "What is your question about this material?"}{" "}
              <span className="text-slate-400 font-normal">(optional)</span>
            </label>
            <textarea
              id="study-question"
              rows={2}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder={
                isElementary
                  ? "e.g., Can you help me with question #1?"
                  : "e.g., How do I solve question #3? Or leave blank and Folio will identify the main concept."
              }
              className="w-full px-4 py-3 rounded-xl border border-slate-700 bg-slate-950 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500/25 focus:border-sky-400"
            />
            <div className="flex flex-wrap items-center gap-2">
              {quickPrompts.map((promptText) => (
                <button
                  key={promptText}
                  type="button"
                  onClick={() => setQuestion(promptText)}
                  className="px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-800/80 text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
                >
                  {promptText}
                </button>
              ))}
            </div>
          </div>

          {displayError && (
            <div
              role="alert"
              className="rounded-xl border border-red-800/80 bg-red-950/60 px-4 py-3 text-sm text-red-200"
            >
              {displayError}
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
            <p className="text-xs text-slate-400">
              {isElementary
                ? "After we explain it together, you can pick if you want a fun quiz!"
                : "Learn step-by-step first (with an optional quiz afterward), or jump straight into a 5-question quiz."}
            </p>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {!isElementary && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleDirectQuizClick()}
                  className="inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[44px] rounded-xl border border-slate-700 bg-slate-800 text-slate-100 text-sm font-semibold hover:bg-slate-700 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isGeneratingQuiz ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Building 5-Question Quiz...
                    </>
                  ) : (
                    <>
                      <ListChecks className="w-4 h-4" />
                      Generate 5-Question Quiz
                    </>
                  )}
                </button>
              )}

              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[44px] rounded-xl bg-sky-500 text-slate-950 text-sm font-semibold hover:bg-sky-400 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
              >
                {isAnalyzing || isBuildingPdf ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {isBuildingPdf ? "Creating PDF..." : "Analyzing..."}
                  </>
                ) : (
                  <>
                    {isElementary
                      ? "Help Me Solve This"
                      : mode === "pdf-builder"
                      ? "Create PDF & Ask Folio"
                      : "Explain & Learn"}
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </section>

      {/* Try a Sample Worksheet Section (Tailored per Grade Level) */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-display text-xl font-semibold text-white">
            Or try a {gradeLevel === "elementary" ? "elementary" : gradeLevel === "middle" ? "middle school" : "high school"} sample page
          </h2>
          <p className="text-xs text-slate-400">
            Jump right into a real worksheet or textbook diagram
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {sampleWorksheets.map((sample) => (
            <button
              key={sample.id}
              type="button"
              disabled={busy}
              onClick={() => void handleTrySample(sample)}
              className="group text-left bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden hover:border-slate-700 hover:bg-slate-900/90 transition-all flex flex-col cursor-pointer disabled:opacity-60"
            >
              <div className="aspect-[4/3] w-full bg-slate-950 overflow-hidden border-b border-slate-800 relative">
                <img
                  src={sample.imageUrl}
                  alt={sample.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                />
              </div>
              <div className="p-5 space-y-1.5 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <span>{sample.subject}</span>
                    <span aria-hidden="true">·</span>
                    <span>{sample.meta}</span>
                  </div>
                  <h3 className="text-base font-semibold text-white mt-1">
                    {sample.title}
                  </h3>
                </div>
                <div className="pt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-sky-400 group-hover:text-sky-300">
                  Study this page
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
