import { Check, Flame, Trophy } from "lucide-react";
import { PointsState } from "../types";
import {
  calculateActiveStreak,
  getCurrentWeekDays,
  getLocalDateKey,
  getStreakBonusAmount,
} from "../utils/streak";

interface WeeklyStreakWidgetProps {
  points: PointsState;
}

export function WeeklyStreakWidget({ points }: WeeklyStreakWidgetProps) {
  const now = new Date();
  const todayKey = getLocalDateKey(now);
  const weekDays = getCurrentWeekDays(points.studyDays, now);
  const { currentStreak, studiedToday } = calculateActiveStreak(
    points.studyDays,
    now
  );

  const daysStudiedThisWeek = weekDays.filter((d) => d.studied).length;
  const nextDayStreak = studiedToday ? currentStreak + 1 : Math.max(1, currentStreak + 1);
  const nextBonus = getStreakBonusAmount(nextDayStreak);
  const earnedBonusToday =
    points.lastStreakBonusDate === todayKey &&
    (points.lastStreakBonusAmount ?? 0) > 0;

  let statusMessage =
    "Study a page or complete a quiz today to start your streak—day 2 earns a +10 pt bonus.";
  if (studiedToday && currentStreak === 1) {
    statusMessage =
      "Day 1 locked in! Come back tomorrow for a 2-day streak and +10 bonus pts.";
  } else if (studiedToday && currentStreak >= 2) {
    statusMessage = earnedBonusToday
      ? `${currentStreak}-day streak bonus (+${points.lastStreakBonusAmount} pts) claimed today! Come back tomorrow for +${nextBonus} pts.`
      : `${currentStreak}-day streak active! Keep studying tomorrow for +${nextBonus} bonus pts.`;
  } else if (!studiedToday && currentStreak >= 1) {
    statusMessage = `Study today to extend your streak to ${nextDayStreak} days and earn +${nextBonus} bonus pts!`;
  }

  return (
    <section
      aria-label="Weekly Study Streak"
      className="bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div
            className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${
              currentStreak > 0
                ? "bg-amber-500/15 border-amber-500/40 text-amber-300"
                : "bg-slate-950 border-slate-800 text-slate-400"
            }`}
          >
            <Flame className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-baseline gap-2.5">
              <h2 className="text-sm font-semibold text-white">
                Weekly Study Streak
              </h2>
              <span className="font-mono text-xs font-semibold text-amber-300 tabular-nums">
                {currentStreak} {currentStreak === 1 ? "day" : "days"}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
              {daysStudiedThisWeek} of 7 days this week
              <span aria-hidden="true" className="mx-2">·</span>
              Best streak: {Math.max(points.bestStreak, currentStreak)}{" "}
              {Math.max(points.bestStreak, currentStreak) === 1 ? "day" : "days"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-300 tabular-nums shrink-0">
          <Trophy className="w-4 h-4 text-amber-300 shrink-0" />
          <span>Consecutive-day bonuses: +10 to +25 pts</span>
        </div>
      </div>

      {/* 7-Day Mon–Sun Tracker */}
      <div className="grid grid-cols-7 gap-2">
        {weekDays.map((day) => {
          let cellClasses =
            "border-slate-800 bg-slate-950/60 text-slate-500";
          let statusLabel = "Upcoming";

          if (day.studied) {
            cellClasses =
              "border-emerald-500/40 bg-emerald-500/15 text-emerald-200";
            statusLabel = "Studied";
          } else if (day.isToday) {
            cellClasses =
              "border-sky-400/70 bg-sky-500/10 text-sky-200";
            statusLabel = "Today";
          } else if (!day.isFuture) {
            cellClasses =
              "border-slate-800/80 bg-slate-950/40 text-slate-500";
            statusLabel = "Missed";
          }

          return (
            <div
              key={day.dateKey}
              className={`rounded-xl border px-2 py-3 flex flex-col items-center justify-center gap-1.5 text-center ${cellClasses}`}
            >
              <span className="text-[11px] font-medium">
                {day.shortDay}
              </span>
              <div
                className={`w-7 h-7 rounded-lg flex items-center justify-center font-mono text-xs tabular-nums ${
                  day.studied
                    ? "bg-emerald-500 text-slate-950 font-bold"
                    : day.isToday
                    ? "bg-sky-500/20 text-sky-300 font-semibold"
                    : "bg-slate-900 text-slate-400"
                }`}
              >
                {day.studied ? <Check className="w-4 h-4" /> : day.dayNumber}
              </div>
              <span className="text-[10px] opacity-85 hidden sm:inline">
                {statusLabel}
              </span>
            </div>
          );
        })}
      </div>

      <p className="text-xs text-slate-300 leading-relaxed">
        {statusMessage}
      </p>
    </section>
  );
}
