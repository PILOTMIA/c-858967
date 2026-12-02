import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useLatestCOT } from "@/hooks/useLatestCOT";
import { useMarketRhythm } from "@/hooks/useMarketRhythm";
import { goldFocusSetup, assessGoldSellThesis, type EvidenceStatus } from "@/lib/editorialSetup";
import { CheckCircle2, XCircle, CircleDashed, TrendingDown } from "lucide-react";

const LABELS = { cotNet: "Large-speculator positioning", cotFlow: "This week's COT flow", goldTrend: "Gold daily trend", dollar: "US dollar strength" };
const ICON: Record<EvidenceStatus, JSX.Element> = {
  supports: <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" aria-label="Supports" />,
  conflicts: <XCircle className="h-4 w-4 shrink-0 text-destructive" aria-label="Conflicts" />,
  unavailable: <CircleDashed className="h-4 w-4 shrink-0 text-muted-foreground" aria-label="Unavailable" />,
};

/** Author's current gold focus, checked against observed data. Never an automatic entry. */
export default function GoldFocusSetup() {
  const cot = useLatestCOT();
  const rhythm = useMarketRhythm();
  const xau = cot.data?.XAU;
  const gold = rhythm.data?.find(r => r.pair === "XAUUSD" && r.ok);
  const dxy = rhythm.data?.find(r => r.pair === "DXY" && r.ok);
  const evidence = assessGoldSellThesis(xau, gold, dxy);
  const supports = evidence.filter(e => e.status === "supports").length;
  const known = evidence.filter(e => e.status !== "unavailable").length;

  return <Card className="rounded-2xl border-primary/40 bg-card/80 p-5 sm:p-6" aria-labelledby="gold-focus-title">
    <div className="flex flex-wrap items-center gap-2">
      <TrendingDown className="h-5 w-5 text-primary" />
      <h3 id="gold-focus-title" className="text-lg font-semibold text-foreground">Focus market: Gold (XAUUSD) — selling rallies</h3>
      <Badge variant="outline" className="border-amber-500/50 text-amber-600 dark:text-amber-400">Editorial view · not confirmed</Badge>
    </div>
    <p className="mt-2 text-sm text-foreground">{goldFocusSetup.thesis}</p>
    <p className="mt-1 text-xs text-muted-foreground">
      {goldFocusSetup.attribution}, {goldFocusSetup.receivedOn}. The earlier USDCHF plan is closed — it failed as the dollar strengthened. No entry, stop or target levels were supplied, so none are shown.
    </p>

    <div className="mt-4 rounded-xl border border-border bg-background/60 p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h4 className="text-sm font-semibold text-foreground">Does the data agree?</h4>
        <span className="text-sm font-medium text-foreground">{known ? `${supports} of ${known} checks support the sell idea` : "Loading evidence…"}</span>
      </div>
      <ul className="mt-3 space-y-2">
        {evidence.map(e => <li key={e.id} className="flex gap-2 text-sm">
          {ICON[e.status]}
          <span><span className="font-medium text-foreground">{LABELS[e.id]}: </span><span className="text-muted-foreground">{e.detail}</span></span>
        </li>)}
      </ul>
    </div>

    <div className="mt-4 grid gap-3 sm:grid-cols-2 text-sm">
      <div className="rounded-xl border border-border p-3">
        <h4 className="font-semibold text-foreground">What a sell needs first</h4>
        <ul className="mt-1 list-disc pl-5 text-muted-foreground space-y-1">
          <li>A rally that stalls and is rejected on your own 4H or daily chart.</li>
          <li>A completed candle close back below that rally's low — not just a touch.</li>
          <li>Your own stop above the rally high, sized with the Compounding Planner's lot calculator.</li>
        </ul>
      </div>
      <div className="rounded-xl border border-border p-3">
        <h4 className="font-semibold text-foreground">When not to sell</h4>
        <ul className="mt-1 list-disc pl-5 text-muted-foreground space-y-1">
          <li>Gold is still making higher daily highs, or the dollar is turning lower.</li>
          <li>Within an hour of US CPI, jobs data or a Fed decision.</li>
          <li>Speculators stay heavily net long and keep adding — a squeeze higher is possible.</li>
        </ul>
      </div>
    </div>
    <p className="mt-3 text-xs text-muted-foreground">Sources: CFTC managed-money positions; daily gold futures and Dollar Index closes via Yahoo Finance. Daily data cannot confirm an intraday entry. Educational only, not financial advice.</p>
  </Card>;
}
