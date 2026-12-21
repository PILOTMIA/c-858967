import { supabase } from "@/integrations/supabase/client";
import type { AccountTrade, BalanceSnapshot, ConnectedAccount } from "./accountAnalytics";

const functionUrl = (name: string) => `https://${import.meta.env.VITE_SUPABASE_PROJECT_ID}.supabase.co/functions/v1/${name}`;
export const publisherEndpoint = () => functionUrl("ingest-trades");
export const candlesEndpoint = () => functionUrl("ingest-candles");

export async function callAccountFunction<T>(name: string, body: unknown): Promise<T> {
  const { data } = await supabase.auth.getSession();
  const response = await fetch(functionUrl(name), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${data.session?.access_token ?? ""}`,
      apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    },
    body: JSON.stringify(body),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(typeof payload.error === "string" ? payload.error : "The account service could not complete the request.");
  return payload as T;
}

export function readAccount(row: Record<string, unknown>): ConnectedAccount {
  return {
    id: String(row.id), nickname: String(row.nickname), platform: row.platform === "MT4" ? "MT4" : "MT5",
    brokerName: String(row.broker_name), accountNumber: String(row.account_number), currency: String(row.currency),
    lastSyncedAt: typeof row.last_synced_at === "string" ? row.last_synced_at : null,
    shareEnabled: row.share_enabled === true, shareToken: String(row.share_token), createdAt: String(row.created_at),
  };
}

export function readAccountTrade(row: Record<string, unknown>): AccountTrade {
  const number = (value: unknown, fallback = 0) => typeof value === "number" && Number.isFinite(value) ? value : Number(value ?? fallback);
  const nullable = (value: unknown) => value == null ? null : number(value);
  return {
    id: String(row.id), accountId: String(row.account_id), ticket: String(row.ticket), symbol: String(row.symbol).toUpperCase(),
    direction: row.direction === "short" ? "short" : "long", volume: number(row.volume),
    openTime: String(row.open_time), closeTime: String(row.close_time), openPrice: number(row.open_price), closePrice: number(row.close_price),
    sl: nullable(row.sl), tp: nullable(row.tp), profit: number(row.profit), commission: number(row.commission), swap: number(row.swap),
    magicNumber: String(row.magic_number ?? ""), comment: String(row.comment ?? ""), notes: String(row.notes ?? ""),
    tags: Array.isArray(row.tags) ? row.tags.filter((tag): tag is string => typeof tag === "string").slice(0, 20) : [],
    originalStop: nullable(row.original_stop), originalTarget: nullable(row.original_target), planStop: nullable(row.plan_stop), planTarget: nullable(row.plan_target),
    closeReason: row.close_reason === "stop" || row.close_reason === "target" || row.close_reason === "manual" ? row.close_reason : null,
    scaledIn: typeof row.scaled_in === "boolean" ? row.scaled_in : null, replayReady: row.replay_ready === true,
  };
}

export function readSnapshot(row: Record<string, unknown>): BalanceSnapshot {
  return { accountId: String(row.account_id), balance: Number(row.balance), equity: Number(row.equity), syncedAt: String(row.synced_at) };
}

const accountColumns = "id, nickname, platform, broker_name, account_number, currency, last_synced_at, share_enabled, share_token, created_at";
const tradeColumns = "id, account_id, ticket, symbol, direction, volume, open_time, close_time, open_price, close_price, sl, tp, profit, commission, swap, magic_number, comment, notes, tags, original_stop, original_target, plan_stop, plan_target, close_reason, scaled_in, replay_ready";
const snapshotColumns = "account_id, balance, equity, synced_at";

async function allRows(table: "journal_account_trades" | "journal_balance_snapshots", columns: string, accountIds: string[], orderColumn: string) {
  const rows: Record<string, unknown>[] = [];
  const pageSize = 1000;
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await supabase.from(table).select(columns).in("account_id", accountIds).order(orderColumn, { ascending: true }).range(from, from + pageSize - 1);
    if (error) throw new Error("Your account analytics could not be loaded.");
    const page = (data ?? []) as unknown as Record<string, unknown>[];
    rows.push(...page);
    if (page.length < pageSize) return rows;
  }
}

export async function loadConnectedAccounts() {
  const { data, error } = await supabase.from("journal_accounts").select(accountColumns).order("created_at", { ascending: false });
  if (error) throw new Error("Your connected accounts could not be loaded.");
  const accounts = ((data ?? []) as unknown as Record<string, unknown>[]).map(readAccount);
  if (!accounts.length) return { accounts, trades: [] as AccountTrade[], snapshots: [] as BalanceSnapshot[] };
  const ids = accounts.map(account => account.id);
  const [tradeRows, snapshotRows] = await Promise.all([
    allRows("journal_account_trades", tradeColumns, ids, "close_time"),
    allRows("journal_balance_snapshots", snapshotColumns, ids, "synced_at"),
  ]);
  return { accounts, trades: tradeRows.map(readAccountTrade), snapshots: snapshotRows.map(readSnapshot) };
}

export type TradeCandleSet = { kind: "life" | "context"; timeframe: string; candles: unknown; complete: boolean };
/** Candles saved around one closed trade. Row-level rules return only the signed-in member's own. */
export async function loadTradeCandles(tradeId: string): Promise<TradeCandleSet[]> {
  const { data, error } = await supabase.from("journal_trade_candles").select("kind, timeframe, candles, complete").eq("trade_id", tradeId);
  if (error) throw new Error("The candles for this trade could not be loaded.");
  return (data ?? []).map(row => ({ kind: row.kind === "context" ? "context" : "life", timeframe: String(row.timeframe), candles: row.candles, complete: row.complete === true }));
}

export async function savePlanLevels(tradeId: string, planStop: number | null, planTarget: number | null) {
  const { error } = await supabase.from("journal_account_trades").update({ plan_stop: planStop, plan_target: planTarget }).eq("id", tradeId);
  if (error) throw new Error("Your planned levels could not be saved.");
}
