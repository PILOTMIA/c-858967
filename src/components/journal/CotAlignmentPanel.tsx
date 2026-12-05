import { useMemo } from "react";
import { ArrowDownRight, ArrowUpRight, BarChart3, CircleAlert, Loader2, Scale } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useCOTHistory } from "@/hooks/useCOTHistory";
import { summarizeCotAlignment } from "@/lib/journal/cotAlignment";
import type { AccountTrade } from "@/lib/journal/accountAnalytics";

const money = (value: number, currency: string) => new Intl.NumberFormat(undefined, { style: "currency", currency, maximumFractionDigits: 2 }).format(value);
const rate = (value: number | null) => value == null ? "—" : `${value.toFixed(1)}%`;

export default function CotAlignmentPanel({ trades, currency }: { trades: AccountTrade[]; currency: string }) {
  const { data: history, isLoading, error } = useCOTHistory();
  const summary = useMemo(() => summarizeCotAlignment(trades, history ?? []), [trades, history]);
  const latestReport = summary.reviews.map(row => row.reportDate).sort().at(-1);
  return <section className="modern-surface rounded-2xl p-4 sm:p-6" aria-label="COT trade alignment">
    <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
      <div><div className="flex items-center gap-2"><Scale className="h-5 w-5 text-primary" /><h2 className="font-semibold text-foreground">How your trades stack up against COT</h2></div><p className="mt-1 max-w-2xl text-xs leading-relaxed text-muted-foreground">Each entry is compared with the most recent shared CFTC report available by the following Saturday. No future reports are used.</p></div>
      {latestReport && <Badge variant="outline">Latest matched report · {new Date(`${latestReport}T00:00:00Z`).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })}</Badge>}
    </div>
    {isLoading ? <div className="flex items-center justify-center gap-2 py-14 text-sm text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin text-primary" />Loading stored COT history…</div> : error ? <div className="mt-5 rounded-xl border border-warning/40 bg-warning/10 p-4 text-sm text-foreground">COT comparison is unavailable because the shared report history could not be loaded. Your trade analytics remain available.</div> : !summary.reviews.length ? <div className="mt-5 rounded-xl border border-dashed border-border bg-background/40 px-5 py-10 text-center"><BarChart3 className="mx-auto h-7 w-7 text-muted-foreground" /><p className="mt-3 text-sm font-semibold text-foreground">No COT-matched trades in this view</p><p className="mx-auto mt-1 max-w-xl text-xs leading-relaxed text-muted-foreground">Supported forex, gold, silver, Bitcoin and selected index/oil symbols need stored reports old enough to have been available at entry. Unsupported or newer trades stay excluded.</p></div> : <>
      <div className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
        <div className="rounded-xl border border-primary/25 bg-primary/[0.06] p-5">
          <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">COT alignment score</p><p className="mt-2 font-number text-5xl text-foreground">{summary.score}<span className="text-xl text-muted-foreground">/100</span></p></div><Badge variant="secondary" className="text-sm">{summary.style}</Badge></div>
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-secondary"><div className="h-full rounded-full bg-primary" style={{ width: `${summary.score}%` }} /></div>
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">60% aligned-trade frequency + 40% aligned-trade win rate. This describes trading behavior in your filtered history; it does not prove retail or institutional status, skill, or future performance.</p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {(["aligned", "opposed"] as const).map(key => { const group = summary[key]; return <div key={key} className={`rounded-xl border p-4 ${key === "aligned" ? "border-success/30 bg-success/[0.06]" : "border-warning/30 bg-warning/[0.06]"}`}><div className="flex items-center gap-2">{key === "aligned" ? <ArrowUpRight className="h-4 w-4 text-success" /> : <ArrowDownRight className="h-4 w-4 text-warning" />}<p className="text-sm font-semibold capitalize text-foreground">{key} with COT</p></div><p className="mt-3 font-number text-2xl text-foreground">{rate(group.winRate)}</p><p className="text-xs text-muted-foreground">win rate · {group.trades} trades</p><p className={`mt-2 font-number text-sm ${group.net > 0 ? "text-success" : group.net < 0 ? "text-destructive" : "text-foreground"}`}>{money(group.net, currency)}</p><p className="text-[11px] text-muted-foreground">Net after costs</p></div>; })}
        </div>
      </div>
      <div className="mt-4 rounded-xl border border-border bg-background/40 p-4"><h3 className="text-sm font-semibold text-foreground">Your next improvement</h3><ul className="mt-2 space-y-2">{summary.tips.map(tip => <li key={tip} className="flex items-start gap-2 text-sm leading-relaxed text-muted-foreground"><CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-primary" />{tip}</li>)}</ul></div>
      <div className="mt-5"><div className="flex items-center justify-between gap-3"><h3 className="text-sm font-semibold text-foreground">Market ranking</h3><span className="text-xs text-muted-foreground">{summary.reviews.length} matched · {summary.unmatched} excluded</span></div><div className="mt-3 space-y-2">{summary.bySymbol.slice(0, 8).map((row, index) => <div key={row.symbol} className="grid grid-cols-[minmax(90px,1fr)_auto] items-center gap-3 rounded-lg border border-border/70 bg-background/35 p-3 sm:grid-cols-[28px_minmax(90px,0.7fr)_minmax(120px,1.5fr)_auto]"><span className="hidden font-number text-xs text-muted-foreground sm:block">#{index + 1}</span><div><p className="text-sm font-semibold text-foreground">{row.symbol}</p><p className="text-[11px] text-muted-foreground">{row.trades} trades{row.trades < 5 ? " · Small sample" : ""}</p></div><div className="hidden h-2 overflow-hidden rounded-full bg-secondary sm:block"><div className="h-full rounded-full bg-primary" style={{ width: `${row.score ?? 0}%` }} /></div><div className="text-right"><p className="font-number text-sm text-foreground">{row.score}/100</p><p className="text-[11px] text-muted-foreground">{row.aligned.trades} aligned · {row.opposed.trades} opposed</p></div></div>)}</div></div>
    </>}
    <p className="mt-4 border-t border-border/60 pt-3 text-xs leading-relaxed text-muted-foreground">Source: shared stored CFTC Commitments of Traders history. Alignment compares trade direction with net speculative positioning; it does not validate entry timing or imply that institutional positioning caused a trade’s result.</p>
  </section>;
}
