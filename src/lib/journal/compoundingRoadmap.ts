import { z } from "zod";
import { calculateCompounding } from "../compounding";
import { sizePosition } from "../positionSizing";
import type { BalanceSnapshot } from "./accountAnalytics";

export const roadmapSchema = z.object({
  version: z.literal(1),
  startingBalance: z.number().positive().max(1e12),
  growthPercent: z.number().min(-100).max(100),
  riskPercent: z.number().min(0).max(100),
  withdrawalPercent: z.number().min(0).max(100),
  accountId: z.string().max(100),
  currency: z.string().regex(/^[A-Z]{3}$/),
  market: z.string().min(1).max(30),
  stopPips: z.number().positive().max(1e7),
  pipCost: z.number().positive().max(1e9).nullable(),
  lotStep: z.number().positive().max(100),
  minLot: z.number().positive().max(100),
  maxLot: z.number().positive().max(1e6),
  feePerLot: z.number().min(0).max(1e9),
  sessions: z.array(z.object({
    balance: z.number().min(0).max(1e12),
    recordedAt: z.string().datetime(),
    source: z.enum(["manual", "snapshot"]),
    snapshotAt: z.string().datetime().nullable(),
  })).max(60),
}).refine(value => value.maxLot >= value.minLot, { message: "Maximum lot must be at least the minimum lot." });

export type RoadmapPlan = z.infer<typeof roadmapSchema>;
export const newRoadmap = (): RoadmapPlan => ({
  version: 1, startingBalance: 50, growthPercent: 2, riskPercent: 1, withdrawalPercent: 0,
  accountId: "", currency: "USD", market: "EURUSD", stopPips: 20, pipCost: null,
  lotStep: 0.01, minLot: 0.01, maxLot: 100, feePerLot: 0, sessions: [],
});

export function roadmapRows(plan: RoadmapPlan) {
  const valid = roadmapSchema.parse(plan);
  const retainedGrowth = valid.growthPercent > 0 ? valid.growthPercent * (1 - valid.withdrawalPercent / 100) : valid.growthPercent;
  return calculateCompounding({ startingBalance: valid.startingBalance, returnPercent: retainedGrowth, sessions: 60, riskPercent: valid.riskPercent, tradesPerSession: 1 }).slice(1).map(row => {
    const gain = row.openingBalance * valid.growthPercent / 100;
    const withdrawal = Math.max(0, gain) * valid.withdrawalPercent / 100;
    const actual = valid.sessions[row.session - 1] ?? null;
    return { session: row.session, openingBalance: row.openingBalance, gain, withdrawal, target: row.balance, actual, lots: roadmapLotSize(row.openingBalance, valid) };
  });
}

/** Account-currency pip cost is supplied by the user, not inferred for gold/broker symbols. */
export function roadmapLotSize(balance: number, plan: RoadmapPlan) {
  if (plan.pipCost == null) return null;
  return sizePosition(balance * plan.riskPercent / 100, {
    stopPips: plan.stopPips, bufferPips: 0, feePerLot: plan.feePerLot,
    contract: plan.pipCost, pip: 1, quoteToUsd: 1,
    lotStep: plan.lotStep, minLot: plan.minLot, maxLot: plan.maxLot,
  });
}

export function latestRoadmapSnapshot(snapshots: BalanceSnapshot[], accountId: string) {
  return snapshots.filter(row => row.accountId === accountId && Number.isFinite(row.balance) && row.balance >= 0 && Number.isFinite(Date.parse(row.syncedAt)))
    .sort((a, b) => Date.parse(b.syncedAt) - Date.parse(a.syncedAt))[0] ?? null;
}

export function recordRoadmapSession(plan: RoadmapPlan, balance: number, source: "manual" | "snapshot", snapshotAt: string | null = null, now = new Date().toISOString()) {
  if (plan.sessions.length >= 60) throw new Error("All 60 sessions are recorded.");
  return roadmapSchema.parse({ ...plan, sessions: [...plan.sessions, { balance, source, snapshotAt, recordedAt: now }] });
}