import { useCallback, useEffect, useState } from "react";
import { Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import AccountManager from "./AccountManager";
import AnalyticsDashboard from "./AnalyticsDashboard";
import CsvImport from "./CsvImport";
import { loadConnectedAccounts } from "@/lib/journal/accountData";
import type { AccountTrade, BalanceSnapshot, ConnectedAccount } from "@/lib/journal/accountAnalytics";

export default function AccountAnalytics() {
  const [accounts, setAccounts] = useState<ConnectedAccount[]>([]);
  const [trades, setTrades] = useState<AccountTrade[]>([]);
  const [snapshots, setSnapshots] = useState<BalanceSnapshot[]>([]);
  const [selection, setSelection] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const result = await loadConnectedAccounts();
      setAccounts(result.accounts); setTrades(result.trades); setSnapshots(result.snapshots);
      setSelection(current => result.accounts.some(account => account.id === current) || result.accounts.some(account => `currency:${account.currency}` === current) ? current : result.accounts[0]?.id ?? "");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Account analytics could not be loaded."); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  function viewAccount(id: string) {
    setSelection(id);
    window.setTimeout(() => document.getElementById("account-analytics")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  }
  const singleSelected = accounts.some(account => account.id === selection);
  const importAccount = singleSelected ? selection : accounts[0]?.id;

  return <div className="mt-5 space-y-5">
    <AccountManager accounts={accounts} onChanged={load} onView={viewAccount} />
    {loading ? <section className="modern-surface flex flex-col items-center rounded-2xl px-5 py-16 text-center"><Loader2 className="h-6 w-6 animate-spin text-primary" /><p className="mt-3 text-sm text-muted-foreground">Loading your private account analytics…</p></section> : error ? <section className="modern-surface rounded-2xl px-5 py-12 text-center"><p className="text-foreground">{error}</p><Button className="mt-4" variant="outline" onClick={() => { setLoading(true); void load(); }}><RefreshCw className="mr-2 h-4 w-4" /> Try again</Button></section> : accounts.length > 0 && <div id="account-analytics" className="scroll-mt-24 space-y-5">
      <div className="flex flex-col gap-3 rounded-2xl border border-border/70 bg-background/40 p-4 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-sm font-semibold text-foreground">Manual fallback import</p><p className="mt-1 text-xs text-muted-foreground">Import into {accounts.find(account => account.id === importAccount)?.nickname}. Select an individual account below to change the destination.</p></div>{importAccount && <CsvImport accountId={importAccount} onImported={load} />}</div>
      <AnalyticsDashboard accounts={accounts} trades={trades} snapshots={snapshots} selection={selection || accounts[0].id} onSelectionChange={setSelection} onChanged={load} />
    </div>}
  </div>;
}
