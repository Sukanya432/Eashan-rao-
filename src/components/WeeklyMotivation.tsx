import { useState } from "react";
import { CalendarDays, Flame, Sparkles } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { WEEKLY_MOTIVATION } from "../data/weeklyMotivation";

export function WeeklyMotivation() {
  const todayIndex = new Date().getDay();
  const [selectedDayIndex, setSelectedDayIndex] = useState<number>(todayIndex);
  const [showAllDays, setShowAllDays] = useState(false);

  const activeDay =
    WEEKLY_MOTIVATION.find((d) => d.dayIndex === selectedDayIndex) ??
    WEEKLY_MOTIVATION[0];

  return (
    <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-300 shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-white">
              Daily Motivation
            </h2>
            <p className="text-xs text-slate-400">
              {activeDay.dayName} · {activeDay.theme}
              {activeDay.dayIndex === todayIndex ? " · Today" : ""}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label="Days of the week"
            className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-950 border border-slate-800 rounded-xl"
          >
            {WEEKLY_MOTIVATION.map((day) => {
              const isSelected = day.dayIndex === selectedDayIndex && !showAllDays;
              const isToday = day.dayIndex === todayIndex;
              return (
                <button
                  key={day.dayName}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => {
                    setShowAllDays(false);
                    setSelectedDayIndex(day.dayIndex);
                  }}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isSelected
                      ? "bg-amber-400 text-slate-950 font-semibold"
                      : isToday
                      ? "text-amber-300 hover:bg-slate-800"
                      : "text-slate-400 hover:text-slate-100 hover:bg-slate-800/70"
                  }`}
                >
                  {day.shortLabel}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setShowAllDays((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              showAllDays
                ? "border-sky-500/50 bg-sky-500/15 text-sky-300"
                : "border-slate-800 bg-slate-950 text-slate-300 hover:bg-slate-800"
            }`}
          >
            <CalendarDays className="w-3.5 h-3.5" />
            {showAllDays ? "Focus One Day" : "All 7 Days"}
          </button>
        </div>
      </div>

      {!showAllDays ? (
        <AnimatePresence mode="wait">
          <motion.div
            key={activeDay.dayName}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="rounded-xl border border-slate-800 bg-slate-950/70 p-5 space-y-3"
          >
            <blockquote className="font-display text-lg sm:text-xl font-semibold text-white leading-snug">
              “{activeDay.quote}”
            </blockquote>
            <p className="text-sm text-slate-300 leading-relaxed">
              {activeDay.pepTalk}
            </p>
            <div className="pt-2 border-t border-slate-800/80 flex items-center gap-2 text-xs text-amber-300">
              <Flame className="w-3.5 h-3.5 shrink-0" />
              <span>
                <strong className="font-semibold text-amber-200">
                  Today’s mini-quest:
                </strong>{" "}
                {activeDay.studyChallenge}
              </span>
            </div>
          </motion.div>
        </AnimatePresence>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {WEEKLY_MOTIVATION.map((day) => {
            const isToday = day.dayIndex === todayIndex;
            return (
              <div
                key={day.dayName}
                className={`rounded-xl border p-4 space-y-2 ${
                  isToday
                    ? "border-amber-500/50 bg-amber-500/10"
                    : "border-slate-800 bg-slate-950/60"
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-white">
                    {day.dayName}
                  </span>
                  <span className={isToday ? "text-amber-300 font-medium" : "text-slate-400"}>
                    {isToday ? `Today · ${day.theme}` : day.theme}
                  </span>
                </div>
                <p className="font-display text-sm font-semibold text-slate-100 leading-snug">
                  “{day.quote}”
                </p>
                <p className="text-xs text-slate-400 leading-relaxed">
                  {day.pepTalk}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
