import { expect, test } from "bun:test";
import report from "./fixtures/cot-2026-12-01.json";

test("December 1 uploaded COT positions match all 28 stored markets and November 24 changes", async () => {
  const url = process.env.VITE_SUPABASE_URL;
  const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error("Public backend connection is required for report reconciliation");
  const response = await fetch(`${url}/rest/v1/cot_history?select=*&report_date=in.(2026-11-24,2026-12-01)`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` },
  });
  expect(response.ok).toBe(true);
  const rows = await response.json();
  expect(new Set(report.map(row => row.currency)).size).toBe(28);
  for (const expected of report) {
    const current = rows.find((row: typeof expected) => row.currency === expected.currency && row.report_date === "2026-12-01");
    const prior = rows.find((row: typeof expected) => row.currency === expected.currency && row.report_date === "2026-11-24");
    expect(current).toBeDefined();
    expect(prior).toBeDefined();
    for (const field of ["long_positions", "short_positions", "change_long", "change_short"] as const) {
      expect(current[field]).toBe(expected[field]);
    }
    expect(current.net_position).toBe(expected.long_positions - expected.short_positions);
    expect(current.long_positions - prior.long_positions).toBe(expected.change_long);
    expect(current.short_positions - prior.short_positions).toBe(expected.change_short);
    // The existing storage columns retain one decimal place.
    expect(Number(current.pct_long)).toBe(Number((100 * expected.long_positions / (expected.long_positions + expected.short_positions)).toFixed(1)));
    expect(Number(current.pct_short)).toBe(Number((100 * expected.short_positions / (expected.long_positions + expected.short_positions)).toFixed(1)));
    expect(current.source).toBe("verified_upload");
  }
}, 30000);