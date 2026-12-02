import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { RefreshCw, Compass, Radar as RadarIcon, LayoutGrid, TrendingUp, TrendingDown } from "lucide-react";
import { useLatestCOT } from "@/hooks/useLatestCOT";

/* ------------------------------------------------------------------ */
/*  Config                                                             */
/* ------------------------------------------------------------------ */

type PairDef = { pair: string; base: string; quote: string; category: "Forex" | "Commodities" | "Crypto" };

const PAIRS: PairDef[] = [
  { pair: "EURUSD", base: "EUR", quote: "USD", category: "Forex" },
  { pair: "GBPUSD", base: "GBP", quote: "USD", category: "Forex" },
  { pair: "AUDUSD", base: "AUD", quote: "USD", category: "Forex" },
  { pair: "NZDUSD", base: "NZD", quote: "USD", category: "Forex" },
  { pair: "USDJPY", base: "USD", quote: "JPY", category: "Forex" },
  { pair: "USDCHF", base: "USD", quote: "CHF", category: "Forex" },
  { pair: "USDCAD", base: "USD", quote: "CAD", category: "Forex" },
  { pair: "USDMXN", base: "USD", quote: "MXN", category: "Forex" },
  { pair: "EURJPY", base: "EUR", quote: "JPY", category: "Forex" },
  { pair: "EURGBP", base: "EUR", quote: "GBP", category: "Forex" },
  { pair: "GBPJPY", base: "GBP", quote: "JPY", category: "Forex" },
  { pair: "AUDJPY", base: "AUD", quote: "JPY", category: "Forex" },
  { pair: "EURAUD", base: "EUR", quote: "AUD", category: "Forex" },
  { pair: "GBPAUD", base: "GBP", quote: "AUD", category: "Forex" },
  { pair: "EURCAD", base: "EUR", quote: "CAD", category: "Forex" },
  { pair: "GBPCAD", base: "GBP", quote: "CAD", category: "Forex" },
  { pair: "CADJPY", base: "CAD", quote: "JPY", category: "Forex" },
  { pair: "NZDJPY", base: "NZD", quote: "JPY", category: "Forex" },
  { pair: "XAUUSD", base: "XAU", quote: "USD", category: "Commodities" },
  { pair: "BTCUSD", base: "BTC", quote: "USD", category: "Crypto" },
];

/* ------------------------------------------------------------------ */
/*  Scoring                                                            */
/* ------------------------------------------------------------------ */

function currencyScore(net: number, weekly: number): number {
  const sign = (x: number) => (x > 0 ? 1 : x < 0 ? -1 : 0);
  const netPart = sign(net) * Math.min(Math.abs(net) / 50000, 1) * 3;
  const momentumPart = sign(weekly) * Math.min(Math.abs(weekly) / 20000, 1) * 3;
  return Math.max(-6, Math.min(6, netPart + momentumPart));
}

function sentimentTone(score: number): "strongBull" | "bull" | "weakBull" | "neutral" | "weakBear" | "bear" | "strongBear" {
  if (score >= 4)   return "strongBull";
  if (score >= 2)   return "bull";
  if (score >= 0.5) return "weakBull";
  if (score > -0.5) return "neutral";
  if (score > -2)   return "weakBear";
  if (score > -4)   return "bear";
  return              "strongBear";
}

const TONE_LABEL: Record<ReturnType<typeof sentimentTone>, string> = {
  strongBull: "Strong Bullish",
  bull:       "Bullish",
  weakBull:   "Weak Bullish",
  neutral:    "Neutral",
  weakBear:   "Weak Bearish",
  bear:       "Bearish",
  strongBear: "Strong Bearish",
};

/* ------------------------------------------------------------------ */
/*  Component                                                          */
/* ------------------------------------------------------------------ */

type Row = {
  pair: string;
  category: PairDef["category"];
  conviction: number;
  dailyPct: number;
  mom5d: number;
  price: number | null;
  tone: ReturnType<typeof sentimentTone>;
  quadrant: string;
};


