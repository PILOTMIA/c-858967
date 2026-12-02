// Author-supplied scenario, not a quote feed or automatically confirmed signal.
export const usdchfEditorialSetup = {
  pair: "USDCHF",
  timeframe: "Daily",
  rejectionLevel: 0.8400,
  // Oct 21 update: rising daily channel, latest swing trendline broken near 0.8300,
  // first projected leg toward channel support near 0.8040.
  trendlineBreakLevel: 0.8300,
  channelSupport: 0.8040,
  channelRange: [0.7600, 0.8500],
  updatedOn: "2026-10-21",
  targets: [0.7900, 0.7600, 0.7400],
  attribution: "Men In Action LLC",
  receivedOn: "2026-10-19",
  confirmation: "UNVERIFIED",
} as const;

export const bitcoinEditorialSetup = {
  pair: "BTCUSD",
  timeframe: "2 weeks",
  firstObjective: 130000,
  finalTargetRange: [150000, 200000],
  invalidationLevel: 57750,
  pullbackLevel: null,
  attribution: "Men In Action LLC",
  receivedOn: "2026-10-19",
  confirmation: "UNVERIFIED",
} as const;

export const bitcoinPullbackSetup = {
  pair: "BTCUSD",
  timeframe: "2 days",
  fibonacciRange: [50, 61.8],
  retracementZone: [68000, 71000],
  objective: 130000,
  invalidationLevel: 57750,
  requiredConfirmations: ["BULLISH_REJECTION", "DESCENDING_TRENDLINE_BREAK"],
  confirmation: "UNVERIFIED",
} as const;
/** Plain-language position of a verified rate versus the author's illustrative USDCHF levels. */
export function describeUsdchfQuote(rate: number): string {
  const s = usdchfEditorialSetup;
  if (rate >= s.rejectionLevel) return `Above the ${s.rejectionLevel.toFixed(4)} rejection area — the bearish thesis is invalidated.`;
  if (rate >= s.trendlineBreakLevel) return `Above the illustrative ${s.trendlineBreakLevel.toFixed(4)} break level — the break is not in place.`;
  if (rate > s.channelSupport) return `Below the illustrative ${s.trendlineBreakLevel.toFixed(4)} break level, ${Math.round((rate - s.channelSupport) * 10000)} pips above channel support. Still needs a confirmed daily close.`;
  return `At or below illustrative channel support ${s.channelSupport.toFixed(4)} — first objective reached; deeper targets need a close below the channel.`;
}

// Dec 1, 2026 author focus: USDCHF plan closed; gold sell-the-rally thesis. No price levels supplied.
export const goldFocusSetup = {
  pair: "XAUUSD",
  bias: "SELL_RALLIES",
  thesis: "Short-term rallies may be sold while the dollar strengthens; gold may be heading for a larger restructuring.",
  attribution: "Men In Action LLC",
  receivedOn: "2026-12-01",
  levels: null,
  confirmation: "UNVERIFIED",
  retiredSetups: ["USDCHF"],
} as const;

export type EvidenceStatus = "supports" | "conflicts" | "unavailable";
export interface GoldEvidence { id: "cotNet" | "cotFlow" | "goldTrend" | "dollar"; status: EvidenceStatus; detail: string }

/** Compares the author's gold sell thesis with observed COT and daily trend evidence. Missing inputs stay unavailable. */
export function assessGoldSellThesis(
  cot: { net: number; weekly: number; reportDate: string } | undefined,
  gold: { momentum20: number; asOf: string } | undefined,
  dxy: { momentum20: number; asOf: string } | undefined,
): GoldEvidence[] {
  const fmt = (n: number) => `${n > 0 ? "+" : ""}${n.toLocaleString("en-US")}`;
  const pct = (n: number) => `${n > 0 ? "+" : ""}${n.toFixed(2)}%`;
  return [
    cot ? { id: "cotNet", status: cot.net < 0 ? "supports" : "conflicts", detail: cot.net < 0
      ? `Managed money is net short ${fmt(cot.net)} contracts (${cot.reportDate}).`
      : `Managed money is still net long ${fmt(cot.net)} contracts (${cot.reportDate}) — large holders have not turned bearish, so a sell is against positioning.` }
      : { id: "cotNet", status: "unavailable", detail: "Gold COT positioning is unavailable." },
    cot ? { id: "cotFlow", status: cot.weekly < 0 ? "supports" : "conflicts", detail: `Weekly net change ${fmt(cot.weekly)} contracts${cot.weekly < 0 ? " — longs are being reduced or shorts added." : " — fresh buying outweighed selling."}` }
      : { id: "cotFlow", status: "unavailable", detail: "Weekly COT change is unavailable." },
    gold ? { id: "goldTrend", status: gold.momentum20 < 0 ? "supports" : "conflicts", detail: `Gold futures 20-day change ${pct(gold.momentum20)} (daily close ${gold.asOf}).` }
      : { id: "goldTrend", status: "unavailable", detail: "Gold daily trend data is unavailable." },
    dxy ? { id: "dollar", status: dxy.momentum20 > 0 ? "supports" : "conflicts", detail: `Dollar Index 20-day change ${pct(dxy.momentum20)} (daily close ${dxy.asOf}).` }
      : { id: "dollar", status: "unavailable", detail: "Dollar Index data is unavailable." },
  ];
}
