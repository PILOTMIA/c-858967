import { describe, expect, it } from "bun:test";
import { LIVE_SYNC_INTERVAL_MS, publisherSyncStatus, startLiveSync, supportsPublisher } from "../src/lib/journal/liveSync";

function environment() {
  let tick = () => {};
  let wake = () => {};
  let available = true;
  let interval = 0;
  let cancellations = 0;
  return {
    options: {
      canRefresh: () => available,
      schedule: (callback: () => void, ms: number) => { tick = callback; interval = ms; return () => { cancellations++; }; },
      subscribe: (callback: () => void) => { wake = callback; return () => { cancellations++; }; },
    },
    tick: () => tick(), wake: () => wake(),
    available: (value: boolean) => { available = value; },
    interval: () => interval, cancellations: () => cancellations,
  };
}
const settle = async () => { await Promise.resolve(); await Promise.resolve(); };

describe("journal live sync", () => {
  it("enables Publisher reads for MT4", () => {
    expect(supportsPublisher("MT4")).toBe(true);
  });
  it("preserves Publisher reads for MT5 and rejects unsupported platforms", () => {
    expect(supportsPublisher("MT5")).toBe(true);
    expect(supportsPublisher("MT6")).toBe(false);
  });
  it("reads immediately, then every 15 seconds while enabled", async () => {
    const env = environment(); let reads = 0;
    const stop = startLiveSync(async () => { reads++; }, env.options);
    expect(reads).toBe(1);
    expect(env.interval()).toBe(LIVE_SYNC_INTERVAL_MS);
    expect(env.interval()).toBe(15000);
    await settle(); env.tick();
    expect(reads).toBe(2); stop();
  });
  it("pauses reads while hidden or offline, then resumes immediately on wake", async () => {
    const env = environment(); env.available(false); let reads = 0;
    const stop = startLiveSync(async () => { reads++; }, env.options);
    env.tick(); expect(reads).toBe(0);
    env.available(true); env.wake(); await settle();
    expect(reads).toBe(1); stop();
  });
  it("never overlaps requests", async () => {
    const env = environment(); let reads = 0; let finish = () => {};
    const stop = startLiveSync(() => { reads++; return new Promise<void>(resolve => { finish = resolve; }); }, env.options);
    env.tick(); env.wake(); expect(reads).toBe(1);
    finish(); await settle(); env.tick(); expect(reads).toBe(2);
    finish(); stop();
  });
  it("stopping cancels timers/listeners and prevents further reads", async () => {
    const env = environment(); let reads = 0;
    const stop = startLiveSync(async () => { reads++; }, env.options);
    await settle(); stop(); env.tick(); env.wake();
    expect(reads).toBe(1); expect(env.cancellations()).toBe(2);
  });
  it("retries after a failed read", async () => {
    const env = environment(); let reads = 0;
    const stop = startLiveSync(async () => { reads++; if (reads === 1) throw new Error("offline"); }, env.options);
    await settle(); env.tick(); expect(reads).toBe(2); stop();
  });
  it("only marks receiving when observed Publisher data is at most three minutes old", () => {
    const now = Date.parse("2026-12-05T01:43:00Z");
    expect(publisherSyncStatus(null, now).tone).toBe("muted");
    expect(publisherSyncStatus("2026-12-05T01:40:00Z", now).tone).toBe("success");
    expect(publisherSyncStatus("2026-12-05T01:39:59Z", now).tone).toBe("warning");
    expect(publisherSyncStatus("invalid", now).tone).toBe("warning");
    expect(publisherSyncStatus("2026-12-05T01:44:00Z", now).tone).toBe("warning");
  });
});