const filters = ["All", "Forex", "Commodities", "Crypto"] as const;
type Filter = typeof filters[number];

const SentimentMatrix = () => {
  const [cot, setCot] = useState<Record<string, { netPosition: number; weeklyChange: number }>>({});
  const [prices, setPrices] = useState<Record<string, { rate: number; prev: number; mom5d: number }>>({});
  const [loading, setLoading] = useState(true);
  const [updated, setUpdated] = useState<Date | null>(null);
  const [filter, setFilter] = useState<Filter>("All");
  const [selectedPair, setSelectedPair] = useState<string | null>(null);
  const plotRef = useRef<HTMLDivElement>(null);
  const [plotSize, setPlotSize] = useState({ width: 800, height: 480 });

  useEffect(() => {
    const plot = plotRef.current;
    if (!plot) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setPlotSize({ width: entry.contentRect.width, height: entry.contentRect.height });
    });
    observer.observe(plot);
    return () => observer.disconnect();
  }, []);
  const { data: latestCot, refetch: refetchCot } = useLatestCOT();

  useEffect(() => {
    const cotMap: Record<string, { netPosition: number; weeklyChange: number }> = {};
    for (const [currency, row] of Object.entries(latestCot ?? {})) {
      cotMap[currency] = { netPosition: row.net, weeklyChange: row.weekly };
    }
    setCot(cotMap);
  }, [latestCot]);

  const load = async () => {
    setLoading(true);
    try {
      await refetchCot();

      const fxPairs = PAIRS.filter(p => p.category === "Forex" || p.pair === "XAUUSD").map(p => p.pair).join(",");
      const fxRes = await fetch(
        `https://xkgsugennbdatwmetnxx.supabase.co/functions/v1/forex-prices?pairs=${fxPairs}&history=true`
      ).then(r => r.json()).catch(() => ({ rates: {}, history: {} }));

      const priceMap: Record<string, { rate: number; prev: number; mom5d: number }> = {};
      Object.entries(fxRes?.rates || {}).forEach(([k, v]: any) => {
        const hist = fxRes?.history?.[k] || [];
        const rate = Number(v?.rate) || 0;
        const prev = hist.length >= 2 ? Number(hist[hist.length - 2].close) : rate;
        // 5-day momentum — always has spread even when the daily tick is flat
        const back = hist.length >= 6 ? Number(hist[hist.length - 6].close) : prev;
        const mom5d = back ? ((rate - back) / back) * 100 : 0;
        priceMap[k] = { rate, prev, mom5d };
      });


      try {
        const btc = await fetch(
          "https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd&include_24hr_change=true"
        ).then(r => r.json());
        const rate = Number(btc?.bitcoin?.usd) || 0;
        const chg  = Number(btc?.bitcoin?.usd_24h_change) || 0;
        if (rate) priceMap["BTCUSD"] = { rate, prev: rate / (1 + chg / 100), mom5d: chg };
      } catch { /* ignore */ }

      setPrices(priceMap);
      setUpdated(new Date());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    const t = setInterval(load, 5 * 60 * 1000);
    return () => clearInterval(t);
  }, []);

  const rows: Row[] = useMemo(() => {
    const ccyScore: Record<string, number> = {};
    Object.entries(cot).forEach(([k, v]) => {
      ccyScore[k] = currencyScore(v.netPosition, v.weeklyChange);
    });

    return PAIRS.map(p => {
      const baseS  = ccyScore[p.base]  ?? 0;
      const quoteS = ccyScore[p.quote] ?? 0;
      const conviction = Math.max(-6, Math.min(6, baseS - quoteS));

      const px = prices[p.pair];
      const dailyPct = px && px.prev ? ((px.rate - px.prev) / px.prev) * 100 : 0;
      const mom5d = px?.mom5d ?? 0;
      // Y metric: prefer 5-day momentum (has real spread), fall back to daily
      const priceMove = Math.abs(mom5d) > 0.05 ? mom5d : dailyPct;

      const bullishConviction = conviction > 0;
      const bullishPrice = priceMove > 0;
      const quadrant =
        bullishConviction && bullishPrice   ? "Bullish, As Expected"
      : !bullishConviction && !bullishPrice ? "Bearish, As Expected"
      : bullishConviction && !bullishPrice  ? "Bullish, Unexpected"
                                            : "Bearish, Unexpected";

      return {
        pair: p.pair,
        category: p.category,
        conviction: Number(conviction.toFixed(2)),
        dailyPct: Number(priceMove.toFixed(2)),
        mom5d: Number(mom5d.toFixed(2)),
        price: px?.rate ?? null,
        tone: sentimentTone(conviction),
        quadrant,
      };
    });

  }, [cot, prices]);

  const filtered = rows.filter(r => filter === "All" || r.category === filter);

  const contextScore = rows.length ? rows.reduce((a, r) => a + r.conviction, 0) / rows.length : 0;
  const contextTone = sentimentTone(contextScore);

  // Stat rail
  const bullCount = rows.filter(r => r.conviction >= 0.5).length;
  const bearCount = rows.filter(r => r.conviction <= -0.5).length;
  const strongestDivergence = [...rows]
    .filter(r => r.price !== null)
    .map(r => ({ ...r, div: Math.abs(r.conviction) + Math.abs(r.dailyPct) * (Math.sign(r.conviction) !== Math.sign(r.dailyPct) ? 2 : 0) }))
    .sort((a, b) => b.div - a.div)[0];
  const strongestBull = [...rows].sort((a, b) => b.conviction - a.conviction)[0];
  const strongestBear = [...rows].sort((a, b) => a.conviction - b.conviction)[0];

  const ranked = [...filtered].sort((a, b) => b.conviction - a.conviction);
  const maxAbs = Math.max(6, ...ranked.map(r => Math.abs(r.conviction)));

  // Place labels in screen-space, keeping the observed point coordinates unchanged.
  const { radarPoints, yMax } = useMemo(() => {
    const yScale = Math.ceil(Math.max(1, ...filtered.map(r => Math.abs(r.dailyPct))) * 1.1);
    const width = Math.max(1, plotSize.width);
    const height = Math.max(1, plotSize.height);
    const points = filtered.map(r => ({
      ...r,
      x: 6 + ((r.conviction + 6) / 12) * 88,
      y: 50 - (Math.max(-yScale, Math.min(yScale, r.dailyPct)) / yScale) * 38,
    }));
    const boxes: { x: number; y: number }[] = [];
    const positioned = points.map(point => {
      const px = point.x / 100 * width;
      const py = point.y / 100 * height;
      let best = { x: px, y: py - 25, score: Infinity };
      for (const radius of [25, 45, 65, 85, 105, 125, 145]) {
        for (const [dx, dy] of [[0, -1], [0, 1], [1, -1], [-1, -1], [1, 1], [-1, 1], [1, 0], [-1, 0]]) {
          const x = Math.max(35, Math.min(width - 35, px + dx * radius));
          const y = Math.max(38, Math.min(height - 38, py + dy * radius));
          const overlaps = boxes.filter(box => Math.abs(box.x - x) < 72 && Math.abs(box.y - y) < 24).length;
          const coversPoint = points.some(other => Math.abs(other.x / 100 * width - x) < 40 && Math.abs(other.y / 100 * height - y) < 17);
          const score = overlaps * 10000 + (coversPoint ? 1000 : 0) + Math.hypot(x - px, y - py);
          if (score < best.score) best = { x, y, score };
        }
      }
      boxes.push(best);
      return { ...point, labelX: best.x / width * 100, labelY: best.y / height * 100 };
    });
    return { radarPoints: positioned, yMax: yScale };
  }, [filtered, plotSize]);
  const selected = filtered.find(row => row.pair === selectedPair);


  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 py-6 sm:py-10 space-y-4 sm:space-y-6 overflow-x-hidden">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-muted-foreground font-mono">
              <Compass className="w-3.5 h-3.5" /> Sentiment Matrix
            </div>
            <h1 className="text-3xl md:text-4xl font-semibold mt-2 text-foreground">
              Contrarian Radar &amp; Asset Matrix
            </h1>
            <p className="text-muted-foreground text-sm mt-2 max-w-2xl">
              COT institutional conviction cross-referenced with live daily price action across {rows.length} instruments.
              Identify reversals where price diverges from positioning.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Button size="sm" variant="outline" onClick={load} disabled={loading}>
              <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </Button>
          </div>
        </div>

        {/* Stat rail */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <StatTile
            label="Market Context"
            value={TONE_LABEL[contextTone]}
            sub={`avg ${contextScore.toFixed(2)}`}
            tone={contextTone}
          />
          <StatTile
            label="Bullish Instruments"
            value={String(bullCount)}
            sub={`${rows.length ? Math.round((bullCount / rows.length) * 100) : 0}% of book`}
            tone="bull"
            icon={<TrendingUp className="w-3.5 h-3.5" />}
          />
          <StatTile
            label="Bearish Instruments"
            value={String(bearCount)}
            sub={`${rows.length ? Math.round((bearCount / rows.length) * 100) : 0}% of book`}
            tone="bear"
            icon={<TrendingDown className="w-3.5 h-3.5" />}
          />
          <StatTile
            label="Top Divergence"
            value={strongestDivergence?.pair ?? "—"}
            sub={strongestDivergence ? `${strongestDivergence.conviction} conv · ${strongestDivergence.dailyPct >= 0 ? "+" : ""}${strongestDivergence.dailyPct}%` : ""}
            tone={strongestDivergence && Math.sign(strongestDivergence.conviction) !== Math.sign(strongestDivergence.dailyPct) ? "strongBull" : "neutral"}
          />
        </div>

        {/* Filter chips */}
        <div className="flex flex-wrap gap-2 items-center">
          {filters.map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors font-mono uppercase tracking-wider ${
                filter === f
                  ? "bg-foreground text-background border-foreground"
                  : "bg-transparent text-muted-foreground border-border hover:text-foreground hover:border-foreground/40"
              }`}
            >
              {f}
            </button>
          ))}
          <span className="ml-auto text-[11px] text-muted-foreground font-mono uppercase tracking-wider">
            {updated ? `Refresh · ${updated.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false })} UTC` : "Loading…"}
          </span>
        </div>

        {/* Contrarian Radar */}
        <section aria-label="Contrarian Radar" className="border-y border-border py-6 sm:py-8">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <div>
              <h2 className="text-xl sm:text-2xl font-semibold text-foreground flex items-center gap-2">
                <Compass className="h-5 w-5 text-primary" /> Contrarian Radar
              </h2>
              <p className="text-sm text-muted-foreground mt-1">COT conviction · Price momentum</p>
            </div>
            <div className="flex gap-4 text-xs text-foreground">
              <span className="flex items-center gap-2"><span className="w-2.5 h-2.5 bg-success rounded-full" /> Price rising</span>
              <span className="flex items-center gap-2"><span className="w-2.5 h-2.5 bg-destructive rounded-full" /> Price falling</span>
            </div>
          </div>
          <div className="pl-10 pr-1">
            <div ref={plotRef} className="relative h-[600px] sm:h-[480px] w-full border border-border bg-card">
              <div className="absolute inset-0 grid grid-cols-2 grid-rows-2 pointer-events-none">
                <div className="bg-success/5" /><div />
                <div /><div className="bg-destructive/5" />
              </div>
              <div className="absolute top-2 left-2 text-[11px] sm:text-xs text-foreground font-medium">Price ↑ · COT bearish</div>
              <div className="absolute top-2 right-2 text-[11px] sm:text-xs text-foreground font-medium">Price ↑ · COT bullish</div>
              <div className="absolute bottom-2 left-2 text-[11px] sm:text-xs text-foreground font-medium">Price ↓ · COT bearish</div>
              <div className="absolute bottom-2 right-2 text-[11px] sm:text-xs text-foreground font-medium">Price ↓ · COT bullish</div>
              <div className="absolute top-1/2 left-0 w-full h-px bg-muted-foreground/40" />
              <div className="absolute left-1/2 top-0 h-full w-px bg-muted-foreground/40" />
              {[25, 75].map(p => <div key={`h${p}`} className="absolute left-0 w-full h-px bg-border" style={{ top: `${p}%` }} />)}
              {[25, 75].map(p => <div key={`v${p}`} className="absolute top-0 h-full w-px bg-border" style={{ left: `${p}%` }} />)}
              <div className="absolute -left-10 top-[12%] -translate-y-1/2 text-xs font-mono text-foreground">+{yMax}%</div>
              <div className="absolute -left-10 top-1/2 -translate-y-1/2 text-xs font-mono text-foreground">0%</div>
              <div className="absolute -left-10 top-[88%] -translate-y-1/2 text-xs font-mono text-foreground">−{yMax}%</div>
              <svg className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true">
                {radarPoints.map(pt => <line key={pt.pair} x1={`${pt.x}%`} y1={`${pt.y}%`} x2={`${pt.labelX}%`} y2={`${pt.labelY}%`} className="stroke-muted-foreground/50" strokeWidth="1" />)}
              </svg>
              {radarPoints.map(pt => (
                <div key={pt.pair}>
                  <span className={`absolute w-3 h-3 rounded-full border-2 border-card -translate-x-1/2 -translate-y-1/2 ${pt.dailyPct >= 0 ? "bg-success" : "bg-destructive"} ${selectedPair === pt.pair ? "ring-2 ring-foreground" : ""}`} style={{ left: `${pt.x}%`, top: `${pt.y}%` }} />
                  <Button variant="ghost" size="sm" aria-label={`View ${pt.pair} radar details`} aria-pressed={selectedPair === pt.pair} onClick={() => setSelectedPair(pt.pair)}
                    className={`absolute z-10 h-6 w-[68px] p-0 -translate-x-1/2 -translate-y-1/2 bg-card text-[11px] font-mono font-semibold border ${selectedPair === pt.pair ? "border-foreground text-foreground" : "border-transparent text-foreground hover:border-muted-foreground"}`}
                    style={{ left: `${pt.labelX}%`, top: `${pt.labelY}%` }}
                    title={`${pt.pair} · COT ${pt.conviction.toFixed(2)} · Momentum ${pt.dailyPct.toFixed(2)}%`}>
                    {pt.pair}
                  </Button>
                </div>
              ))}
            </div>
            <div className="flex justify-between mt-3 text-xs font-mono">
              <span className="text-destructive">−6 Bearish</span><span className="text-muted-foreground">0</span><span className="text-success">+6 Bullish</span>
            </div>
            <div className="text-center text-xs text-muted-foreground mt-2">COT conviction</div>
          </div>
          <div aria-live="polite" className="mt-5 min-h-[76px] border-t border-border pt-4 flex flex-wrap gap-x-8 gap-y-2 items-center">
            <span className="font-semibold text-foreground min-w-[90px]">{selected?.pair ?? "Price vs. COT"}</span>
            {selected ? <>
              <span className="text-sm text-muted-foreground">Conviction <span className={`font-mono font-semibold ${selected.conviction >= 0 ? "text-success" : "text-destructive"}`}>{selected.conviction > 0 ? "+" : ""}{selected.conviction.toFixed(2)}</span></span>
              <span className="text-sm text-muted-foreground">Momentum <span className={`font-mono font-semibold ${selected.dailyPct >= 0 ? "text-success" : "text-destructive"}`}>{selected.dailyPct > 0 ? "+" : ""}{selected.dailyPct.toFixed(2)}%</span></span>
              <span className="text-sm text-foreground">{selected.quadrant}</span>
            </> : <span className="text-sm text-muted-foreground">Positioning bias is not an entry signal.</span>}
          </div>
        </section>

        {/* Consensus + Universe */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
          <section aria-label="Consensus Ranking" className="py-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
              <h2 className="text-xl font-semibold text-foreground flex items-center gap-2"><RadarIcon className="w-5 h-5 text-primary" />Consensus Ranking</h2>
              <span className="text-xs text-muted-foreground">Institutional bias</span>
            </div>
            <div className="grid grid-cols-[22px_64px_minmax(0,1fr)_52px] sm:grid-cols-[28px_76px_minmax(0,1fr)_60px] gap-2 mb-3 text-[11px] text-muted-foreground">
              <span>#</span><span>Market</span><div className="flex justify-between"><span>−6</span><span>0</span><span>+6</span></div><span className="text-right">Score</span>
            </div>
            <div className="space-y-1">
              {ranked.map((r, i) => {
                const pct = Math.min(50, Math.abs(r.conviction) / maxAbs * 50);
                const bullish = r.conviction >= 0;
                return (
                  <div key={r.pair} className="grid grid-cols-[22px_64px_minmax(0,1fr)_52px] sm:grid-cols-[28px_76px_minmax(0,1fr)_60px] items-center gap-2 min-h-[34px] py-1 border-b border-border/40">
                    <span className="text-xs text-muted-foreground font-mono tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                    <span className="text-xs sm:text-sm text-foreground font-mono font-semibold">{r.pair}</span>
                    <div role="img" aria-label={`${r.pair} conviction ${r.conviction.toFixed(2)}`} className="relative h-5 bg-muted/50 rounded-sm">
                      <div className={`absolute inset-y-0 rounded-sm ${bullish ? "bg-success" : "bg-destructive"}`} style={{ left: `${bullish ? 50 : 50 - pct}%`, width: `${pct}%` }} />
                      <div className="absolute inset-y-0 left-1/2 w-px bg-muted-foreground/60" />
                    </div>
                    <span className={`text-xs sm:text-sm font-mono font-semibold text-right tabular-nums ${bullish ? "text-success" : "text-destructive"}`}>{bullish ? "+" : ""}{r.conviction.toFixed(2)}</span>
                  </div>
                );
              })}
            </div>
            <div className="flex flex-wrap gap-4 mt-5 text-xs text-muted-foreground">
              <span className="flex items-center gap-2"><span className="w-3 h-3 bg-destructive rounded-sm" />Bearish</span>
              <span className="flex items-center gap-2"><span className="w-3 h-3 bg-success rounded-sm" />Bullish</span>
            </div>
            <div className="mt-3 text-xs text-muted-foreground">Strongest: <span className="text-success font-semibold">{strongestBull?.pair}</span> · <span className="text-destructive font-semibold">{strongestBear?.pair}</span></div>
          </section>

          {/* Asset Universe Treemap */}
          <section className="rounded-xl border border-border bg-card p-6">
            <div className="flex items-center gap-2 mb-6">
              <LayoutGrid className="w-4 h-4 text-primary" />
              <h2 className="text-lg font-semibold text-foreground">Asset Universe</h2>
              <span className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest ml-auto">
                Magnitude Weighted
              </span>
            </div>

            <UniverseTreemap rows={filtered} />

            <div className="grid grid-cols-3 gap-2 mt-4 text-[10px] font-mono uppercase tracking-wider">
              <CategoryLegend name="Forex" count={rows.filter(r => r.category === "Forex").length} />
              <CategoryLegend name="Commodities" count={rows.filter(r => r.category === "Commodities").length} />
              <CategoryLegend name="Crypto" count={rows.filter(r => r.category === "Crypto").length} />
            </div>
          </section>
        </div>

        {/* Data table */}
        <section className="rounded-xl border border-border bg-card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-foreground">All Instruments</h2>
            <span className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest">
              Sortable Snapshot · {filtered.length} rows
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-muted-foreground text-[10px] uppercase tracking-widest font-mono border-b border-border">
                  <th className="py-2 pr-4">Pair</th>
                  <th className="py-2 pr-4">Class</th>
                  <th className="py-2 pr-4">Conviction</th>
                  <th className="py-2 pr-4">Daily %</th>
                  <th className="py-2 pr-4">Sentiment</th>
                  <th className="py-2 pr-4">Quadrant</th>
                </tr>
              </thead>
              <tbody>
                {ranked.map(r => (
                  <tr key={r.pair} className="border-t border-border/50 hover:bg-muted/20 transition-colors">
                    <td className="py-2.5 pr-4 font-mono font-semibold text-foreground">{r.pair}</td>
                    <td className="py-2.5 pr-4 text-muted-foreground text-xs">{r.category}</td>
                    <td className={`py-2.5 pr-4 font-mono tabular-nums ${r.conviction >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                      {r.conviction >= 0 ? "+" : ""}{r.conviction}
                    </td>
                    <td className={`py-2.5 pr-4 font-mono tabular-nums ${r.dailyPct >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                      {r.dailyPct >= 0 ? "+" : ""}{r.dailyPct}%
                    </td>
                    <td className="py-2.5 pr-4">
                      <ToneBadge tone={r.tone} />
                    </td>
                    <td className="py-2.5 pr-4 text-muted-foreground text-xs">{r.quadrant}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <p className="text-[11px] text-muted-foreground text-center font-mono uppercase tracking-wider">
          Sources: CFTC Commitments of Traders (weekly) · Frankfurter / ExchangeRate / FreeForex live rates · CoinGecko (BTC) · gold-api.com (XAU)
        </p>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/*  Sub-components                                                     */
/* ------------------------------------------------------------------ */

const TONE_STYLE: Record<ReturnType<typeof sentimentTone>, { bg: string; border: string; text: string; dot: string }> = {
  strongBull: { bg: "bg-emerald-500/15", border: "border-emerald-500/40", text: "text-emerald-400", dot: "bg-emerald-500" },
  bull:       { bg: "bg-emerald-500/10", border: "border-emerald-500/30", text: "text-emerald-400", dot: "bg-emerald-500" },
  weakBull:   { bg: "bg-emerald-500/5",  border: "border-emerald-500/20", text: "text-emerald-500/80", dot: "bg-emerald-500/70" },
  neutral:    { bg: "bg-muted/40",       border: "border-border",         text: "text-muted-foreground", dot: "bg-muted-foreground" },
  weakBear:   { bg: "bg-rose-500/5",     border: "border-rose-500/20",    text: "text-rose-500/80", dot: "bg-rose-500/70" },
  bear:       { bg: "bg-rose-500/10",    border: "border-rose-500/30",    text: "text-rose-400", dot: "bg-rose-500" },
  strongBear: { bg: "bg-rose-500/15",    border: "border-rose-500/40",    text: "text-rose-400", dot: "bg-rose-500" },
};

const StatTile = ({
  label,
  value,
  sub,
  tone,
  icon,
}: {
  label: string;
  value: string;
  sub?: string;
  tone: ReturnType<typeof sentimentTone>;
  icon?: React.ReactNode;
}) => {
  const t = TONE_STYLE[tone];
  return (
    <div className={`rounded-xl border ${t.border} ${t.bg} p-4`}>
      <div className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground flex items-center gap-1.5">
        {icon}
        {label}
      </div>
      <div className={`mt-2 text-2xl font-semibold ${t.text} font-mono tabular-nums`}>{value}</div>
      {sub && <div className="text-[11px] text-muted-foreground mt-1 font-mono">{sub}</div>}
    </div>
  );
};

const ToneBadge = ({ tone }: { tone: ReturnType<typeof sentimentTone> }) => {
  const t = TONE_STYLE[tone];
  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border ${t.border} ${t.bg} ${t.text} text-[10px] font-mono uppercase tracking-wider`}>
      <span className={`w-1.5 h-1.5 rounded-full ${t.dot}`} />
      {TONE_LABEL[tone]}
    </span>
  );
};

