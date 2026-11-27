export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function addDays(date: Date, delta: number): Date {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + delta);
  return copy;
}

export interface WeekDayStatus {
  dateKey: string;
  shortDay: string;
  dayNumber: number;
  studied: boolean;
  isToday: boolean;
  isFuture: boolean;
}

export function getCurrentWeekDays(
  studyDays: string[],
  now: Date = new Date()
): WeekDayStatus[] {
  const studiedSet = new Set(studyDays);
  const todayKey = getLocalDateKey(now);
  // Monday-start week (Mon=0 .. Sun=6)
  const jsDay = now.getDay();
  const mondayOffset = jsDay === 0 ? -6 : 1 - jsDay;
  const monday = addDays(now, mondayOffset);

  const labels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  return labels.map((shortDay, index) => {
    const d = addDays(monday, index);
    const dateKey = getLocalDateKey(d);
    return {
      dateKey,
      shortDay,
      dayNumber: d.getDate(),
      studied: studiedSet.has(dateKey),
      isToday: dateKey === todayKey,
      isFuture: dateKey > todayKey,
    };
  });
}

export function calculateActiveStreak(
  studyDays: string[],
  now: Date = new Date()
): { currentStreak: number; studiedToday: boolean } {
  const studiedSet = new Set(studyDays);
  const todayKey = getLocalDateKey(now);
  const yesterdayKey = getLocalDateKey(addDays(now, -1));
  const studiedToday = studiedSet.has(todayKey);

  // Streak is active if user studied today OR yesterday (pending today)
  let cursor: Date | null = null;
  if (studiedToday) {
    cursor = now;
  } else if (studiedSet.has(yesterdayKey)) {
    cursor = addDays(now, -1);
  }

  if (!cursor) {
    return { currentStreak: 0, studiedToday: false };
  }

  let count = 0;
  while (studiedSet.has(getLocalDateKey(cursor))) {
    count++;
    cursor = addDays(cursor, -1);
  }

  return { currentStreak: count, studiedToday };
}

export function getStreakBonusAmount(streakLength: number): number {
  if (streakLength < 2) return 0;
  return Math.min(25, streakLength * 5);
}
