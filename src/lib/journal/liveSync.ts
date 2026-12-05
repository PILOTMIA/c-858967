export const LIVE_SYNC_INTERVAL_MS = 15_000;
export const PUBLISHER_RECENT_MS = 3 * 60_000;

export function supportsPublisher(platform: string) {
  return platform === "MT4" || platform === "MT5";
}

export function publisherSyncStatus(lastSyncedAt: string | null, now = Date.now()) {
  if (!lastSyncedAt) return { label: "Waiting for Publisher", tone: "muted" as const };
  const age = now - Date.parse(lastSyncedAt);
  if (!Number.isFinite(age) || age < 0 || age > PUBLISHER_RECENT_MS) {
    return { label: "No recent Publisher sync", tone: "warning" as const };
  }
  return { label: "Receiving updates", tone: "success" as const };
}

type SyncEnvironment = {
  canRefresh: () => boolean;
  schedule: (tick: () => void, interval: number) => () => void;
  subscribe: (tick: () => void) => () => void;
};

// Reads incoming records only; it never sends trading commands or starts an EA.
export function startLiveSync(refresh: () => Promise<void>, environment: SyncEnvironment) {
  let stopped = false;
  let busy = false;
  const tick = async () => {
    if (stopped || busy || !environment.canRefresh()) return;
    busy = true;
    try { await refresh(); }
    catch { /* The caller displays refresh errors; the next interval may retry. */ }
    finally { busy = false; }
  };
  const cancelTimer = environment.schedule(() => { void tick(); }, LIVE_SYNC_INTERVAL_MS);
  const unsubscribe = environment.subscribe(() => { void tick(); });
  void tick();
  return () => { stopped = true; cancelTimer(); unsubscribe(); };
}

export const browserSyncEnvironment = (): SyncEnvironment => ({
  canRefresh: () => document.visibilityState === "visible" && navigator.onLine,
  schedule: (tick, interval) => {
    const id = window.setInterval(tick, interval);
    return () => window.clearInterval(id);
  },
  subscribe: tick => {
    document.addEventListener("visibilitychange", tick);
    window.addEventListener("online", tick);
    return () => {
      document.removeEventListener("visibilitychange", tick);
      window.removeEventListener("online", tick);
    };
  },
});