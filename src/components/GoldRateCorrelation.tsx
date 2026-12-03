import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid, Legend } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Fuel, TrendingDown, TrendingUp, ArrowRight, Clock } from "lucide-react";

const fetchGoldYieldHistory = async () => {
  const projectId = import.meta.env.VITE_SUPABASE_PROJECT_ID;
  const anonKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!projectId || !anonKey) return null;

  const [goldRes, yieldRes] = await Promise.all([
    fetch(`https://${projectId}.supabase.co/functions/v1/forex-prices?pairs=XAUUSD&history=true`, {
      headers: { Authorization: `Bearer ${anonKey}`, apikey: anonKey },
      signal: AbortSignal.timeout(15000),
    }),
    fetch(`https://${projectId}.supabase.co/functions/v1/fred-proxy?series=DGS10&limit=90`, {
      headers: { Authorization: `Bearer ${anonKey}`, apikey: anonKey },
      signal: AbortSignal.timeout(15000),
    }),
  ]);

  const goldData = goldRes.ok ? await goldRes.json() : null;
  const yieldData = yieldRes.ok ? await yieldRes.json() : null;
  return { goldHistory: goldData?.history?.XAUUSD, yieldHistory: yieldData?.data?.DGS10?.observations };
};

const GoldRateCorrelation = () => {
  const { data, isLoading, dataUpdatedAt } = useQuery({
    queryKey: ["gold-rate-correlation"],
    queryFn: fetchGoldYieldHistory,
    staleTime: 1000 * 60 * 15,
    refetchInterval: 1000 * 60 * 30,
  });

  const chartData = useMemo(() => {
    const goldHist = data?.goldHistory;
    if (!goldHist?.length || !data?.yieldHistory?.length) return [];
    const yields = new Map<string, number>(data.yieldHistory.filter((o: any) => o.value !== '.' && Number.isFinite(Number(o.value))).map((o: any) => [o.date, Number(o.value)]));
    return goldHist.filter((point: any) => yields.has(point.date?.slice(0, 10)) && Number.isFinite(point.close)).map((point: any) => ({ date: point.date.slice(0, 10), gold: point.close, yield10y: yields.get(point.date.slice(0, 10)) }));
  }, [data]);

  const impactSteps = [
    { icon: Fuel, label: "Energy prices rise", color: "text-destructive" },
    { icon: TrendingUp, label: "Inflation fears grow", color: "text-warning" },
    { icon: TrendingUp, label: "Interest rates rise", color: "text-primary" },
    { icon: TrendingDown, label: "Gold becomes less attractive", color: "text-destructive" },
  ];

  return (
    <Card className="rounded-2xl border border-border bg-card shadow-sm">
      <CardHeader>
        <div className="flex items-center justify-between flex-wrap gap-2">
          <CardTitle className="text-xl text-foreground flex items-center gap-2">
            Gold vs Interest Rates Correlation
          </CardTitle>
          {dataUpdatedAt > 0 && (
            <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
              <Clock className="h-3 w-3" />
              {new Date(dataUpdatedAt).toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", timeZoneName: "short" })}
            </div>
          )}
        </div>
        <p className="text-sm text-muted-foreground">
          Gold and Treasury yields require matching dated observations. Their relationship can change over time.
        </p>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Energy → Inflation → Rates → Gold chain */}
        <div className="flex flex-wrap items-center justify-center gap-2 rounded-xl border border-border bg-muted/20 p-4">
          {impactSteps.map((step, i) => {
            const Icon = step.icon;
            return (
              <div key={i} className="flex items-center gap-2">
                <div className="flex items-center gap-1.5 rounded-lg bg-background px-3 py-2 border border-border">
                  <Icon className={`h-4 w-4 ${step.color}`} />
                  <span className="text-xs font-semibold text-foreground">{step.label}</span>
                </div>
                {i < impactSteps.length - 1 && <ArrowRight className="h-4 w-4 text-muted-foreground" />}
              </div>
            );
          })}
        </div>

        {/* Chart */}
        <div className={`${chartData.length < 2 && !isLoading ? "min-h-[12rem]" : "h-80"} rounded-lg border border-border bg-background p-3`}>
          {isLoading ? (
            <div className="flex h-full items-center justify-center text-muted-foreground text-sm">Loading correlation data...</div>
          ) : chartData.length < 2 ? (
            <div className="flex h-full flex-col items-center justify-center gap-2 p-5 text-center">
              <p className="text-base font-semibold text-foreground">Chart paused until real data is available</p>
              <p className="max-w-md text-sm text-foreground/80">This chart needs dated gold prices and dated US 10-year Treasury yields for the same days. The Treasury yield feed is currently unavailable, so no chart is drawn rather than showing estimated lines.</p>
              <p className="text-xs text-muted-foreground">It will appear automatically once both feeds return matching dates.</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid stroke="hsl(var(--border))" strokeDasharray="3 3" />
                <XAxis dataKey="date" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }} />
                <YAxis yAxisId="gold" domain={["dataMin - 30", "dataMax + 30"]} tick={{ fill: "hsl(var(--warning))", fontSize: 11 }} />
                <YAxis yAxisId="yield" orientation="right" domain={["dataMin - 0.2", "dataMax + 0.2"]} tick={{ fill: "hsl(var(--primary))", fontSize: 11 }} />
                <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", color: "hsl(var(--foreground))" }} />
                <Legend wrapperStyle={{ color: "hsl(var(--foreground))" }} />
                <Line yAxisId="gold" type="monotone" dataKey="gold" name="XAUUSD" stroke="hsl(var(--warning))" strokeWidth={3} dot={false} />
                <Line yAxisId="yield" type="monotone" dataKey="yield10y" name="US 10Y Yield %" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} strokeDasharray="5 3" />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <Badge variant="outline" className="text-xs border-warning/30 text-warning">Data: FRED + forex-prices proxy</Badge>
          <Badge variant="outline" className="text-xs border-border text-muted-foreground">federalreserve.gov</Badge>
          <Badge variant="outline" className="text-xs border-border text-muted-foreground">treasurydirect.gov</Badge>
          <Badge variant="outline" className="text-xs border-border text-muted-foreground">Auto-refresh 2 PM & 3 PM MST</Badge>
        </div>
      </CardContent>
    </Card>
  );
};

export default GoldRateCorrelation;
