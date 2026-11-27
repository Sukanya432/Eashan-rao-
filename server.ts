import "dotenv/config";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, Type, ThinkingLevel } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MODEL_NAME = "gemini-4-hydrogen";

function getAIClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY is not configured. Please add your API key in Settings > Secrets."
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function getFriendlyError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes("GEMINI_API_KEY")) {
    return { status: 500, message: raw };
  }
  if (
    raw.includes("403") ||
    raw.includes("PERMISSION_DENIED") ||
    raw.includes("API_KEY_INVALID")
  ) {
    return {
      status: 403,
      message:
        "API key permission error. Please check your GEMINI_API_KEY in Settings > Secrets.",
    };
  }
  if (raw.includes("429") || raw.includes("RESOURCE_EXHAUSTED")) {
    return {
      status: 429,
      message:
        "Rate limit or quota reached. Please wait a moment and try again.",
    };
  }
  return {
    status: 500,
    message:
      raw || "An unexpected error occurred while analyzing your study material.",
  };
}

type GradeLevelParam = "elementary" | "middle" | "high";

function getGradeGuidance(gradeLevel?: GradeLevelParam): string {
  if (gradeLevel === "elementary") {
    return "The student is in elementary school (grades K-5). Use very simple, friendly everyday words, short sentences, and concrete visual examples without intimidating jargon.";
  }
  if (gradeLevel === "middle") {
    return "The student is in middle school (grades 6-8). Keep explanations approachable, structured, and clear with relatable step-by-step reasoning.";
  }
  return "The student is in high school (grades 9-12). Provide thorough, crisp academic clarity with rigorous reasoning suitable for high school coursework.";
}

interface MaterialPayload {
  mimeType?: string;
  data?: string;
  textContent?: string;
  gradeLevel?: GradeLevelParam;
}

function buildMaterialParts(payload: MaterialPayload, promptText: string) {
  const parts: Array<
    | { inlineData: { mimeType: string; data: string } }
    | { text: string }
  > = [];

  if (payload.mimeType && payload.data && payload.mimeType !== "text/plain") {
    parts.push({
      inlineData: {
        mimeType: payload.mimeType,
        data: payload.data,
      },
    });
  }

  if (payload.textContent?.trim()) {
    parts.push({
      text: `Provided Textbook / Worksheet Text:\n"""\n${payload.textContent.trim()}\n"""`,
    });
  }

  parts.push({ text: promptText });
  return parts;
}

function hasMaterial(payload: MaterialPayload): boolean {
  return Boolean(
    (payload.mimeType && payload.data && payload.mimeType !== "text/plain") ||
      payload.textContent?.trim()
  );
}

interface AnalyzeRequestBody extends MaterialPayload {
  fileName?: string;
  question?: string;
}

interface ChatTurn {
  role: "user" | "model";
  text: string;
}

interface AskRequestBody extends MaterialPayload {
  history?: ChatTurn[];
  message?: string;
}

