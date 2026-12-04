import { Award, Check, LockKeyhole, Sparkles, Trophy } from "lucide-react";
import type { JournalAchievement } from "@/lib/journal/progress";
import { journalProgress } from "@/lib/journal/progress";

function AchievementIcon({ achievement }: { achievement: JournalAchievement }) {
  if (!achievement.unlocked) return <LockKeyhole className="h-4 w-4 text-muted-foreground" />;
  if (achievement.id === "first") return <Sparkles className="h-4 w-4 text-primary" />;
  return <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />;
}

export default function JournalJourney({ progress }: { progress: ReturnType<typeof journalProgress> }) {
  return (
    <section className="mt-5 overflow-hidden rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/10 via-card to-accent/10 p-4 shadow-sm sm:p-5" aria-labelledby="journal-journey-title">
      <div className="grid gap-5 lg:grid-cols-[1fr_280px] lg:items-center">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary"><Trophy className="h-5 w-5" /></div>
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.16em] text-primary">Journal journey</p>
            <h2 id="journal-journey-title" className="mt-1 text-xl font-semibold text-foreground">Level {progress.level} · {progress.levelName}</h2>
            <p className="mt-1 text-sm text-muted-foreground"><strong className="font-semibold text-foreground">{progress.xp.toLocaleString()} Learning XP</strong> earned for reviewing and reflecting—not for wins, losses, or placing more trades.</p>
          </div>
        </div>
        <div>
          <div className="mb-2 flex items-center justify-between gap-3 text-xs">
            <span className="font-medium text-foreground">{progress.nextLevelName ? `Next: ${progress.nextLevelName}` : "Highest level reached"}</span>
            <span className="text-muted-foreground">{progress.nextLevelName ? `${progress.xpToNextLevel} XP to go` : "Mastered"}</span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label="Progress to the next journal level" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress.levelProgress}>
            <div className="h-full rounded-full bg-primary transition-all duration-500" style={{ width: `${progress.levelProgress}%` }} />
          </div>
        </div>
      </div>
      <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        {progress.achievements.map(achievement => (
          <div key={achievement.id} className={`rounded-xl border p-3 ${achievement.unlocked ? "border-primary/25 bg-background/70" : "border-border/60 bg-background/35"}`}>
            <div className="flex items-center gap-2"><AchievementIcon achievement={achievement} /><span className={`text-xs font-semibold ${achievement.unlocked ? "text-foreground" : "text-muted-foreground"}`}>{achievement.title}</span></div>
            <p className="mt-2 text-[11px] leading-4 text-muted-foreground">{achievement.description}</p>
          </div>
        ))}
      </div>
      <p className="mt-4 flex items-center gap-2 text-xs text-muted-foreground"><Award className="h-3.5 w-3.5 text-primary" />{progress.nextAchievement ? `Next milestone: ${progress.nextAchievement.description}.` : "Every milestone unlocked. Keep reviewing with intention."}</p>
    </section>
  );
}
