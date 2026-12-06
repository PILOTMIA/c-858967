import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import AccountManager from "./AccountManager";
import AnalyticsDashboard from "./AnalyticsDashboard";
import CsvImport from "./CsvImport";
import { loadConnectedAccounts } from "@/lib/journal/accountData";
import type { AccountTrade, BalanceSnapshot, ConnectedAccount } from "@/lib/journal/accountAnalytics";
import { browserSyncEnvironment, startLiveSync, supportsPublisher } from "@/lib/journal/liveSync";

export default function AccountAnalytics() {
  const [accounts, setAccounts] = useState<ConnectedAccount[]>([]);
  const [trades, setTrades] = useState<AccountTrade[]>([]);
  const [snapshots, setSnapshots] = useState<BalanceSnapshot[]>([]);
  const [selection, setSelection] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [liveSync, setLiveSync] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const inFlight = useRef<Promise<void> | null>(null);
  const mounted = useRef(false);

  const load = useCallback(async () => {
    if (inFlight.current) return inFlight.current;
    setRefreshing(true);
    const request = (async () => {
      try {
        const result = await loadConnectedAccounts();
        if (!mounted.current) return;
        setError("");
        setAccounts(result.accounts); setTrades(result.trades); setSnapshots(result.snapshots);
        setSelection(current => result.accounts.some(account => account.id === current) || result.accounts.some(account => `currency:${account.currency}` === current) ? current : result.accounts[0]?.id ?? "");
      } catch (reason) {
        if (mounted.current) setError(reason instanceof Error ? reason.message : "Account analytics could not be loaded.");
      } finally {
        inFlight.current = null;
        if (mounted.current) { setLoading(false); setRefreshing(false); }
      }
    })();
    inFlight.current = request;
    return request;
  }, []);
  useEffect(() => { mounted.current = true; void load(); return () => { mounted.current = false; }; }, [load]);
  const hasPublisher = accounts.some(account => supportsPublisher(account.platform));
  useEffect(() => {
    if (!liveSync || !hasPublisher) return;
    return startLiveSync(load, browserSyncEnvironment());
  }, [liveSync, hasPublisher, load]);

  function viewAccount(id: string) {
    setSelection(id);
    window.setTimeout(() => document.getElementById("account-analytics")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  }
  const singleSelected = accounts.some(account => account.id === selection);
  const importAccount = singleSelected ? selection : accounts[0]?.id;

  return <div className="mt-5 space-y-5">
    <ol className="grid gap-2 rounded-2xl border border-border/70 bg-background/40 p-3 sm:grid-cols-3" aria-label="Account analytics steps">
      <li className="rounded-lg px-3 py-2"><span className="text-xs font-semibold text-primary">1 · Add your account</span><p className="mt-1 text-xs text-muted-foreground">Create a private MT4 or MT5 connection.</p></li>
      <li className="rounded-lg px-3 py-2"><span className="text-xs font-semibold text-primary">2 · Bring in your history</span><p className="mt-1 text-xs text-muted-foreground">Use the Publisher EA or a CSV import.</p></li>
      <li className="rounded-lg px-3 py-2"><span className="text-xs font-semibold text-primary">3 · Review and reflect</span><p className="mt-1 text-xs text-muted-foreground">Start with Overview, then explore Performance &amp; COT and Trade Log.</p></li>
    </ol>
    <AccountManager accounts={accounts} onChanged={load} onView={viewAccount} liveSync={liveSync && hasPublisher} onLiveSyncChange={setLiveSync} refreshing={refreshing} />
    {error && <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-warning/40 bg-warning/10 p-4"><p className="text-sm text-foreground">{error} {accounts.length > 0 ? "Showing previously loaded records." : ""}</p><Button size="sm" variant="outline" disabled={refreshing} onClick={() => void load()}><RefreshCw className="mr-2 h-4 w-4" /> Try again</Button></div>}
    {loading ? <section className="modern-surface flex flex-col items-center rounded-2xl px-5 py-16 text-center"><Loader2 className="h-6 w-6 animate-spin text-primary" /><p className="mt-3 text-sm text-muted-foreground">Loading your private account analytics…</p></section> : accounts.length > 0 && <div id="account-analytics" className="scroll-mt-24 space-y-5">
      <div className="flex flex-col gap-3 rounded-2xl border border-border/70 bg-background/40 p-4 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-sm font-semibold text-foreground">Manual fallback import</p><p className="mt-1 text-xs text-muted-foreground">Import into {accounts.find(account => account.id === importAccount)?.nickname}. Select an individual account below to change the destination.</p></div>{importAccount && <CsvImport accountId={importAccount} onImported={load} />}</div>
      <AnalyticsDashboard accounts={accounts} trades={trades} snapshots={snapshots} selection={selection || accounts[0].id} onSelectionChange={setSelection} onChanged={load} />
    </div>}
  </div>;
}
