import { useMemo } from "react";
import { Activity, Flame, ShieldAlert, Tags, TrendingDown } from "lucide-react";
import type { AccountTrade } from "@/lib/journal/accountAnalytics";
import { closedTradeDrawdown, riskRewardSummary, tagPerformance, tradeStreaks } from "@/lib/journal/tradingInsights";

const money = (value: number, currency: string) => new Intl.NumberFormat(undefined, { style: "currency", currency, maximumFractionDigits: 2 }).format(value);

export default function BehaviorInsights({ trades, currency, readOnly = false }: { trades: AccountTrade[]; currency: string; readOnly?: boolean }) {
  const streaks = useMemo(() => tradeStreaks(trades), [trades]);
  const drawdown = useMemo(() => closedTradeDrawdown(trades), [trades]);
  const risk = useMemo(() => riskRewardSummary(trades), [trades]);
  const tags = useMemo(() => tagPerformance(trades), [trades]);
  const advice = useMemo(() => {
    const tips: string[] = [];
    if (streaks.current?.kind === "loss" && streaks.current.length >= 3) tips.push(`You are on a ${streaks.current.length}-trade losing streak. Review the last trades and consider pausing rather than increasing risk to recover.`);
    if (streaks.longestLosses >= 3) tips.push(`Your longest losing streak is ${streaks.longestLosses}. Prepare a written rule for when to stop and review during future streaks.`);
    if (!readOnly && risk.missingOrInvalidStops > 0) tips.push(`${risk.missingOrInvalidStops} trades lack a valid stop on the correct side of entry, so price R cannot be measured for them.`);
    if (!readOnly && risk.averagePlannedRatio != null && risk.averagePlannedRatio < 1) tips.push("Planned targets average less than 1R. Check whether the potential reward justifies the initial price risk.");
    if (!readOnly && risk.averageRealisedR != null && risk.averageRealisedR < 0) tips.push("Average realised price R is negative. Review stop placement and exits separately from account-currency P&L.");
    if (!tips.length) tips.push("Keep tags, stops and targets complete so your review can separate a good process from a lucky result.");
    return tips.slice(0, 3);
  }, [streaks, risk, readOnly]);
  if (!trades.length) return null;
  const current = streaks.current ? `${streaks.current.length} ${streaks.current.kind}${streaks.current.length === 1 ? "" : "s"}` : "—";
  return <section className="modern-surface rounded-2xl p-4 sm:p-6" aria-label="Risk and behavior insights">
    <div className="flex items-center gap-2"><Activity className="h-5 w-5 text-primary" /><div><h2 className="font-semibold text-foreground">Risk and behavior insights</h2><p className="mt-1 text-xs text-muted-foreground">Automatic review of the trades in your current filters</p></div></div>
    <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-5">
      <div className="rounded-xl border border-border bg-background/40 p-4"><Flame className="h-4 w-4 text-primary" /><p className="mt-2 text-xs text-muted-foreground">Current streak</p><p className="mt-1 font-number text-lg capitalize text-foreground">{current}</p></div>
      <div className="rounded-xl border border-border bg-background/40 p-4"><p className="text-xs text-muted-foreground">Longest win streak</p><p className="mt-1 font-number text-lg text-success">{streaks.longestWins}</p><p className="mt-1 text-xs text-muted-foreground">Longest losses · {streaks.longestLosses}</p></div>
      <div className="rounded-xl border border-border bg-background/40 p-4"><TrendingDown className="h-4 w-4 text-warning" /><p className="mt-2 text-xs text-muted-foreground">Closed-trade drawdown</p><p className="mt-1 font-number text-lg text-foreground">{money(drawdown.maxDrawdown, currency)}</p><p className="mt-1 text-[11px] text-muted-foreground">P&amp;L peak-to-trough, not account equity</p></div>
      <div className="rounded-xl border border-border bg-background/40 p-4"><p className="text-xs text-muted-foreground">Average realised R</p><p className="mt-1 font-number text-lg text-foreground">{risk.averageRealisedR == null ? "—" : `${risk.averageRealisedR.toFixed(2)}R`}</p><p className="mt-1 text-[11px] text-muted-foreground">{readOnly ? "Stops hidden in shared reports" : "Price move ÷ initial stop distance"}</p></div>
      <div className="rounded-xl border border-border bg-background/40 p-4"><p className="text-xs text-muted-foreground">Average planned R:R</p><p className="mt-1 font-number text-lg text-foreground">{risk.averagePlannedRatio == null ? "—" : `1 : ${risk.averagePlannedRatio.toFixed(2)}`}</p><p className="mt-1 text-[11px] text-muted-foreground">{readOnly ? "Targets hidden in shared reports" : `${risk.plannedTargets} valid stop/target plans`}</p></div>
    </div>
    <div className="mt-4 grid gap-4 lg:grid-cols-2">
      <div className="rounded-xl border border-warning/30 bg-warning/[0.06] p-4"><div className="flex items-center gap-2"><ShieldAlert className="h-4 w-4 text-warning" /><h3 className="text-sm font-semibold text-foreground">What to review next</h3></div><ul className="mt-3 space-y-2">{advice.map(tip => <li key={tip} className="text-sm leading-relaxed text-muted-foreground">• {tip}</li>)}</ul></div>
      <div className="rounded-xl border border-border bg-background/40 p-4"><div className="flex items-center gap-2"><Tags className="h-4 w-4 text-primary" /><h3 className="text-sm font-semibold text-foreground">Custom tag scorecard</h3></div>{tags.length ? <div className="mt-3 space-y-2">{tags.slice(0, 6).map(tag => <div key={tag.key} className="flex items-center justify-between gap-3 text-sm"><div><p className="font-medium text-foreground">{tag.key}</p><p className="text-[11px] text-muted-foreground">{tag.trades} trades · {tag.winRate.toFixed(0)}% wins</p></div><span className={`font-number ${tag.net > 0 ? "text-success" : tag.net < 0 ? "text-destructive" : "text-foreground"}`}>{money(tag.net, currency)}</span></div>)}</div> : <p className="mt-3 text-sm leading-relaxed text-muted-foreground">No custom tags in this view.{readOnly ? "" : " Open any trade below to add tags such as Followed plan, Breakout or News trade."}</p>}</div>
    </div>
    <p className="mt-4 text-xs leading-relaxed text-muted-foreground">R uses price distances only; commission and swap remain in currency P&amp;L and are not converted into R. Break-even trades reset win/loss streaks. These diagnostics describe history and do not predict future results.</p>
  </section>;
}
