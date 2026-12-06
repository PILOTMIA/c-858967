import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { loadConnectedAccounts } from "@/lib/journal/accountData";
import { loadRoadmap, saveRoadmap } from "@/lib/journal/roadmapData";
import { newRoadmap, type RoadmapPlan } from "@/lib/journal/compoundingRoadmap";
import { browserSyncEnvironment, startLiveSync } from "@/lib/journal/liveSync";
import type { BalanceSnapshot, ConnectedAccount } from "@/lib/journal/accountAnalytics";
import CompoundingRoadmap from "./CompoundingRoadmap";

export default function JournalCompounding({ ownerId }: { ownerId: string }) {
  const [plan, setPlan] = useState<RoadmapPlan | null>(null);
  const [accounts, setAccounts] = useState<ConnectedAccount[]>([]);
  const [snapshots, setSnapshots] = useState<BalanceSnapshot[]>([]);
  const [error, setError] = useState("");
  const [accountError, setAccountError] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [live, setLive] = useState(false);
  const mounted = useRef(false);
  const inFlight = useRef<Promise<void> | null>(null);
  const refresh = useCallback(async () => {
    if (inFlight.current) return inFlight.current;
    setRefreshing(true);
    const request = (async () => {
      try {
        const result = await loadConnectedAccounts();
        if (mounted.current) { setAccounts(result.accounts); setSnapshots(result.snapshots); setAccountError(""); }
      } catch { if (mounted.current) setAccountError("Account balances could not refresh. Previous observations are retained; manual tracking still works."); }
      finally { inFlight.current = null; if (mounted.current) setRefreshing(false); }
    })();
    inFlight.current = request;
    return request;
  }, []);
  const load = useCallback(async () => {
    setError("");
    try { const saved = await loadRoadmap(ownerId); if (mounted.current) setPlan(saved ?? newRoadmap()); }
    catch (reason) { if (mounted.current) setError(reason instanceof Error ? reason.message : "Your plan could not load."); }
  }, [ownerId]);
  useEffect(() => { mounted.current = true; void load(); void refresh(); return () => { mounted.current = false; }; }, [load, refresh]);
  useEffect(() => { if (live) return startLiveSync(refresh, browserSyncEnvironment()); }, [live, refresh]);
  return <div>
    <details className="mt-5 rounded-xl border border-border/70 bg-background/40 p-4">
      <summary className="cursor-pointer text-sm font-semibold text-foreground">Connected-account balance options</summary>
      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">Optional: refresh an observed account balance for lot estimates. Syncing never completes a session.</p>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3"><label className="flex items-center gap-2 text-sm text-foreground"><Switch checked={live} onCheckedChange={setLive} aria-label="Refresh roadmap account balance automatically" />Auto-refresh account balance</label><Button variant="outline" size="sm" disabled={refreshing} onClick={() => void refresh()}><RefreshCw className={`mr-2 h-4 w-4 ${refreshing ? "animate-spin motion-reduce:animate-none" : ""}`} />{refreshing ? "Refreshing…" : "Refresh balance"}</Button></div>
    </details>
    {accountError && <p role="alert" className="mt-3 rounded-lg border border-warning/40 bg-warning/10 p-3 text-sm text-foreground">{accountError}</p>}
    {error ? <div role="alert" className="mt-5 space-y-3"><p className="text-sm text-destructive">{error}</p><Button variant="outline" onClick={() => void load()}>Try loading your plan again</Button></div> : plan ? <CompoundingRoadmap key={ownerId} initialPlan={plan} accounts={accounts} snapshots={snapshots} onSave={next => saveRoadmap(ownerId, next)} /> : <div className="flex items-center justify-center gap-2 py-16 text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin" />Loading your private plan…</div>}
  </div>;
}