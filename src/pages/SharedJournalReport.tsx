import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { BarChart3, Loader2, LockKeyhole, ShieldCheck } from "lucide-react";
import AnalyticsDashboard from "@/components/journal/AnalyticsDashboard";
import type { AccountTrade, BalanceSnapshot, ConnectedAccount } from "@/lib/journal/accountAnalytics";

export default function SharedJournalReport() {
  const { token = "" } = useParams();
  const [account, setAccount] = useState<ConnectedAccount | null>(null);
  const [trades, setTrades] = useState<AccountTrade[]>([]);
  const [snapshots, setSnapshots] = useState<BalanceSnapshot[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true); setError("");
      try {
        const endpoint = `https://${import.meta.env.VITE_SUPABASE_PROJECT_ID}.supabase.co/functions/v1/shared-journal-report?token=${encodeURIComponent(token)}`;
        const response = await fetch(endpoint, { headers: { apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY } });
        const data = await response.json();
        if (!response.ok) throw new Error(typeof data.error === "string" ? data.error : "This report could not be loaded.");
        if (!active) return;
        const owner = data.account;
        setAccount({ id: token, nickname: String(owner.nickname), platform: owner.platform === "MT4" ? "MT4" : "MT5", brokerName: String(owner.broker_name), accountNumber: "", currency: String(owner.currency), lastSyncedAt: typeof owner.last_synced_at === "string" ? owner.last_synced_at : null, shareEnabled: true, shareToken: token, createdAt: "" });
        setTrades((data.trades ?? []).map((row: Record<string, unknown>, index: number) => ({
          id: `shared-${index}`, accountId: token, ticket: "", symbol: String(row.symbol), direction: row.direction === "short" ? "short" as const : "long" as const,
          volume: Number(row.volume), openTime: String(row.open_time), closeTime: String(row.close_time), openPrice: Number(row.open_price), closePrice: Number(row.close_price),
          sl: null, tp: null, profit: Number(row.profit), commission: Number(row.commission), swap: Number(row.swap), magicNumber: "", comment: "",
          notes: String(row.notes ?? ""), tags: Array.isArray(row.tags) ? row.tags.filter((tag): tag is string => typeof tag === "string") : [],
        })));
        setSnapshots((data.snapshots ?? []).map((row: Record<string, unknown>) => ({ accountId: token, balance: Number(row.balance), equity: Number(row.equity), syncedAt: String(row.synced_at) })));
      } catch (reason) { if (active) setError(reason instanceof Error ? reason.message : "This report could not be loaded."); }
      finally { if (active) setLoading(false); }
    }
    void load();
    return () => { active = false; };
  }, [token]);

  return <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
    <header className="modern-surface rounded-2xl p-5 sm:p-7"><div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between"><div className="flex items-start gap-4"><div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><BarChart3 className="h-6 w-6" /></div><div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">MIA FX Labs · Shared report</p><h1 className="mt-1 font-display text-3xl text-foreground">{loading ? "Trading performance" : account?.nickname ?? "Unavailable report"}</h1><p className="mt-2 text-sm text-muted-foreground">Read-only account analytics. Notes and tags are included by the owner’s choice.</p></div></div><div className="flex items-center gap-2 text-xs text-muted-foreground"><ShieldCheck className="h-4 w-4 text-primary" /> Account number, tickets, comments and magic numbers hidden</div></div></header>
    <div className="mt-5">{loading ? <section className="modern-surface flex flex-col items-center rounded-2xl py-20"><Loader2 className="h-7 w-7 animate-spin text-primary" /><p className="mt-3 text-sm text-muted-foreground">Loading shared report…</p></section> : error || !account ? <section className="modern-surface rounded-2xl px-5 py-16 text-center"><LockKeyhole className="mx-auto h-8 w-8 text-muted-foreground" /><h2 className="mt-3 text-xl text-foreground">Report unavailable</h2><p className="mt-2 text-sm text-muted-foreground">{error || "This report is private or no longer available."}</p><Link to="/" className="mt-5 inline-flex text-sm text-primary underline underline-offset-4">Return to MIA FX Labs</Link></section> : <AnalyticsDashboard accounts={[account]} trades={trades} snapshots={snapshots} selection={account.id} onSelectionChange={() => undefined} readOnly />}</div>
  </main>;
}
