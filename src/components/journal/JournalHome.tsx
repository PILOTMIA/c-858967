import { ArrowRight, BarChart3, BookOpen, CheckCircle2, ClipboardCheck, LineChart, Plus, Route, ScanLine } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { nextJournalStep, type JournalView } from "@/lib/journal/journalFlow";

type WorkspaceView = Exclude<JournalView, "home">;

const nextStepCopy: Record<WorkspaceView, { eyebrow: string; title: string; description: string; action: string }> = {
  review: {
    eyebrow: "A good place to start",
    title: "Review your first chart",
    description: "Paste a screenshot, choose the market and direction, then save the lesson. AI is optional.",
    action: "Start a chart review",
  },
  journal: {
    eyebrow: "Your reviews are ready",
    title: "Revisit a saved lesson",
    description: "Open a previous review while your account and roadmap status loads.",
    action: "Open saved reviews",
  },
  accounts: {
    eyebrow: "Recommended next step",
    title: "See what your results reveal",
    description: "Connect MT4 or MT5, or import a CSV, to explore performance, timing and COT alignment.",
    action: "Open account results",
  },
  compounding: {
    eyebrow: "Recommended next step",
    title: "Build your 60-session roadmap",
    description: "Choose your own assumptions, estimate position size and record actual balances separately.",
    action: "Create my roadmap",
  },
};

export default function JournalHome({ activeCount, accountCount, hasRoadmap, onNavigate }: {
  activeCount: number;
  accountCount: number | null;
  hasRoadmap: boolean | null;
  onNavigate: (view: WorkspaceView) => void;
}) {
  const nextView = nextJournalStep({ reviewCount: activeCount, accountCount, hasRoadmap });
  const next = nextStepCopy[nextView];
  const cards: Array<{
    view: WorkspaceView;
    number: string;
    icon: typeof ScanLine;
    title: string;
    description: string;
    action: string;
    status: string;
  }> = [
    {
      view: "review",
      number: "01",
      icon: ScanLine,
      title: "Review a chart",
      description: "Record your idea, setup, levels and lesson. Paste an image or enter everything manually.",
      action: "New chart review",
      status: activeCount ? `${activeCount} saved ${activeCount === 1 ? "review" : "reviews"}` : "No reviews yet",
    },
    {
      view: "accounts",
      number: "02",
      icon: BarChart3,
      title: "Understand your results",
      description: "Bring in MT4 or MT5 history for performance, trade notes, improvement ideas and COT context.",
      action: accountCount ? "View account results" : "Connect an account",
      status: accountCount === null ? "Checking accounts…" : accountCount ? `${accountCount} connected ${accountCount === 1 ? "account" : "accounts"}` : "No account connected",
    },
    {
      view: "compounding",
      number: "03",
      icon: Route,
      title: "Follow your roadmap",
      description: "Set a hypothetical growth plan, check balance-based lot estimates and record each real session.",
      action: hasRoadmap ? "Continue roadmap" : "Build a roadmap",
      status: hasRoadmap === null ? "Checking roadmap…" : hasRoadmap ? "Private plan saved" : "No roadmap yet",
    },
  ];

  return (
    <div className="mt-6 space-y-6">
      <section className="modern-surface relative overflow-hidden rounded-2xl p-5 sm:p-7" aria-labelledby="journal-next-step">
        <div className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-primary/10 blur-3xl" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">{next.eyebrow}</p>
            <h2 id="journal-next-step" className="mt-2 text-2xl font-semibold tracking-tight text-foreground">{next.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{next.description}</p>
          </div>
          <Button size="lg" className="shrink-0" onClick={() => onNavigate(nextView)}>
            {next.action}<ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </div>
      </section>

      <section aria-labelledby="journal-tools-heading">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Your workspace</p>
            <h2 id="journal-tools-heading" className="mt-1 text-xl font-semibold text-foreground">Choose one clear task</h2>
          </div>
          <p className="text-xs text-muted-foreground">You can move between tools without losing your saved records.</p>
        </div>
        <div className="grid gap-4 lg:grid-cols-3">
          {cards.map(card => {
            const Icon = card.icon;
            return (
              <article key={card.view} className="modern-surface flex min-w-0 flex-col rounded-2xl p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary"><Icon className="h-5 w-5" /></div>
                  <span className="font-number text-xs text-muted-foreground">{card.number}</span>
                </div>
                <h3 className="mt-5 text-lg font-semibold text-foreground">{card.title}</h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">{card.description}</p>
                <div className="mt-5 flex items-center gap-2 border-t border-border/70 pt-4 text-xs text-muted-foreground">
                  {card.status.includes("No ") ? <ClipboardCheck className="h-4 w-4 text-primary" /> : <CheckCircle2 className="h-4 w-4 text-primary" />}
                  {card.status}
                </div>
                <div className="mt-4 flex flex-col gap-2">
                  <Button className="w-full" variant={card.view === nextView ? "default" : "outline"} onClick={() => onNavigate(card.view)}>
                    {card.view === "review" ? <Plus className="mr-2 h-4 w-4" /> : <Icon className="mr-2 h-4 w-4" />}{card.action}
                  </Button>
                  {card.view === "review" && activeCount > 0 && (
                    <Button variant="ghost" size="sm" onClick={() => onNavigate("journal")}><BookOpen className="mr-2 h-4 w-4" />Browse saved reviews</Button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="grid gap-3 rounded-2xl border border-border/70 bg-background/40 p-4 sm:grid-cols-3" aria-label="How journal tools differ">
        <div className="flex items-start gap-3"><ScanLine className="mt-0.5 h-4 w-4 shrink-0 text-primary" /><p className="text-xs leading-relaxed text-muted-foreground"><strong className="block text-foreground">Chart reviews</strong>Your thinking and plans</p></div>
        <div className="flex items-start gap-3"><LineChart className="mt-0.5 h-4 w-4 shrink-0 text-primary" /><p className="text-xs leading-relaxed text-muted-foreground"><strong className="block text-foreground">Account results</strong>Your imported trading history</p></div>
        <div className="flex items-start gap-3"><Route className="mt-0.5 h-4 w-4 shrink-0 text-primary" /><p className="text-xs leading-relaxed text-muted-foreground"><strong className="block text-foreground">Compounding</strong>Hypothetical targets and actual check-ins</p></div>
      </section>
      <Badge variant="outline" className="w-fit border-border/70 text-muted-foreground">Private by default · Nothing here places trades</Badge>
    </div>
  );
}
