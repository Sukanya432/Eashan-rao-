export interface DailyMotivation {
  dayIndex: number; // 0 = Sunday .. 6 = Saturday
  shortLabel: string;
  dayName: string;
  theme: string;
  quote: string;
  pepTalk: string;
  studyChallenge: string;
}

export const WEEKLY_MOTIVATION: DailyMotivation[] = [
  {
    dayIndex: 1,
    shortLabel: "Mon",
    dayName: "Monday",
    theme: "Fresh Momentum",
    quote: "Every expert was once staring at page one wondering where to start.",
    pepTalk:
      "Start small today—solve just one tricky question and let that first win carry your week.",
    studyChallenge: "Pick one worksheet problem you have been putting off.",
  },
  {
    dayIndex: 2,
    shortLabel: "Tue",
    dayName: "Tuesday",
    theme: "Curious Mind",
    quote: "Confusion is not a stop sign; it is the exact moment your brain starts growing.",
    pepTalk:
      "Ask the 'dumb' questions today! Every follow-up question turns fuzzy ideas into solid intuition.",
    studyChallenge: "Ask at least two 'why' questions on your next lesson.",
  },
  {
    dayIndex: 3,
    shortLabel: "Wed",
    dayName: "Wednesday",
    theme: "Midweek Spark",
    quote: "Small steady steps beat midnight cramming every single time.",
    pepTalk:
      "Halfway through the week! Fifteen focused minutes right now saves an hour of stress later.",
    studyChallenge: "Break one big textbook chapter into three tiny steps.",
  },
  {
    dayIndex: 4,
    shortLabel: "Thu",
    dayName: "Thursday",
    theme: "Level Up",
    quote: "Mistakes are just rough drafts on the way to mastery.",
    pepTalk:
      "Missed a practice question? Celebrate spotting the gap now instead of on test day.",
    studyChallenge: "Try a 5-question challenging quiz to test your instincts.",
  },
  {
    dayIndex: 5,
    shortLabel: "Fri",
    dayName: "Friday",
    theme: "Finish Strong",
    quote: "Future you is cheering for the focus you put in right now.",
    pepTalk:
      "Wrap up your week cleanly so your weekend feels lighter and completely earned.",
    studyChallenge: "Review one topic from earlier this week and lock it in.",
  },
  {
    dayIndex: 6,
    shortLabel: "Sat",
    dayName: "Saturday",
    theme: "Playful Discovery",
    quote: "Learning without pressure is where real creativity wakes up.",
    pepTalk:
      "Keep it light today—explore something interesting at your own pace, no rush.",
    studyChallenge: "Snap a photo of a curious diagram and explore how it works.",
  },
  {
    dayIndex: 0,
    shortLabel: "Sun",
    dayName: "Sunday",
    theme: "Calm Reset",
    quote: "A quiet 10-minute preview today turns Monday into a smooth runway.",
    pepTalk:
      "Take a breath, organize your notes, and set yourself up for an effortless start tomorrow.",
    studyChallenge: "Gather two study pages into one neat PDF for the week ahead.",
  },
];
