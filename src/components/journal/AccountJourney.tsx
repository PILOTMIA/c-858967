import { Award, Check, LockKeyhole, NotebookPen, Tags, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { AccountTrade } from "@/lib/journal/accountAnalytics";
import { accountJourney } from "@/lib/journal/dashboardJourney";

export default function AccountJourney({ trades, onReview }: { trades: AccountTrade[]; onReview: () => void }) {
  const progress = accountJourney(trades);
  return <section className="rounded-xl border border-border/70 bg-background/40 p-4" aria-label="Account learning quests">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3"><Trophy className="h-6 w-6 text-primary" /><div><h3 className="font-semibold text-foreground">Learning quest</h3><p className="text-xs text-muted-foreground">Reflection, not returns · {progress.completed} of 3 badges</p></div></div>
      <div className="flex items-center gap-3"><span className="font-number text-sm font-semibold text-primary">{progress.xp} / {progress.maxXp} XP</span><Button variant="outline" size="sm" disabled={!trades.length} onClick={onReview}><NotebookPen className="mr-2 h-4 w-4" />Review trades</Button></div>
    </div>
    <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label="Learning quest progress" aria-valuenow={progress.xp} aria-valuemin={0} aria-valuemax={progress.maxXp}><div className="h-full bg-primary transition-all duration-500 motion-reduce:transition-none" style={{ width: `${progress.xp / progress.maxXp * 100}%` }} /></div>
    <details className="mt-3">
      <summary className="cursor-pointer text-xs font-semibold text-muted-foreground">Show quest details</summary>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">{progress.quests.map((quest, index) => {
        const Icon = index === 0 ? NotebookPen : index === 1 ? Tags : Award;
        return <div key={quest.id} className={`flex items-start gap-3 rounded-lg border p-3 ${quest.done ? "border-success/40 bg-success/10" : "border-border bg-background"}`}><Icon className={`mt-0.5 h-5 w-5 shrink-0 ${quest.done ? "text-success" : "text-muted-foreground"}`} /><div className="min-w-0 flex-1"><p className="text-sm font-semibold text-foreground">{quest.title}</p><p className="mt-1 text-xs text-muted-foreground">{quest.task}</p><p className="mt-2 text-xs font-semibold text-primary">{quest.xp} XP · {quest.done ? "Unlocked" : "Not yet earned"}</p></div>{quest.done ? <Check className="h-4 w-4 shrink-0 text-success" /> : <LockKeyhole className="h-4 w-4 shrink-0 text-muted-foreground" />}</div>;
      })}</div>
      <p className="mt-3 text-xs text-muted-foreground">Based on saved notes and tags in this account view. Repeated imports, larger risks and more trades earn no extra quest XP.</p>
    </details>
  </section>;
}