const CategoryLegend = ({ name, count }: { name: string; count: number }) => (
  <div className="flex items-center justify-between px-3 py-2 rounded-md border border-border bg-muted/20">
    <span className="text-muted-foreground">{name}</span>
    <span className="text-foreground tabular-nums">{count}</span>
  </div>
);

/**
 * Category-grouped treemap. Rows are grouped by category, each group takes
 * horizontal width proportional to total magnitude, cells inside take height
 * proportional to their conviction magnitude. Uses only semantic + tailwind
 * palette classes — no pie/donut/sunburst.
 */
const UniverseTreemap = ({ rows }: { rows: Row[] }) => {
  // Sort by conviction magnitude — strongest gets a bigger tile
  const sorted = [...rows].sort((a, b) => Math.abs(b.conviction) - Math.abs(a.conviction));
  const maxMag = Math.max(1, ...sorted.map(r => Math.abs(r.conviction)));

  return (
    <div className="grid grid-cols-6 auto-rows-[64px] gap-2 w-full">
      {sorted.map((r, i) => {
        const t = TONE_STYLE[r.tone];
        const mag = Math.abs(r.conviction);
        // Top 2 by magnitude are 2x2, next 4 are 2x1, rest 1x1
        const size =
          i < 2 && mag > maxMag * 0.6 ? "col-span-2 row-span-2" :
          i < 6 && mag > maxMag * 0.3 ? "col-span-2 row-span-1" :
          "col-span-1 row-span-1";
        const big = size.includes("row-span-2");
        const medium = size.includes("col-span-2") && !big;
        const catAccent =
          r.category === "Crypto" ? "before:bg-purple-500" :
          r.category === "Commodities" ? "before:bg-amber-500" :
          "before:bg-blue-500";

        return (
          <div
            key={r.pair}
            className={`relative rounded-lg border ${t.border} ${t.bg} p-3 flex flex-col justify-between cursor-crosshair hover:brightness-125 hover:scale-[1.02] transition-all overflow-hidden group ${size}
              before:absolute before:top-0 before:left-0 before:h-full before:w-0.5 ${catAccent}`}
            title={`${r.pair} · ${r.category} · ${TONE_LABEL[r.tone]} · ${r.conviction}`}
          >
            <div className="flex items-start justify-between gap-1">
              <span className={`font-mono font-bold ${t.text} leading-none ${
                big ? "text-2xl" : medium ? "text-base" : "text-xs"
              }`}>
                {r.pair}
              </span>
              <span className={`text-[9px] font-mono uppercase tracking-widest text-muted-foreground opacity-60 leading-none`}>
                {r.category.slice(0, 3)}
              </span>
            </div>
            <div className="flex items-end justify-between gap-1">
              <span className={`text-[10px] font-mono uppercase tracking-wider ${t.text} opacity-80 leading-none ${
                !big && !medium ? "hidden" : ""
              }`}>
                {TONE_LABEL[r.tone]}
              </span>
              <span className={`font-mono font-bold tabular-nums ${t.text} leading-none ${
                big ? "text-xl" : medium ? "text-sm" : "text-[11px]"
              }`}>
                {r.conviction >= 0 ? "+" : ""}{r.conviction}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
};


export default SentimentMatrix;