interface QuizRequestBody extends MaterialPayload {
  lessonTitle?: string;
  lessonSummary?: string;
  chatHistory?: ChatTurn[];
  count?: number;
  difficulty?: "match" | "challenge";
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT || 3000);

  app.use(express.json({ limit: "35mb" }));

  app.post("/api/study/analyze", async (req, res) => {
    try {
      const body = req.body as AnalyzeRequestBody;
      if (!hasMaterial(body)) {
        res
          .status(400)
          .json({ error: "Please provide a PDF, photo, or textbook text to analyze." });
        return;
      }

      const ai = getAIClient();
      const userPrompt = body.question?.trim()
        ? `The student provided this textbook or worksheet material and asked: "${body.question.trim()}". Address their specific question directly while explaining the underlying concept clearly.`
        : `The student provided this textbook or worksheet material without typing a specific question. Identify the primary problem, diagram, or concept presented and walk them through how to understand and solve it.`;

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: {
          parts: buildMaterialParts(body, userPrompt),
        },
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
          systemInstruction:
            "You are a warm, crystal-clear tutor helping a student learn from a textbook or worksheet. " +
            getGradeGuidance(body.gradeLevel) +
            " Break the material into bite-sized, approachable steps. Use standard LaTeX math wrapped in $...$ for inline math and $$...$$ for block equations where helpful. " +
            "Never dump giant walls of text; keep each step focused and easy to follow. If the student made an attempt visible on the worksheet, gently verify what they did right and highlight any mistake.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: {
                type: Type.STRING,
                description: "Short, clear title for the topic or problem (5-9 words).",
              },
              subject: {
                type: Type.STRING,
                description:
                  "Academic subject (e.g., Geometry, Biology, Algebra, Chemistry, History).",
              },
              summary: {
                type: Type.STRING,
                description:
                  "1-2 concise sentences summarizing what the material asks or teaches.",
              },
              keyConcept: {
                type: Type.STRING,
                description: "Name of the core principle, theorem, or rule involved.",
              },
              keyFormulaOrRule: {
                type: Type.STRING,
                description:
                  "The central formula, equation, or concise takeaway rule (using $...$ math if applicable).",
              },
              steps: {
                type: Type.ARRAY,
                description: "3 to 5 clear sequential learning or solution steps.",
                items: {
                  type: Type.OBJECT,
                  properties: {
                    stepNumber: { type: Type.INTEGER },
                    title: { type: Type.STRING },
                    explanation: { type: Type.STRING },
                    takeaway: { type: Type.STRING },
                  },
                  required: ["stepNumber", "title", "explanation", "takeaway"],
                },
              },
              finalAnswerOrConclusion: {
                type: Type.STRING,
                description:
                  "The final answer (if a worksheet problem) or core synthesis (if a textbook concept).",
              },
              suggestedFollowUps: {
                type: Type.ARRAY,
                description: "3 natural follow-up questions a student might want to ask next.",
                items: { type: Type.STRING },
              },
            },
            required: [
              "title",
              "subject",
              "summary",
              "keyConcept",
              "keyFormulaOrRule",
              "steps",
              "finalAnswerOrConclusion",
              "suggestedFollowUps",
            ],
          },
        },
      });

      const rawText = (response.text ?? "{}").trim();
      const parsed = JSON.parse(rawText);
      res.json(parsed);
    } catch (err) {
      const { status, message } = getFriendlyError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post("/api/study/ask", async (req, res) => {
    try {
      const body = req.body as AskRequestBody;
      if (!hasMaterial(body) || !body.message?.trim()) {
        res
          .status(400)
          .json({ error: "Study material and question message are required." });
        return;
      }

      const ai = getAIClient();
      const historyContext = (body.history ?? [])
        .slice(-8)
        .map((turn) => `${turn.role === "user" ? "Student" : "Tutor"}: ${turn.text}`)
        .join("\n\n");

      const prompt = historyContext
        ? `Previous study conversation:\n${historyContext}\n\nStudent's new follow-up question: ${body.message.trim()}`
        : `Student's question about this material: ${body.message.trim()}`;

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: {
          parts: buildMaterialParts(body, prompt),
        },
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            "You are a supportive tutor answering a student's follow-up question about their textbook or worksheet. " +
            getGradeGuidance(body.gradeLevel) +
            " Refer directly to details in the provided material. Keep answers concise, encouraging, and formatted cleanly with Markdown and LaTeX ($...$ / $$...$$) where helpful.",
        },
      });

      res.json({
        reply:
          response.text ??
          "I couldn't generate an answer. Please try rephrasing your question.",
      });
    } catch (err) {
      const { status, message } = getFriendlyError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post("/api/study/quiz", async (req, res) => {
    try {
      const body = req.body as QuizRequestBody;
      const {
        lessonTitle = "Textbook Study Quiz",
        lessonSummary = "",
        chatHistory = [],
        count = 5,
        difficulty = "challenge",
      } = body;

      if (!hasMaterial(body)) {
        res
          .status(400)
          .json({ error: "Study material is required to generate a quiz." });
        return;
      }

      const clampedCount = Math.min(Math.max(Number(count) || 5, 3), 6);
      const ai = getAIClient();

      const chatNotes = chatHistory
        .slice(-6)
        .map(
          (t) =>
            `${t.role === "user" ? "Student asked" : "Tutor explained"}: ${t.text}`
        )
        .join("\n");

      const difficultyNote =
        difficulty === "challenge"
          ? "Make the questions genuinely challenging for their grade band, testing conceptual reasoning, cause-and-effect, multi-step application, and subtle distinctions rather than trivial word-matching."
          : "Match the difficulty level of the provided textbook or worksheet so the student reinforces the exact core skill.";

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: {
          parts: buildMaterialParts(
            body,
            `Analyze the provided textbook or worksheet material ("${lessonTitle}") and generate exactly ${clampedCount} relevant multiple-choice questions. ` +
              `${lessonSummary ? `Context summary: ${lessonSummary}. ` : ""}` +
              `${chatNotes ? `Topics the student also asked about:\n${chatNotes}\n` : ""}` +
              `${difficultyNote} Include an accurate answer key (correctIndex) and a brief, clear explanation for every question.`
          ),
        },
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
          systemInstruction:
            "You are an expert educator creating a high-value practice quiz to test comprehension. " +
            getGradeGuidance(body.gradeLevel) +
            " Write clear, unambiguous multiple-choice questions with 4 plausible, well-differentiated options each (no joke options or 'all of the above' shortcuts). " +
            "Use LaTeX ($...$) for math expressions or chemical formulas. Provide a crisp, brief explanation for the answer key of each question.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              quizTitle: { type: Type.STRING },
              questions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    conceptTag: {
                      type: Type.STRING,
                      description: "Short 2-4 word sub-concept name tested by this question.",
                    },
                    prompt: { type: Type.STRING },
                    options: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                      description: "Exactly 4 answer choices.",
                    },
                    correctIndex: {
                      type: Type.INTEGER,
                      description:
                        "Zero-based index (0, 1, 2, or 3) of the correct option.",
                    },
                    explanation: {
                      type: Type.STRING,
                      description:
                        "Brief 1-3 sentence explanation for the answer key detailing why the correct option is right.",
                    },
                  },
                  required: [
                    "id",
                    "conceptTag",
                    "prompt",
                    "options",
                    "correctIndex",
                    "explanation",
                  ],
                },
              },
            },
            required: ["quizTitle", "questions"],
          },
        },
      });

      const rawText = (response.text ?? "{}").trim();
      const parsed = JSON.parse(rawText);
      res.json(parsed);
    } catch (err) {
      const { status, message } = getFriendlyError(err);
      res.status(status).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("/{*path}", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Folio server running on http://localhost:${PORT}`);
  });
}

startServer();
