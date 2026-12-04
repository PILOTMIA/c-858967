import type { ChartDraft } from "@/lib/journal/chart";
import { Badge } from "@/components/ui/badge";
import { Check, ChevronDown, CircleHelp, Clock3, ScanSearch, X } from "lucide-react";

const statusText = { supported: "Supported", developing: "Developing", not_supported: "Not supported", insufficient_context: "Insufficient context" } as const;
const checkText = { met: "Met", pending: "Pending", not_met: "Not met", unclear: "Unclear" } as const;
const checkTone = {
  met: "border-success/30 bg-success/10 text-success",
  pending: "border-warning/30 bg-warning/10 text-warning",
  not_met: "border-destructive/30 bg-destructive/10 text-destructive",
  unclear: "border-border bg-secondary text-muted-foreground",
} as const;

function CheckIcon({ status }: { status: keyof typeof checkText }) {
  if (status === "met") return <Check className="h-3.5 w-3.5" />;
  if (status === "not_met") return <X className="h-3.5 w-3.5" />;
  if (status === "pending") return <Clock3 className="h-3.5 w-3.5" />;
  return <CircleHelp className="h-3.5 w-3.5" />;
}

export default function SetupReviewPanel({ draft, isSample }: { draft: ChartDraft; isSample: boolean }) {
  const [primary, ...alternatives] = draft.setupReviews ?? [];
  return (
    <section className="modern-surface rounded-2xl p-4 sm:p-6" aria-label="Setup review">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><ScanSearch className="h-5 w-5" /></div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Step 2</p>
            <h2 className="mt-0.5 text-lg text-foreground">Setup assessment</h2>
          </div>
        </div>
        <Badge variant="outline" className={isSample ? "border-primary/30 text-primary" : "text-muted-foreground"}>{isSample ? "Prepared sample · not live AI" : "AI draft · check before saving"}</Badge>
      </div>

      {!primary ? (
        <p className="mt-5 rounded-xl border border-border/70 bg-background/50 p-4 text-sm leading-relaxed text-foreground">{draft.summary}</p>
      ) : (
        <div className="mt-5 space-y-5">
          <div className="rounded-xl border border-border/70 bg-background/45 p-4">
            <div className="flex flex-wrap items-center gap-2">
              <strong className="mr-1 text-lg text-foreground">{primary.name}</strong>
              <Badge variant="secondary">Inferred setup bias: {primary.direction}</Badge>
              <Badge variant={primary.status === "supported" ? "default" : "outline"}>{statusText[primary.status]}</Badge>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-foreground">{primary.thesis}</p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">Evidence checklist</h3>
            <ul className="mt-3 space-y-2">
              {primary.checks.map((c, i) => (
                <li key={i} className="rounded-xl border border-border/60 bg-background/35 p-3">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
                    <span className={`inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${checkTone[c.status]}`}>
                      <CheckIcon status={c.status} /> {checkText[c.status]}
                    </span>
                    <div className="min-w-0 text-sm leading-relaxed">
                      <span className="font-semibold text-foreground">{c.criterion}</span>
                      {c.required && <span className="ml-2 text-xs font-normal text-muted-foreground">Required</span>}
                      <p className="mt-1 text-muted-foreground">{c.evidence}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <dl className="grid gap-3 text-sm lg:grid-cols-3">
            {[
              ["Confirmation", primary.confirmation],
              ["Invalidation", primary.invalidation],
              ["Takeaway", primary.lesson],
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl border border-border/60 bg-secondary/30 p-4">
                <dt className="text-[10px] font-semibold uppercase tracking-[0.14em] text-primary">{label}</dt>
                <dd className="mt-2 leading-relaxed text-foreground">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="rounded-lg bg-background/50 p-3 text-xs leading-relaxed text-muted-foreground">
            The inferred setup bias is a chart interpretation. It is separate from your actual trade direction and labelled levels, and is not a trade signal.
          </p>
        </div>
      )}

      {(draft.marketContext || alternatives.length > 0 || draft.missing.length > 0) && (
        <details className="group mt-4 rounded-xl border border-border/60 bg-background/30 text-sm">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4 font-semibold text-foreground">
            <span>More context{alternatives.length ? " and alternatives" : ""}</span>
            <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform group-open:rotate-180" />
          </summary>
          <div className="space-y-3 border-t border-border/60 p-4 leading-relaxed text-foreground">
            {draft.marketContext && <p><span className="font-semibold text-muted-foreground">Structure ({draft.marketContext.structure}): </span>{draft.marketContext.narrative}</p>}
            {draft.marketContext?.levels.map((l, i) => <p key={i} className="rounded-lg bg-card/60 p-3"><strong>{l.name}</strong> {l.value} <span className="text-muted-foreground">({l.basis}) — {l.significance}</span></p>)}
            {alternatives.map((a, i) => <p key={i} className="rounded-lg bg-card/60 p-3"><strong>Alternative: {a.name}</strong> · {a.direction} · {statusText[a.status]} — {a.thesis}</p>)}
            {draft.missing.length > 0 && <p className="rounded-lg border border-warning/20 bg-warning/[0.06] p-3"><span className="font-semibold text-warning">Not shown: </span><span className="text-muted-foreground">{draft.missing.join("; ")}</span></p>}
          </div>
        </details>
      )}
    </section>
  );
}
