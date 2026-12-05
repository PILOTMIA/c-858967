import type { CotHistoryRow } from "@/hooks/useCOTHistory";
import { netProfit, type AccountTrade } from "./accountAnalytics";
import { orderedTrades } from "./tradingInsights";

export type CotBias = "long" | "short";
export type CotAlignment = "aligned" | "opposed";
export type CotTradeReview = {
  trade: AccountTrade;
  symbol: string;
  bias: CotBias;
  alignment: CotAlignment;
  reportDate: string;
  netSpread: number;
};

const CURRENCIES = new Set(["AUD", "CAD", "CHF", "EUR", "GBP", "JPY", "NZD", "USD"]);
const SINGLE_ASSETS: Record<string, string> = { SP500: "SP500", NAS100: "NASDAQ", US100: "NASDAQ", USTEC: "NASDAQ", DXY: "USD", USOIL: "WTI" };

export function cotInstrument(symbol: string): { base: string; quote: string | null; label: string } | null {
  const compact = symbol.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const six = compact.slice(0, 6);
  if (CURRENCIES.has(six.slice(0, 3)) && CURRENCIES.has(six.slice(3))) return { base: six.slice(0, 3), quote: six.slice(3), label: six };
  for (const metal of ["XAU", "XAG", "XPT", "BTC"]) {
    if (compact.startsWith(`${metal}USD`)) return { base: metal, quote: "USD", label: `${metal}USD` };
  }
  for (const [prefix, asset] of Object.entries(SINGLE_ASSETS)) {
    if (compact.startsWith(prefix)) return { base: asset, quote: null, label: prefix };
  }
  return null;
}

function verified(row: CotHistoryRow) {
  return row.source?.includes("verified_upload") || row.source === "admin_upload";
}

/** Uses reports only after the following Saturday, avoiding Tuesday–Friday look-ahead. */
export function cotReportAtEntry(rows: CotHistoryRow[], currency: string, openTime: string) {
  const entry = Date.parse(openTime);
  if (!Number.isFinite(entry)) return null;
  const candidates = new Map<string, CotHistoryRow>();
  for (const row of rows) {
    if (row.currency !== currency) continue;
    const available = Date.parse(`${row.report_date}T00:00:00Z`) + 4 * 86400000;
    if (!Number.isFinite(available) || available > entry) continue;
    const current = candidates.get(row.report_date);
    if (!current || (!verified(current) && verified(row))) candidates.set(row.report_date, row);
  }
  return Array.from(candidates.values()).sort((a, b) => b.report_date.localeCompare(a.report_date))[0] ?? null;
}

export function reviewTradeCOT(trade: AccountTrade, rows: CotHistoryRow[]): CotTradeReview | null {
  const instrument = cotInstrument(trade.symbol);
  if (!instrument) return null;
  const base = cotReportAtEntry(rows, instrument.base, trade.openTime);
  const quote = instrument.quote ? cotReportAtEntry(rows, instrument.quote, trade.openTime) : null;
  if (!base || (instrument.quote && !quote)) return null;
  if (![base.net_position, quote?.net_position ?? 0].every(Number.isFinite)) return null;
  const netSpread = base.net_position - (quote?.net_position ?? 0);
  if (netSpread === 0) return null;
  const bias: CotBias = netSpread > 0 ? "long" : "short";
  return {
    trade,
    symbol: instrument.label,
    bias,
    alignment: bias === trade.direction ? "aligned" : "opposed",
    reportDate: quote && quote.report_date > base.report_date ? quote.report_date : base.report_date,
    netSpread,
  };
}

function outcome(reviews: CotTradeReview[]) {
  const wins = reviews.filter(row => netProfit(row.trade) > 0).length;
  return {
    trades: reviews.length,
    wins,
    winRate: reviews.length ? wins / reviews.length * 100 : null,
    net: reviews.reduce((sum, row) => sum + netProfit(row.trade), 0),
  };
}

export function alignmentScore(aligned: ReturnType<typeof outcome>, evaluated: number) {
  if (!evaluated) return null;
  const frequency = aligned.trades / evaluated * 100;
  const alignedWinRate = aligned.winRate ?? 0;
  return Math.round(frequency * 0.6 + alignedWinRate * 0.4);
}

export function summarizeCotAlignment(trades: AccountTrade[], rows: CotHistoryRow[]) {
  const reviews = orderedTrades(trades).map(trade => reviewTradeCOT(trade, rows)).filter((row): row is CotTradeReview => row != null);
  const alignedReviews = reviews.filter(row => row.alignment === "aligned");
  const opposedReviews = reviews.filter(row => row.alignment === "opposed");
  const aligned = outcome(alignedReviews);
  const opposed = outcome(opposedReviews);
  const score = alignmentScore(aligned, reviews.length);
  const style = reviews.length < 5 ? "Building evidence" : score! >= 65 ? "Institutional-style" : score! >= 40 ? "Mixed approach" : "Contrarian / independent";
  const bySymbol = Array.from(new Set(reviews.map(row => row.symbol))).map(symbol => {
    const matching = reviews.filter(row => row.symbol === symbol);
    const a = outcome(matching.filter(row => row.alignment === "aligned"));
    const o = outcome(matching.filter(row => row.alignment === "opposed"));
    return { symbol, ...outcome(matching), aligned: a, opposed: o, score: alignmentScore(a, matching.length) };
  }).sort((a, b) => (b.score ?? -1) - (a.score ?? -1) || b.trades - a.trades || a.symbol.localeCompare(b.symbol));

  const tips: string[] = [];
  if (reviews.length < 5) tips.push(`Build at least 5 COT-matched closed trades before relying on a style label; ${reviews.length} currently qualify.`);
  if (opposed.trades >= 2 && opposed.net < 0 && aligned.net > 0) tips.push("Review opposed-COT setups first: they lost money overall while aligned trades were profitable in this filtered sample.");
  if (aligned.trades >= 2 && aligned.net < 0) tips.push("Aligned trades are still losing overall. Review entry timing and stop placement; COT direction alone is not an entry signal.");
  if (aligned.trades >= 2 && opposed.trades >= 2 && (opposed.winRate ?? 0) > (aligned.winRate ?? 0) + 10) tips.push("Opposed-COT trades have the higher win rate in this sample. Do not force alignment; review what distinguishes those winners.");
  if (!aligned.trades && opposed.trades >= 2) tips.push(opposed.net > 0 ? "Every matched trade opposed COT and the group was profitable. Treat the low score as a style description, not a reason to abandon a working, controlled process." : "Every matched trade opposed COT and the group lost money overall. Review whether an independent setup rule justifies opposing positioning.");
  if (!tips.length) tips.push("Keep reviewing whether aligned trades also follow your entry rules and risk plan. More aligned trades do not automatically mean better performance.");
  return { reviews, aligned, opposed, score, style, bySymbol, tips, unmatched: trades.length - reviews.length };
}
