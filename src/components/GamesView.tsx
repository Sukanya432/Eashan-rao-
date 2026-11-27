import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Atom,
  Award,
  BookOpen,
  Compass,
  Cpu,
  Flame,
  Gamepad2,
  Grid2x2,
  Lightbulb,
  Lock,
  Orbit,
  Rocket,
  RotateCcw,
  Sparkles,
  Trophy,
} from "lucide-react";
import { GameHighScores, PointsState } from "../types";

type ActiveGameId = "memory" | "astro" | "merge";

interface GamesViewProps {
  points: PointsState;
  onSpendPoints: (cost: number) => boolean;
  onUpdateHighScore: (
    key: keyof GameHighScores,
    value: number,
    lowerIsBetter?: boolean
  ) => void;
  onGoStudy: () => void;
}

interface GameCatalogItem {
  id: ActiveGameId;
  title: string;
  cost: number;
  tagline: string;
  controlsHint: string;
  accentClass: string;
}

const GAME_CATALOG: GameCatalogItem[] = [
  {
    id: "memory",
    title: "Memory Flip",
    cost: 10,
    tagline: "Match all 8 cosmic & science pairs in as few flips as possible.",
    controlsHint: "Click or tap cards to flip",
    accentClass: "text-sky-400",
  },
  {
    id: "astro",
    title: "Astro Dodge",
    cost: 20,
    tagline: "Steer your starfighter through meteor showers and grab golden stars.",
    controlsHint: "Arrow keys, A / D, or Left / Right buttons",
    accentClass: "text-amber-300",
  },
  {
    id: "merge",
    title: "Tile Merge 2048",
    cost: 30,
    tagline: "Slide and combine matching power-of-two tiles toward 2048.",
    controlsHint: "Arrow keys, WASD, or D-pad buttons",
    accentClass: "text-emerald-400",
  },
];

/* -------------------------------------------------------------------------- */
/* Game 1: Memory Flip                                                        */
/* -------------------------------------------------------------------------- */
const MEMORY_SYMBOLS = [
  { key: "atom", label: "Atom", Icon: Atom },
  { key: "rocket", label: "Rocket", Icon: Rocket },
  { key: "compass", label: "Compass", Icon: Compass },
  { key: "bulb", label: "Idea", Icon: Lightbulb },
  { key: "flame", label: "Spark", Icon: Flame },
  { key: "award", label: "Trophy", Icon: Award },
  { key: "cpu", label: "Chip", Icon: Cpu },
  { key: "orbit", label: "Orbit", Icon: Orbit },
];

interface MemoryCard {
  uid: number;
  symbolKey: string;
  matched: boolean;
}

function createShuffledDeck(): MemoryCard[] {
  const doubled = [...MEMORY_SYMBOLS, ...MEMORY_SYMBOLS].map((s, idx) => ({
    uid: idx,
    symbolKey: s.key,
    matched: false,
  }));
  for (let i = doubled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [doubled[i], doubled[j]] = [doubled[j], doubled[i]];
  }
  return doubled;
}

