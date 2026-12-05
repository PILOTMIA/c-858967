import { corsHeaders, admin, json } from "../_shared/journal/server.ts";

Deno.serve(async req => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "GET") return json({ error: "Method not allowed." }, 405);
  const token = new URL(req.url).searchParams.get("token") ?? "";
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(token)) return json({ error: "Report not found." }, 404);

  const db = admin();
  const { data: account } = await db.from("journal_accounts")
    .select("id, nickname, platform, broker_name, currency, last_synced_at, share_enabled")
    .eq("share_token", token).eq("share_enabled", true).maybeSingle();
  if (!account) return json({ error: "This report is private or no longer available." }, 404);

  async function everyRow(table: "journal_account_trades" | "journal_balance_snapshots", columns: string, order: string) {
    const rows: unknown[] = [];
    for (let from = 0; ; from += 1000) {
      const { data, error } = await db.from(table).select(columns).eq("account_id", account.id).order(order, { ascending: true }).range(from, from + 999);
      if (error) throw new Error("read failed");
      rows.push(...(data ?? []));
      if (!data || data.length < 1000) return rows;
    }
  }
  let trades: unknown[]; let snapshots: unknown[];
  try {
    [trades, snapshots] = await Promise.all([
      everyRow("journal_account_trades", "symbol, direction, volume, open_time, close_time, open_price, close_price, profit, commission, swap, notes, tags", "close_time"),
      everyRow("journal_balance_snapshots", "balance, equity, synced_at", "synced_at"),
    ]);
  } catch { return json({ error: "The report could not be loaded." }, 500); }
  // Notes and tags are intentionally shared by owner choice. Omit account number, tickets, comments, magic numbers, hashes and owner ID.
  return json({ account: { ...account, id: undefined }, trades, snapshots });
});
