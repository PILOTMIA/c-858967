import { useMemo, useState } from "react";
import { Compass, ShieldCheck, Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import type { AccountTrade } from "@/lib/journal/accountAnalytics";
import { improvementLotSize, improvementPlan, MIN_PLAN_TRADES } from "@/lib/journal/improvementPlan";

export default function ImprovementPlan({ trades, currency, timeZone }: { trades: AccountTrade[]; currency: string; timeZone: string }) {
  const plan = useMemo(() => improvementPlan(trades, timeZone), [trades, timeZone]);
  const [timeframe, setTimeframe] = useState("");
  const [risk, setRisk] = useState("0.5");
  const [balance, setBalance] = useState("");
  const [stop, setStop] = useState("");
  const [pipCost, setPipCost] = useState("");
  const [step, setStep] = useState("0.01");
  const [minimum, setMinimum] = useState("0.01");
  const [fees, setFees] = useState("0");
  const money = (v: number) => new Intl.NumberFormat(undefined, { style: "currency", currency }).format(v);
  let size: ReturnType<typeof improvementLotSize> | null = null;
  let error = "";
  if (balance && stop && pipCost) {
    try { size = improvementLotSize(Number(balance), Number(risk), Number(stop), Number(pipCost), Number(step), Number(minimum), Number(fees)); }
    catch { error = "Check the balance, stop, pip cost and broker limits; they must be positive. Costs cannot be negative."; }
  }
  const best = plan.best;
  return <section className="border-y border-border py-6 sm:py-8" aria-label="Your improvement plan">
    <div className="flex items-start gap-3"><Compass className="mt-1 h-5 w-5 shrink-0 text-primary" /><div><h2 className="text-xl font-semibold text-foreground">Your improvement plan</h2><p className="mt-1 text-sm text-muted-foreground">Build on what works. Repair what does not.</p></div></div>
    <div className="mt-4 flex flex-wrap gap-2"><Badge variant="outline">{plan.valid} valid trades in current filters</Badge><Badge variant="secondary">{plan.mode === "build" ? "Promising pattern · exploratory" : plan.mode === "repair" ? "Recovery practice · no profitable pattern" : "Building evidence"}</Badge>{plan.omitted > 0 && <Badge variant="outline">{plan.omitted} invalid records excluded</Badge>}</div>
    {!best ? <p className="mt-5 text-sm leading-relaxed text-foreground">No market, direction and tag combination has {MIN_PLAN_TRADES} valid trades yet. Record consistent setup tags and stops, then compare results. No strategy, timeframe or pip target can be established from this sample.</p> : <>
      <div className="mt-5 grid gap-5 md:grid-cols-2">
        <div><h3 className="flex items-center gap-2 font-semibold text-foreground"><ShieldCheck className="h-4 w-4 text-success" />{plan.mode === "build" ? "Strength to investigate" : "Least-loss pattern to study"}</h3><p className="mt-2 break-words font-medium text-foreground">{best.key}</p><p className="mt-1 text-sm text-muted-foreground">{best.trades} trades · {best.winRate.toFixed(0)}% wins · {money(best.expectancy)} average net per trade</p><p className="mt-2 text-sm leading-relaxed text-muted-foreground">{best.medianR == null ? "No valid stop-based R evidence." : `Median realised price R: ${best.medianR.toFixed(2)}R from ${best.stops} valid stops.`} {plan.mode === "build" ? "Repeat the documented setup in practice, not larger position sizes." : "This combination still lost money. Study it in replay or a demo account; it is not a live-trading recommendation."}</p></div>
        <div><h3 className="font-semibold text-foreground">Weak spot to repair</h3>{plan.worst ? <><p className="mt-2 break-words font-medium text-foreground">{plan.worst.key}</p><p className="mt-1 text-sm text-muted-foreground">{plan.worst.trades} trades · {money(plan.worst.expectancy)} average net per trade</p><p className="mt-2 text-sm leading-relaxed text-muted-foreground">Compare entry confirmation, stop placement and rule compliance with your stronger group. Change one rule in practice and track whether it helps.</p></> : <p className="mt-2 text-sm text-muted-foreground">Only one combination meets the comparison threshold. Do not label other trades weak from too little evidence.</p>}</div>
      </div>
      <div className="mt-6 grid gap-5 md:grid-cols-3">
        <div><h3 className="text-sm font-semibold text-foreground">Strategy experiment</h3><p className="mt-2 text-sm leading-relaxed text-muted-foreground">Use {best.key}. Write the entry trigger, invalidation and exit rule before entry. Record “Followed plan” or “Rule broken” afterward. A tag is not proof of a setup; compare price R as well as money to avoid mistaking bigger lots for better skill.</p></div>
        <div><h3 className="text-sm font-semibold text-foreground">Timing from this same group</h3><p className="mt-2 text-sm leading-relaxed text-muted-foreground">Holding window: {plan.hold ? `${plan.hold.key} (${plan.hold.trades} trades)` : "insufficient evidence"}.<br />Session: {plan.session ? `${plan.session.key} (${plan.session.trades} trades)` : "insufficient evidence"}.<br />Entry hour: {plan.hour ? `${plan.hour.key} ${timeZone} (${plan.hour.trades} trades)` : "insufficient evidence"}.</p><p className="mt-2 text-xs text-muted-foreground">Historical comparisons, not required exit times. Sessions can overlap; holidays are not modeled.</p></div>
        <div><h3 className="flex items-center gap-2 text-sm font-semibold text-foreground"><Target className="h-4 w-4 text-primary" />Historical pip context</h3>{plan.pips ? <><p className="mt-2 text-sm text-foreground">{plan.pips.medianWinningMove == null ? "No profitable positive-price moves to measure." : `Median winning move: ${plan.pips.medianWinningMove.toFixed(1)} pips (${plan.pips.winners} trades).`}</p><p className="mt-2 text-sm text-muted-foreground">{plan.pips.medianStop == null ? "No valid stops." : `Median recorded stop: ${plan.pips.medianStop.toFixed(1)} pips (${plan.pips.stops} trades).`} {plan.pips.symbol}: one pip = {plan.pips.pipSize} price units.</p></> : <p className="mt-2 text-sm text-muted-foreground">Pip convention is unavailable for this broker symbol. No pip estimate is invented.</p>}<p className="mt-2 text-xs leading-relaxed text-muted-foreground">Winning exits are observed history, not pips you can expect to collect. No current target or stop price is generated.</p></div>
      </div>
    </>}
    <div className="mt-6 border-t border-border pt-5"><h3 className="font-semibold text-foreground">Practice timeframe</h3><p className="mt-1 text-sm text-muted-foreground">Imported executions do not identify the chart timeframe. Choose one to test; holding time cannot establish it.</p><div className="mt-3 flex flex-wrap gap-2">{["M5", "M15", "M30", "H1", "H4", "D1"].map(value => <Button key={value} variant={timeframe === value ? "default" : "outline"} size="sm" aria-pressed={timeframe === value} onClick={() => setTimeframe(value)}>{value}</Button>)}</div>{timeframe && <p className="mt-3 text-sm text-foreground">Practice on {timeframe}; tag reviews “Timeframe {timeframe}” to build evidence for future comparisons.</p>}</div>
    <div className="mt-6 border-t border-border pt-5"><h3 className="font-semibold text-foreground">Risk-based lot estimate · {best?.rows[0]?.symbol ?? "your chosen market"}</h3><p className="mt-1 text-sm text-muted-foreground">Size from a chosen stop and risk budget, never from a desired profit. Confirm the pip convention and pip cost with your broker in {currency}.</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="text-sm text-foreground">Available balance ({currency})<Input aria-label="Plan balance" className="mt-2" type="number" min="0" value={balance} onChange={e => setBalance(e.target.value)} /></label>
        <label className="text-sm text-foreground">Risk per trade<div className="mt-2 flex flex-wrap gap-1">{["0.25", "0.5", "1"].map(value => <Button key={value} size="sm" variant={risk === value ? "default" : "outline"} aria-pressed={risk === value} onClick={() => setRisk(value)}>{value}%</Button>)}</div></label>
        <label className="text-sm text-foreground">Chosen stop (pips)<Input aria-label="Plan stop pips" className="mt-2" type="number" min="0" value={stop} onChange={e => setStop(e.target.value)} /></label>
        <label className="text-sm text-foreground">Pip cost per 1 lot ({currency})<Input aria-label="Plan pip cost" className="mt-2" type="number" min="0" value={pipCost} onChange={e => setPipCost(e.target.value)} /></label>
      </div>
      <details className="mt-4 text-sm text-muted-foreground"><summary className="cursor-pointer">Broker volume and costs</summary><div className="mt-3 grid gap-3 sm:grid-cols-3">{[{ label: "Lot step", value: step, set: setStep }, { label: "Minimum lot", value: minimum, set: setMinimum }, { label: `Fees per lot (${currency})`, value: fees, set: setFees }].map(field => <label key={field.label}>{field.label}<Input className="mt-1" type="number" value={field.value} onChange={e => field.set(e.target.value)} /></label>)}</div></details>
      <div className="mt-4 rounded-lg border border-border bg-secondary/30 p-4" aria-live="polite">{error ? <p className="text-sm text-destructive">{error}</p> : size ? <><p className="font-number text-xl font-semibold text-foreground">{size.lots ? `${size.lots} lots` : "No trade · below broker minimum"}</p><p className="mt-1 text-sm text-muted-foreground">Modeled stop cost: {money(size.riskAtStop)} · budget: {money(Number(balance) * Number(risk) / 100)}</p></> : <p className="text-sm text-muted-foreground">Enter your balance, stop and broker pip cost to calculate an estimate.</p>}</div>
      <p className="mt-3 text-xs leading-relaxed text-muted-foreground">The initial 0.5% risk and 0.01 lot settings are editable modeling assumptions, not personalized recommendations. Broker maximum volume, spread, gaps and slippage may change actual loss; use current pip costs. Recheck sizing if market, stop, balance or currency changes.</p>
    </div>
    <p className="mt-5 text-xs leading-relaxed text-muted-foreground">Exploratory history, not a proven edge: at least {MIN_PLAN_TRADES} trades per comparison, ranked by average net after commission and swap. Tags may overlap. Small samples, unequal lots and selecting the best historical group can mislead. Validate separately in replay/demo without increasing risk. COT describes positioning, not an entry or a timeframe signal.</p>
  </section>;
}