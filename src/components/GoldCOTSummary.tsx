import { useQuery } from "@tanstack/react-query";
import { Clock, ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from "recharts";

interface XauRow {
  report_date: string;
  long_positions: number;
  short_positions: number;
  net_position: number;
  change_long: number | null;
  change_short: number | null;
}

const num = (v: number | null | undefined) => (v == null || !Number.isFinite(v) ? "—" : Math.round(v).toLocaleString("en-US"));
const signed = (v: number | null | undefined) => (v == null || !Number.isFinite(v) ? "—" : `${v > 0 ? "+" : ""}${Math.round(v).toLocaleString("en-US")}`);
const tone = (v: number | null | undefined) => (v == null || v === 0 ? "text-muted-foreground" : v > 0 ? "text-success" : "text-destructive");
const longPctOf = (r: XauRow) => {
  const t = r.long_positions + r.short_positions;
  return t > 0 ? (r.long_positions / t) * 100 : null;
};
const dateLabel = (d: string, long = false) =>
  new Date(d + "T00:00:00").toLocaleDateString("en-US", long ? { month: "short", day: "numeric", year: "numeric" } : { month: "short", day: "numeric" });

const GoldCOTSummary = () => {
  const { data: history, isLoading, dataUpdatedAt } = useQuery({
    queryKey: ["xau-cot-history"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("cot_history")
        .select("report_date, long_positions, short_positions, net_position, change_long, change_short")
        .eq("currency", "XAU")
        .order("report_date", { ascending: true })
        .limit(52);
      if (error) throw error;
      return (data ?? []) as XauRow[];
    },
    staleTime: 1000 * 60 * 30,
    refetchInterval: 1000 * 60 * 60 * 6,
  });

  const rows = history ?? [];
  const latest = rows[rows.length - 1];
  const longPct = latest ? longPctOf(latest) : null;
  const shortPct = longPct == null ? null : 100 - longPct;
  const trend = rows.slice(-26).map((r) => ({ label: dateLabel(r.report_date), date: r.report_date, longPct: longPctOf(r) })).filter((p) => p.longPct != null);
  const table = rows.slice(-12).reverse().map((r, i, arr) => {
    const prev = rows[rows.length - 2 - i];
    return { ...r, longPct: longPctOf(r), netChange: prev ? r.net_position - prev.net_position : null };
  });

  return (
    <Card className="rounded-2xl border border-warning/25 bg-card shadow-sm overflow-hidden">
      <CardHeader className="space-y-3">
        <div className="flex items-start justify-between flex-wrap gap-2">
          <div>
            <CardTitle className="text-xl text-foreground">Gold (XAUUSD) Smart Money Positioning</CardTitle>
            <p className="text-sm text-muted-foreground mt-1">How large speculators are positioned in COMEX gold futures each week.</p>
          </div>
          {dataUpdatedAt > 0 && (
            <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
              <Clock className="w-3 h-3" /> Loaded {new Date(dataUpdatedAt).toLocaleString()}
            </span>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge variant="outline" className="border-warning/40 text-warning">CFTC Disaggregated report</Badge>
          <Badge variant="outline" className="border-border text-foreground">Managed Money category</Badge>
          <Badge variant="outline" className="border-border text-foreground">Gold, COMEX · code 088691</Badge>
          {latest && <Badge variant="outline" className="border-border text-foreground">Report date {dateLabel(latest.report_date, true)}</Badge>}
        </div>
      </CardHeader>

      <CardContent className="space-y-5 pt-0">
        {isLoading ? (
          <p className="text-sm text-muted-foreground">Loading CFTC gold positioning…</p>
        ) : !latest || longPct == null ? (
          <p className="rounded-xl border border-border bg-muted/30 p-4 text-sm text-foreground">No CFTC gold report is stored yet. Nothing is shown until a real report is available.</p>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-2 sm:gap-3">
              <div className="rounded-xl border border-success/30 bg-success/[0.07] p-3 sm:p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-foreground/80">Long</p>
                <p className="mt-1 text-3xl sm:text-5xl font-bold font-mono text-success">{longPct.toFixed(1)}%</p>
                <p className="mt-2 text-xs sm:text-sm text-foreground/80">{num(latest.long_positions)} contracts <span className={`font-mono ${tone(latest.change_long)}`}>({signed(latest.change_long)})</span></p>
              </div>
              <div className="rounded-xl border border-destructive/30 bg-destructive/[0.07] p-3 sm:p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-foreground/80">Short</p>
                <p className="mt-1 text-3xl sm:text-5xl font-bold font-mono text-destructive">{shortPct!.toFixed(1)}%</p>
                <p className="mt-2 text-xs sm:text-sm text-foreground/80">{num(latest.short_positions)} contracts <span className={`font-mono ${tone(latest.change_short == null ? null : -latest.change_short)}`}>({signed(latest.change_short)})</span></p>
              </div>
            </div>
            <div className="h-3 rounded-full overflow-hidden flex" aria-hidden>
              <div className="bg-success" style={{ width: `${longPct}%` }} />
              <div className="bg-destructive" style={{ width: `${shortPct}%` }} />
            </div>
            <p className="text-sm text-foreground">
              Net position: <span className={`font-mono font-semibold ${tone(latest.net_position)}`}>{signed(latest.net_position)}</span> contracts
              {table[0]?.netChange != null && <> · weekly change <span className={`font-mono font-semibold ${tone(table[0].netChange)}`}>{signed(table[0].netChange)}</span></>}
            </p>

            {trend.length > 1 && (
              <div className="rounded-xl border border-border bg-background/60 p-3 sm:p-4">
                <h3 className="text-sm font-semibold text-foreground mb-3">Long percentage trend — last {trend.length} reports</h3>
                <div className="h-[200px] sm:h-[240px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={trend} margin={{ top: 5, right: 8, left: -18, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="label" tick={{ fill: "hsl(var(--foreground))", fontSize: 11 }} interval="preserveStartEnd" minTickGap={28} />
                      <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tickFormatter={(v) => `${v}%`} tick={{ fill: "hsl(var(--foreground))", fontSize: 11 }} />
                      <ReferenceLine y={50} stroke="hsl(var(--muted-foreground))" strokeDasharray="4 4" />
                      <Tooltip
                        contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, color: "hsl(var(--foreground))", fontSize: 12 }}
                        labelStyle={{ color: "hsl(var(--foreground))" }}
                        formatter={(v: number) => [`${v.toFixed(1)}%`, "Long share"]}
                      />
                      <Line type="monotone" dataKey="longPct" stroke="hsl(var(--success))" strokeWidth={2.5} dot={{ r: 2.5 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            <ul className="space-y-2 sm:hidden" aria-label="Weekly gold positioning history">
              {table.map((r) => (
                <li key={r.report_date} className="rounded-xl border border-border bg-background/60 p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-foreground">{dateLabel(r.report_date, true)}</span>
                    <span className={`font-mono text-sm font-semibold ${r.longPct != null && r.longPct >= 50 ? "text-success" : "text-destructive"}`}>{r.longPct == null ? "—" : `${r.longPct.toFixed(1)}% long`}</span>
                  </div>
                  <dl className="mt-2 grid grid-cols-3 gap-2 text-xs">
                    <div><dt className="text-muted-foreground">Long</dt><dd className="font-mono text-foreground">{num(r.long_positions)}</dd><dd className={`font-mono ${tone(r.change_long)}`}>{signed(r.change_long)}</dd></div>
                    <div><dt className="text-muted-foreground">Short</dt><dd className="font-mono text-foreground">{num(r.short_positions)}</dd><dd className={`font-mono ${tone(r.change_short == null ? null : -r.change_short)}`}>{signed(r.change_short)}</dd></div>
                    <div className="text-right"><dt className="text-muted-foreground">Net</dt><dd className={`font-mono font-semibold ${tone(r.net_position)}`}>{signed(r.net_position)}</dd><dd className={`font-mono ${tone(r.netChange)}`}>{signed(r.netChange)}</dd></div>
                  </dl>
                </li>
              ))}
            </ul>
            <div className="hidden sm:block rounded-xl border border-border overflow-x-auto">
              <table className="w-full min-w-[560px] text-sm">
                <thead className="bg-muted/40 text-xs uppercase tracking-wider text-foreground/80">
                  <tr>
                    <th className="px-3 py-2 text-left">Report date</th>
                    <th className="px-3 py-2 text-right">Long</th>
                    <th className="px-3 py-2 text-right">Short</th>
                    <th className="px-3 py-2 text-right">Long %</th>
                    <th className="px-3 py-2 text-right">Net</th>
                    <th className="px-3 py-2 text-right">Net change</th>
                  </tr>
                </thead>
                <tbody>
                  {table.map((r) => (
                    <tr key={r.report_date} className="border-t border-border">
                      <td className="px-3 py-2 text-foreground">{dateLabel(r.report_date, true)}</td>
                      <td className="px-3 py-2 text-right font-mono text-foreground">{num(r.long_positions)} <span className={`block text-xs ${tone(r.change_long)}`}>{signed(r.change_long)}</span></td>
                      <td className="px-3 py-2 text-right font-mono text-foreground">{num(r.short_positions)} <span className={`block text-xs ${tone(r.change_short == null ? null : -r.change_short)}`}>{signed(r.change_short)}</span></td>
                      <td className={`px-3 py-2 text-right font-mono font-semibold ${r.longPct != null && r.longPct >= 50 ? "text-success" : "text-destructive"}`}>{r.longPct == null ? "—" : `${r.longPct.toFixed(1)}%`}</td>
                      <td className={`px-3 py-2 text-right font-mono font-semibold ${tone(r.net_position)}`}>{signed(r.net_position)}</td>
                      <td className={`px-3 py-2 text-right font-mono ${tone(r.netChange)}`}>{signed(r.netChange)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-xs text-muted-foreground">Green = more long / fewer shorts; red = more short / fewer longs. A falling short count is shown green because it reduces bearish exposure.</p>
          </>
        )}

        <p className="text-xs text-muted-foreground">
          Source: U.S. Commodity Futures Trading Commission, Disaggregated Commitments of Traders report, Managed Money positions. Other sites often quote the Legacy report's "Non-commercial" category, which gives different totals.{" "}
          <a href="https://www.cftc.gov/MarketReports/CommitmentsofTraders/index.htm" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-primary underline">cftc.gov <ExternalLink className="h-3 w-3" /></a>
        </p>
      </CardContent>
    </Card>
  );
};

export default GoldCOTSummary;
