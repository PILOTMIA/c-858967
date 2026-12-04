import type { JournalTrade } from "@/lib/journal/records";

export type ProgressTrade = Pick<JournalTrade, "archived" | "isSample" | "notes" | "direction" | "entry" | "stopLoss" | "takeProfit">;

export const LEARNING_XP = {
  realReview: 100,
  sampleReview: 25,
  meaningfulNote: 20,
  completePlan: 20,
} as const;

export const JOURNAL_LEVELS = [
  { name: "Observer", minXp: 0 },
  { name: "Recorder", minXp: 150 },
  { name: "Analyst", minXp: 400 },
  { name: "Strategist", minXp: 800 },
  { name: "Journal Master", minXp: 1400 },
] as const;

export interface JournalAchievement {
  id: "first" | "practice" | "risk" | "reflection" | "consistency";
  title: string;
  description: string;
  unlocked: boolean;
}

const meaningfulNote = (notes: string) => notes.trim().length >= 20;
const completePlan = (trade: ProgressTrade) =>
  trade.direction !== "unknown" && [trade.entry, trade.stopLoss, trade.takeProfit].every(value => typeof value === "number" && Number.isFinite(value) && value > 0);

export function tradeLearningXp(trade: ProgressTrade): number {
  if (trade.archived) return 0;
  let xp = trade.isSample ? LEARNING_XP.sampleReview : LEARNING_XP.realReview;
  if (meaningfulNote(trade.notes)) xp += LEARNING_XP.meaningfulNote;
  if (!trade.isSample && completePlan(trade)) xp += LEARNING_XP.completePlan;
  return xp;
}

export function journalProgress(trades: ProgressTrade[]) {
  const active = trades.filter(trade => !trade.archived);
  const real = active.filter(trade => !trade.isSample);
  const samples = active.filter(trade => trade.isSample);
  const xp = active.reduce((sum, trade) => sum + tradeLearningXp(trade), 0);
  const levelIndex = JOURNAL_LEVELS.reduce((current, level, index) => xp >= level.minXp ? index : current, 0);
  const level = JOURNAL_LEVELS[levelIndex];
  const nextLevel = JOURNAL_LEVELS[levelIndex + 1] ?? null;
  const levelSpan = nextLevel ? nextLevel.minXp - level.minXp : 1;
  const levelProgress = nextLevel ? Math.min(100, Math.round(((xp - level.minXp) / levelSpan) * 100)) : 100;
  const completePlans = real.filter(completePlan).length;
  const reflectiveNotes = active.filter(trade => meaningfulNote(trade.notes)).length;
  const achievements: JournalAchievement[] = [
    { id: "first", title: "First Step", description: "Save your first real review", unlocked: real.length >= 1 },
    { id: "practice", title: "Practice Run", description: "Save the prepared sample", unlocked: samples.length >= 1 },
    { id: "risk", title: "Risk Aware", description: "Complete 3 trade plans", unlocked: completePlans >= 3 },
    { id: "reflection", title: "Deep Reflector", description: "Write 3 meaningful notes", unlocked: reflectiveNotes >= 3 },
    { id: "consistency", title: "Consistency Club", description: "Save 5 real reviews", unlocked: real.length >= 5 },
  ];
  return {
    xp,
    level: levelIndex + 1,
    levelName: level.name,
    levelProgress,
    nextLevelName: nextLevel?.name ?? null,
    nextLevelXp: nextLevel?.minXp ?? null,
    xpToNextLevel: nextLevel ? Math.max(0, nextLevel.minXp - xp) : 0,
    realReviews: real.length,
    samples: samples.length,
    achievements,
    nextAchievement: achievements.find(achievement => !achievement.unlocked) ?? null,
  };
}