function MemoryFlipGame({
  bestMoves,
  onWin,
  onExit,
}: {
  bestMoves?: number;
  onWin: (moves: number) => void;
  onExit: () => void;
}) {
  const [cards, setCards] = useState<MemoryCard[]>(() => createShuffledDeck());
  const [flippedIndices, setFlippedIndices] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [won, setWon] = useState(false);
  const lockRef = useRef(false);

  const handleCardClick = (index: number) => {
    if (lockRef.current || won) return;
    if (flippedIndices.includes(index) || cards[index].matched) return;

    const nextFlipped = [...flippedIndices, index];
    setFlippedIndices(nextFlipped);

    if (nextFlipped.length === 2) {
      const nextMoves = moves + 1;
      setMoves(nextMoves);
      const [first, second] = nextFlipped;
      if (cards[first].symbolKey === cards[second].symbolKey) {
        const updated = cards.map((c, idx) =>
          idx === first || idx === second ? { ...c, matched: true } : c
        );
        setCards(updated);
        setFlippedIndices([]);
        if (updated.every((c) => c.matched)) {
          setWon(true);
          onWin(nextMoves);
        }
      } else {
        lockRef.current = true;
        setTimeout(() => {
          setFlippedIndices([]);
          lockRef.current = false;
        }, 650);
      }
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4 text-sm tabular-nums">
          <span className="text-slate-300">
            Moves: <strong className="text-white font-mono">{moves}</strong>
          </span>
          {bestMoves !== undefined && (
            <span className="text-slate-400">
              Best: <strong className="text-amber-300 font-mono">{bestMoves}</strong>
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onExit}
          className="px-3.5 py-2 rounded-lg border border-slate-700 bg-slate-800 text-xs font-medium text-slate-200 hover:bg-slate-700 cursor-pointer"
        >
          Exit Game
        </button>
      </div>

      <div className="grid grid-cols-4 gap-3 max-w-md mx-auto">
        {cards.map((card, idx) => {
          const isRevealed = card.matched || flippedIndices.includes(idx);
          const symbol = MEMORY_SYMBOLS.find((s) => s.key === card.symbolKey);
          const IconComponent = symbol?.Icon ?? Sparkles;

          return (
            <button
              key={card.uid}
              type="button"
              onClick={() => handleCardClick(idx)}
              aria-label={isRevealed ? symbol?.label : "Hidden card"}
              className={`aspect-square rounded-xl border flex items-center justify-center transition-all cursor-pointer ${
                card.matched
                  ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-300"
                  : isRevealed
                  ? "border-sky-400 bg-sky-500/20 text-sky-200"
                  : "border-slate-700 bg-slate-950 hover:border-slate-500 text-slate-600"
              }`}
            >
              {isRevealed ? (
                <IconComponent className="w-7 h-7" />
              ) : (
                <span className="font-mono text-sm">?</span>
              )}
            </button>
          );
        })}
      </div>

      {won && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-center space-y-2">
          <p className="text-base font-semibold text-emerald-300">
            All pairs matched in {moves} moves!
          </p>
          <p className="text-xs text-slate-300">
            Exit back to the Arcade to start another round or keep studying.
          </p>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Game 2: Astro Dodge (HTML5 Canvas)                                         */
/* -------------------------------------------------------------------------- */
function AstroDodgeGame({
  bestScore,
  onGameOver,
  onExit,
}: {
  bestScore?: number;
  onGameOver: (score: number) => void;
  onExit: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const keysRef = useRef<{ left: boolean; right: boolean }>({
    left: false,
    right: false,
  });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        keysRef.current.left = true;
      }
      if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        keysRef.current.right = true;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        keysRef.current.left = false;
      }
      if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        keysRef.current.right = false;
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = 480;
    const H = 340;
    let shipX = W / 2;
    const shipY = H - 36;
    const shipRadius = 13;

    let currentScore = 0;
    let frame = 0;
    let stopped = false;
    let animId = 0;

    interface FallingObject {
      x: number;
      y: number;
      r: number;
      speed: number;
      kind: "meteor" | "star";
    }

    const objects: FallingObject[] = [];
    const bgStars = Array.from({ length: 36 }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      s: Math.random() * 1.6 + 0.5,
    }));

    const loop = () => {
      if (stopped) return;
      frame++;

      if (keysRef.current.left) shipX -= 5.2;
      if (keysRef.current.right) shipX += 5.2;
      shipX = Math.max(shipRadius + 8, Math.min(W - shipRadius - 8, shipX));

      const spawnInterval = Math.max(14, 30 - Math.floor(currentScore / 40));
      if (frame % spawnInterval === 0) {
        const isStar = Math.random() < 0.28;
        objects.push({
          x: Math.random() * (W - 36) + 18,
          y: -16,
          r: isStar ? 9 : 11 + Math.random() * 8,
          speed: (isStar ? 2.6 : 2.8 + Math.random() * 1.8) + currentScore * 0.008,
          kind: isStar ? "star" : "meteor",
        });
      }

      if (frame % 18 === 0) {
        currentScore += 1;
        setScore(currentScore);
      }

      // Draw space background
      ctx.fillStyle = "#020617";
      ctx.fillRect(0, 0, W, H);

      ctx.fillStyle = "rgba(148, 163, 184, 0.35)";
      for (const st of bgStars) {
        ctx.fillRect(st.x, st.y, st.s, st.s);
      }

      // Update & draw falling objects
      for (let i = objects.length - 1; i >= 0; i--) {
        const obj = objects[i];
        obj.y += obj.speed;

        if (obj.kind === "star") {
          ctx.beginPath();
          ctx.arc(obj.x, obj.y, obj.r, 0, Math.PI * 2);
          ctx.fillStyle = "#fbbf24";
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(obj.x, obj.y, obj.r, 0, Math.PI * 2);
          ctx.fillStyle = "#ef4444";
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = "#fca5a5";
          ctx.stroke();
        }

        const dx = obj.x - shipX;
        const dy = obj.y - shipY;
        const dist = Math.hypot(dx, dy);

        if (dist < obj.r + shipRadius - 2) {
          if (obj.kind === "star") {
            currentScore += 15;
            setScore(currentScore);
            objects.splice(i, 1);
            continue;
          } else {
            stopped = true;
            setGameOver(true);
            onGameOver(currentScore);
            break;
          }
        }

        if (obj.y > H + 30) {
          objects.splice(i, 1);
        }
      }

      // Draw starfighter
      ctx.beginPath();
      ctx.moveTo(shipX, shipY - 16);
      ctx.lineTo(shipX - 14, shipY + 12);
      ctx.lineTo(shipX, shipY + 6);
      ctx.lineTo(shipX + 14, shipY + 12);
      ctx.closePath();
      ctx.fillStyle = "#38bdf8";
      ctx.fill();

      if (!stopped) {
        animId = requestAnimationFrame(loop);
      }
    };

    animId = requestAnimationFrame(loop);
    return () => {
      stopped = true;
      cancelAnimationFrame(animId);
    };
  }, [onGameOver]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4 text-sm tabular-nums">
          <span className="text-slate-300">
            Score: <strong className="text-white font-mono">{score}</strong>
          </span>
          {bestScore !== undefined && (
            <span className="text-slate-400">
              Best:{" "}
              <strong className="text-amber-300 font-mono">{bestScore}</strong>
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onExit}
          className="px-3.5 py-2 rounded-lg border border-slate-700 bg-slate-800 text-xs font-medium text-slate-200 hover:bg-slate-700 cursor-pointer"
        >
          Exit Game
        </button>
      </div>

      <div className="flex flex-col items-center gap-3">
        <canvas
          ref={canvasRef}
          width={480}
          height={340}
          className="w-full max-w-[480px] rounded-xl border border-slate-700 bg-slate-950"
        />

        {/* Touch / Mouse Steering Controls */}
        {!gameOver ? (
          <div className="flex items-center justify-center gap-4">
            <button
              type="button"
              onPointerDown={() => (keysRef.current.left = true)}
              onPointerUp={() => (keysRef.current.left = false)}
              onPointerLeave={() => (keysRef.current.left = false)}
              className="inline-flex items-center gap-1.5 px-6 py-3 min-h-[44px] rounded-xl border border-slate-700 bg-slate-800 text-sm font-semibold text-white active:bg-sky-500 active:text-slate-950 select-none cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Left
            </button>
            <button
              type="button"
              onPointerDown={() => (keysRef.current.right = true)}
              onPointerUp={() => (keysRef.current.right = false)}
              onPointerLeave={() => (keysRef.current.right = false)}
              className="inline-flex items-center gap-1.5 px-6 py-3 min-h-[44px] rounded-xl border border-slate-700 bg-slate-800 text-sm font-semibold text-white active:bg-sky-500 active:text-slate-950 select-none cursor-pointer"
            >
              Right
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="w-full max-w-[480px] rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-center space-y-2">
            <p className="text-base font-semibold text-amber-300 tabular-nums">
              Flight ended! Final score: {score}
            </p>
            <p className="text-xs text-slate-300">
              Exit to the Arcade to start another flight or earn more study
              points.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Game 3: Tile Merge 2048                                                    */
/* -------------------------------------------------------------------------- */
type Board = number[][];

function addRandomTile(board: Board): Board {
  const empty: Array<[number, number]> = [];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      if (board[r][c] === 0) empty.push([r, c]);
    }
  }
  if (empty.length === 0) return board;
  const [r, c] = empty[Math.floor(Math.random() * empty.length)];
  const next = board.map((row) => [...row]);
  next[r][c] = Math.random() < 0.9 ? 2 : 4;
  return next;
}

function createInitialBoard(): Board {
  const empty: Board = [
    [0, 0, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ];
  return addRandomTile(addRandomTile(empty));
}

function slideLineLeft(line: number[]): { result: number[]; gained: number } {
  const nonZero = line.filter((n) => n !== 0);
  const merged: number[] = [];
  let gained = 0;
  for (let i = 0; i < nonZero.length; i++) {
    if (i + 1 < nonZero.length && nonZero[i] === nonZero[i + 1]) {
      const val = nonZero[i] * 2;
      merged.push(val);
      gained += val;
      i++;
    } else {
      merged.push(nonZero[i]);
    }
  }
  while (merged.length < 4) merged.push(0);
  return { result: merged, gained };
}

function rotateCW(b: Board): Board {
  const next: Board = [
    [0, 0, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      next[c][3 - r] = b[r][c];
    }
  }
  return next;
}

function moveBoard(
  board: Board,
  dir: "left" | "right" | "up" | "down"
): { next: Board; changed: boolean; gained: number } {
  const rotations =
    dir === "left" ? 0 : dir === "down" ? 1 : dir === "right" ? 2 : 3;
  let rotated = board;
  for (let i = 0; i < rotations; i++) rotated = rotateCW(rotated);

  let gained = 0;
  let changed = false;
  const slid = rotated.map((row) => {
    const { result, gained: g } = slideLineLeft(row);
    gained += g;
    if (result.some((val, idx) => val !== row[idx])) changed = true;
    return result;
  });

  let restored = slid;
  for (let i = 0; i < (4 - rotations) % 4; i++) restored = rotateCW(restored);

  return { next: restored, changed, gained };
}

function canMove(board: Board): boolean {
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      if (board[r][c] === 0) return true;
      if (r < 3 && board[r][c] === board[r + 1][c]) return true;
      if (c < 3 && board[r][c] === board[r][c + 1]) return true;
    }
  }
  return false;
}

function tileStyle(val: number): string {
  switch (val) {
    case 0:
      return "bg-slate-950 border-slate-800 text-transparent";
    case 2:
      return "bg-slate-800 border-slate-700 text-slate-100";
    case 4:
      return "bg-slate-700 border-slate-600 text-white";
    case 8:
      return "bg-sky-500/25 border-sky-400/50 text-sky-200";
    case 16:
      return "bg-sky-500/40 border-sky-400 text-white";
    case 32:
      return "bg-amber-500/30 border-amber-400/60 text-amber-200";
    case 64:
      return "bg-amber-500/50 border-amber-400 text-white";
    case 128:
    case 256:
      return "bg-emerald-500/35 border-emerald-400 text-emerald-100";
    default:
      return "bg-amber-400 border-amber-300 text-slate-950";
  }
}

function Merge2048Game({
  bestScore,
  onScoreChange,
  onExit,
}: {
  bestScore?: number;
  onScoreChange: (score: number) => void;
  onExit: () => void;
}) {
  const [board, setBoard] = useState<Board>(() => createInitialBoard());
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);

  const handleMove = useCallback(
    (dir: "left" | "right" | "up" | "down") => {
      if (gameOver) return;
      setBoard((prev) => {
        const { next, changed, gained } = moveBoard(prev, dir);
        if (!changed) return prev;
        const withTile = addRandomTile(next);
        setScore((s) => {
          const updatedScore = s + gained;
          onScoreChange(updatedScore);
          return updatedScore;
        });
        if (!canMove(withTile)) {
          setGameOver(true);
        }
        return withTile;
      });
    },
    [gameOver, onScoreChange]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "a") {
        e.preventDefault();
        handleMove("left");
      } else if (e.key === "ArrowRight" || e.key === "d") {
        e.preventDefault();
        handleMove("right");
      } else if (e.key === "ArrowUp" || e.key === "w") {
        e.preventDefault();
        handleMove("up");
      } else if (e.key === "ArrowDown" || e.key === "s") {
        e.preventDefault();
        handleMove("down");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleMove]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4 text-sm tabular-nums">
          <span className="text-slate-300">
            Score: <strong className="text-white font-mono">{score}</strong>
          </span>
          {bestScore !== undefined && (
            <span className="text-slate-400">
              Best:{" "}
              <strong className="text-amber-300 font-mono">{bestScore}</strong>
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onExit}
          className="px-3.5 py-2 rounded-lg border border-slate-700 bg-slate-800 text-xs font-medium text-slate-200 hover:bg-slate-700 cursor-pointer"
        >
          Exit Game
        </button>
      </div>

      <div className="max-w-xs mx-auto space-y-4">
        <div className="grid grid-cols-4 gap-2.5 p-3 rounded-2xl bg-slate-950 border border-slate-800">
          {board.flatMap((row, r) =>
            row.map((val, c) => (
              <div
                key={`${r}-${c}`}
                className={`aspect-square rounded-xl border flex items-center justify-center font-mono font-bold text-lg tabular-nums ${tileStyle(
                  val
                )}`}
              >
                {val > 0 ? val : ""}
              </div>
            ))
          )}
        </div>

        {/* Directional pad for mouse/touch */}
        <div className="grid grid-cols-3 gap-2 max-w-[180px] mx-auto">
          <div />
          <button
            type="button"
            aria-label="Slide up"
            onClick={() => handleMove("up")}
            className="p-2.5 rounded-lg border border-slate-700 bg-slate-800 text-white hover:bg-slate-700 flex items-center justify-center cursor-pointer"
          >
            <ArrowUp className="w-4 h-4" />
          </button>
          <div />
          <button
            type="button"
            aria-label="Slide left"
            onClick={() => handleMove("left")}
            className="p-2.5 rounded-lg border border-slate-700 bg-slate-800 text-white hover:bg-slate-700 flex items-center justify-center cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label="Slide down"
            onClick={() => handleMove("down")}
            className="p-2.5 rounded-lg border border-slate-700 bg-slate-800 text-white hover:bg-slate-700 flex items-center justify-center cursor-pointer"
          >
            <ArrowDown className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label="Slide right"
            onClick={() => handleMove("right")}
            className="p-2.5 rounded-lg border border-slate-700 bg-slate-800 text-white hover:bg-slate-700 flex items-center justify-center cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {gameOver && (
          <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-center space-y-1">
            <p className="text-sm font-semibold text-amber-300">
              No more moves left! Final score: {score}
            </p>
            <p className="text-xs text-slate-300">
              Exit back to the Arcade to start another round.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Arcade Hub                                                                 */
/* -------------------------------------------------------------------------- */
export function GamesView({
  points,
  onSpendPoints,
  onUpdateHighScore,
  onGoStudy,
}: GamesViewProps) {
  const [activeGame, setActiveGame] = useState<ActiveGameId | null>(null);
  const [roundNonce, setRoundNonce] = useState(0);

  const handleLaunchGame = (game: GameCatalogItem) => {
    if (points.balance < game.cost) return;
    const paid = onSpendPoints(game.cost);
    if (!paid) return;
    setRoundNonce((n) => n + 1);
    setActiveGame(game.id);
  };

  const activeGameMeta = GAME_CATALOG.find((g) => g.id === activeGame);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8">
      {/* Arcade Header + Live Study Points Balance */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 pb-6 border-b border-slate-800">
        <div className="space-y-2 max-w-xl">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white">
            Study Arcade
          </h1>
          <p className="text-sm sm:text-base text-slate-300">
            Earn study points by analyzing textbook pages, asking follow-up
            questions, and completing quizzes—then spend your points to unlock
            rounds in the arcade.
          </p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl px-5 py-4 shrink-0 space-y-1">
          <p className="text-xs text-slate-400">Available Study Points</p>
          <p className="font-mono text-3xl font-bold text-amber-300 tabular-nums">
            {points.balance} pts
          </p>
          <p className="text-xs text-slate-500 tabular-nums">
            {points.lifetimeEarned} lifetime pts · {points.gamesPlayed} rounds played
          </p>
        </div>
      </section>

      {/* How to Earn Points Strip */}
      <section className="rounded-xl border border-slate-800 bg-slate-900/70 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-300">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-semibold text-white">How to earn points:</span>
          <span>Study a page (+10 pts)</span>
          <span aria-hidden="true">·</span>
          <span>Ask a follow-up (+5 pts)</span>
          <span aria-hidden="true">·</span>
          <span>Finish a quiz (+5 pts + 4 pts per right answer)</span>
        </div>
        <button
          type="button"
          onClick={onGoStudy}
          className="inline-flex items-center gap-1.5 text-sky-400 hover:text-sky-300 font-semibold whitespace-nowrap cursor-pointer"
        >
          <BookOpen className="w-3.5 h-3.5" />
          Go Study to Earn Points
        </button>
      </section>

      {activeGame && activeGameMeta ? (
        <section className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="pb-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-semibold text-white">
                {activeGameMeta.title}
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                {activeGameMeta.controlsHint}
              </p>
            </div>
            <button
              type="button"
              disabled={points.balance < activeGameMeta.cost}
              onClick={() => handleLaunchGame(activeGameMeta)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-700 bg-slate-800 text-xs font-medium text-white hover:bg-slate-700 disabled:opacity-40 whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              New Round ({activeGameMeta.cost} pts)
            </button>
          </div>

          {activeGame === "memory" && (
            <MemoryFlipGame
              key={`memory-${roundNonce}`}
              bestMoves={points.highScores.memoryBestMoves}
              onWin={(moves) =>
                onUpdateHighScore("memoryBestMoves", moves, true)
              }
              onExit={() => setActiveGame(null)}
            />
          )}

          {activeGame === "astro" && (
            <AstroDodgeGame
              key={`astro-${roundNonce}`}
              bestScore={points.highScores.astroBestScore}
              onGameOver={(score) =>
                onUpdateHighScore("astroBestScore", score)
              }
              onExit={() => setActiveGame(null)}
            />
          )}

          {activeGame === "merge" && (
            <Merge2048Game
              key={`merge-${roundNonce}`}
              bestScore={points.highScores.mergeBestScore}
              onScoreChange={(score) =>
                onUpdateHighScore("mergeBestScore", score)
              }
              onExit={() => setActiveGame(null)}
            />
          )}
        </section>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {GAME_CATALOG.map((game) => {
            const canAfford = points.balance >= game.cost;
            const deficit = game.cost - points.balance;
            const bestLabel =
              game.id === "memory" && points.highScores.memoryBestMoves !== undefined
                ? `Best: ${points.highScores.memoryBestMoves} moves`
                : game.id === "astro" && points.highScores.astroBestScore !== undefined
                ? `Best: ${points.highScores.astroBestScore} pts`
                : game.id === "merge" && points.highScores.mergeBestScore !== undefined
                ? `Best: ${points.highScores.mergeBestScore}`
                : "No runs yet";

            return (
              <div
                key={game.id}
                className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex flex-col justify-between gap-6"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className={`w-10 h-10 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center ${game.accentClass}`}
                    >
                      {game.id === "memory" ? (
                        <Sparkles className="w-5 h-5" />
                      ) : game.id === "astro" ? (
                        <Rocket className="w-5 h-5" />
                      ) : (
                        <Grid2x2 className="w-5 h-5" />
                      )}
                    </div>
                    <span className="font-mono text-xs font-semibold text-amber-300 tabular-nums">
                      {game.cost} pts / play
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <h2 className="font-display text-xl font-semibold text-white">
                      {game.title}
                    </h2>
                    <p className="text-sm text-slate-300 leading-relaxed">
                      {game.tagline}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 text-xs text-slate-400 tabular-nums">
                    <Trophy className="w-3.5 h-3.5 text-slate-500" />
                    <span>{bestLabel}</span>
                  </div>
                </div>

                {canAfford ? (
                  <button
                    type="button"
                    onClick={() => handleLaunchGame(game)}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[44px] rounded-xl bg-sky-500 text-slate-950 text-sm font-semibold hover:bg-sky-400 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Gamepad2 className="w-4 h-4" />
                    Play Round ({game.cost} pts)
                  </button>
                ) : (
                  <div className="space-y-2.5">
                    <div className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] rounded-xl border border-slate-800 bg-slate-950 text-slate-400 text-xs font-medium tabular-nums">
                      <Lock className="w-3.5 h-3.5" />
                      Earn {deficit} more {deficit === 1 ? "pt" : "pts"} to unlock
                    </div>
                    <button
                      type="button"
                      onClick={onGoStudy}
                      className="w-full px-4 py-2 rounded-lg text-xs font-medium text-sky-400 hover:text-sky-300 hover:bg-slate-800/60 transition-colors cursor-pointer"
                    >
                      Study a page to earn points →
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </section>
      )}
    </div>
  );
}
