export type AccountPlatform = "MT4" | "MT5";
export type ConnectedAccount = {
  id: string;
  nickname: string;
  platform: AccountPlatform;
  brokerName: string;
  accountNumber: string;
  currency: string;
  lastSyncedAt: string | null;
  shareEnabled: boolean;
  shareToken: string;
  createdAt: string;
};
export type AccountTrade = {
  id: string;
  accountId: string;
  ticket: string;
  symbol: string;
  direction: "long" | "short";
  volume: number;
  openTime: string;
  closeTime: string;
  openPrice: number;
  closePrice: number;
  sl: number | null;
  tp: number | null;
  profit: number;
  commission: number;
  swap: number;
  magicNumber: string;
  comment: string;
  notes: string;
  tags: string[];
  // Publisher v2 details. Absent on CSV imports, the v1 publisher and shared reports.
  originalStop?: number | null;
  originalTarget?: number | null;
  planStop?: number | null;
  planTarget?: number | null;
  closeReason?: "stop" | "target" | "manual" | null;
  scaledIn?: boolean | null;
  replayReady?: boolean;
};
export type BalanceSnapshot = { accountId: string; balance: number; equity: number; syncedAt: string };
export type AnalyticsFilters = { from: string; to: string; symbol: string; direction: string; magic: string; tag?: string };

export const netProfit = (trade: Pick<AccountTrade, "profit" | "commission" | "swap">) => trade.profit + trade.commission + trade.swap;
export const emptyFilters: AnalyticsFilters = { from: "", to: "", symbol: "all", direction: "all", magic: "all", tag: "all" };

export function accountStatus(lastSyncedAt: string | null, now = Date.now()) {
  if (!lastSyncedAt) return { label: "Waiting for data", tone: "muted" as const };
  const age = now - new Date(lastSyncedAt).getTime();
  if (!Number.isFinite(age) || age > 24 * 60 * 60 * 1000) return { label: "Stale", tone: "warning" as const };
  return { label: "Connected", tone: "success" as const };
}

export function filterAccountTrades(trades: AccountTrade[], filters: AnalyticsFilters) {
  const from = filters.from ? new Date(`${filters.from}T00:00:00Z`).getTime() : -Infinity;
  const to = filters.to ? new Date(`${filters.to}T23:59:59.999Z`).getTime() : Infinity;
  return trades.filter(trade => {
    const closed = new Date(trade.closeTime).getTime();
    return closed >= from && closed <= to
      && (filters.symbol === "all" || trade.symbol === filters.symbol)
      && (filters.direction === "all" || trade.direction === filters.direction)
      && (filters.magic === "all" || (trade.magicNumber || "No magic number") === filters.magic)
      && (!filters.tag || filters.tag === "all" || trade.tags.some(tag => tag.toLowerCase() === filters.tag!.toLowerCase()));
  });
}

export type PerformanceGroup = { key: string; trades: number; net: number; wins: number; winRate: number };
function grouped(trades: AccountTrade[], key: (trade: AccountTrade) => string): PerformanceGroup[] {
  const groups = new Map<string, AccountTrade[]>();
  for (const trade of trades) {
    const value = key(trade);
    groups.set(value, [...(groups.get(value) ?? []), trade]);
  }
  return Array.from(groups, ([name, rows]) => {
    const net = rows.reduce((sum, row) => sum + netProfit(row), 0);
    const wins = rows.filter(row => netProfit(row) > 0).length;
    return { key: name, trades: rows.length, net, wins, winRate: rows.length ? wins / rows.length * 100 : 0 };
  }).sort((a, b) => b.net - a.net);
}

export function calculateAnalytics(trades: AccountTrade[], snapshots: BalanceSnapshot[]) {
  const ordered = [...trades].sort((a, b) => a.closeTime.localeCompare(b.closeTime));
  const values = ordered.map(netProfit);
  const wins = values.filter(value => value > 0);
  const losses = values.filter(value => value < 0);
  const grossWin = wins.reduce((sum, value) => sum + value, 0);
  const grossLoss = Math.abs(losses.reduce((sum, value) => sum + value, 0));
  const net = values.reduce((sum, value) => sum + value, 0);
  const best = ordered.length ? ordered.reduce((current, row) => netProfit(row) > netProfit(current) ? row : current) : null;
  const worst = ordered.length ? ordered.reduce((current, row) => netProfit(row) < netProfit(current) ? row : current) : null;
  const validHolds = ordered.map(row => new Date(row.closeTime).getTime() - new Date(row.openTime).getTime()).filter(value => Number.isFinite(value) && value >= 0);

  const curve = [...snapshots].sort((a, b) => a.syncedAt.localeCompare(b.syncedAt));
  let peak = -Infinity;
  let maxDrawdown = 0;
  let maxDrawdownPct: number | null = null;
  for (const point of curve) {
    peak = Math.max(peak, point.equity);
    const drawdown = Math.max(0, peak - point.equity);
    maxDrawdown = Math.max(maxDrawdown, drawdown);
    if (peak > 0) {
      const pct = drawdown / peak * 100;
      maxDrawdownPct = Math.max(maxDrawdownPct ?? 0, pct);
    }
  }

  return {
    trades: ordered.length,
    net,
    wins: wins.length,
    losses: losses.length,
    winRate: ordered.length ? wins.length / ordered.length * 100 : null,
    profitFactor: grossLoss > 0 ? grossWin / grossLoss : null,
    averageWin: wins.length ? grossWin / wins.length : null,
    averageLoss: losses.length ? grossLoss / losses.length : null,
    expectancy: ordered.length ? net / ordered.length : null,
    best,
    worst,
    maxDrawdown: curve.length ? maxDrawdown : null,
    maxDrawdownPct: curve.length ? maxDrawdownPct : null,
    averageHoldMs: validHolds.length ? validHolds.reduce((sum, value) => sum + value, 0) / validHolds.length : null,
    bySymbol: grouped(ordered, row => row.symbol),
    byDay: grouped(ordered, row => ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][new Date(row.closeTime).getUTCDay()]),
    byHour: grouped(ordered, row => `${String(new Date(row.closeTime).getUTCHours()).padStart(2, "0")}:00 UTC`),
    byMagic: grouped(ordered, row => row.magicNumber || "No magic number"),
    daily: grouped(ordered, row => row.closeTime.slice(0, 10)),
  };
}

/** Combines only accounts with the same currency. Each account joins the curve at its first snapshot. */
export function combineSnapshots(groups: BalanceSnapshot[][]) {
  const perAccount = groups.map(rows => [...rows].sort((a, b) => a.syncedAt.localeCompare(b.syncedAt)));
  const days = Array.from(new Set(perAccount.flatMap(rows => rows.map(row => row.syncedAt.slice(0, 10))))).sort();
  return days.map(day => {
    let balance = 0;
    let equity = 0;
    let included = 0;
    for (const rows of perAccount) {
      const eligible = rows.filter(row => row.syncedAt.slice(0, 10) <= day);
      const latest = eligible.at(-1);
      if (!latest) continue;
      balance += latest.balance;
      equity += latest.equity;
      included += 1;
    }
    return { accountId: "combined", balance, equity, syncedAt: `${day}T23:59:59.999Z`, accounts: included };
  }).filter(row => row.accounts > 0).map(({ accountId, balance, equity, syncedAt }) => ({ accountId, balance, equity, syncedAt }));
}

export function formatHold(milliseconds: number | null) {
  if (milliseconds == null) return "—";
  const minutes = milliseconds / 60000;
  if (minutes < 60) return `${Math.round(minutes)} min`;
  if (minutes < 1440) return `${(minutes / 60).toFixed(1)} hr`;
  return `${(minutes / 1440).toFixed(1)} days`;
}

export function parseCsv(text: string) {
  const rows: string[][] = [];
  let row: string[] = [];
  let value = "";
  let quoted = false;
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (quoted) {
      if (char === '"' && text[index + 1] === '"') { value += '"'; index += 1; }
      else if (char === '"') quoted = false;
      else value += char;
    } else if (char === '"') quoted = true;
    else if (char === ",") { row.push(value); value = ""; }
    else if (char === "\n") { row.push(value.replace(/\r$/, "")); rows.push(row); row = []; value = ""; }
    else value += char;
  }
  if (quoted) throw new Error("The CSV has an unfinished quoted field.");
  if (value || row.length) { row.push(value.replace(/\r$/, "")); rows.push(row); }
  return rows.filter(cells => cells.some(cell => cell.trim() !== ""));
}

export const CSV_FIELDS = [
  { key: "ticket", label: "Ticket", required: true, aliases: ["ticket", "order", "order id", "position", "position id"] },
  { key: "symbol", label: "Symbol", required: true, aliases: ["symbol", "instrument", "pair"] },
  { key: "type", label: "Type", required: true, aliases: ["type", "direction", "side"] },
  { key: "volume", label: "Volume", required: true, aliases: ["volume", "lots", "lot size", "size"] },
  { key: "open_time", label: "Open time", required: true, aliases: ["open time", "open_time", "opentime", "open date"] },
  { key: "close_time", label: "Close time", required: true, aliases: ["close time", "close_time", "closetime", "close date"] },
  { key: "open_price", label: "Open price", required: true, aliases: ["open price", "open_price", "openprice"] },
  { key: "close_price", label: "Close price", required: true, aliases: ["close price", "close_price", "closeprice"] },
  { key: "sl", label: "Stop loss", required: false, aliases: ["sl", "stop loss", "s/l"] },
  { key: "tp", label: "Take profit", required: false, aliases: ["tp", "take profit", "t/p"] },
  { key: "profit", label: "Profit", required: true, aliases: ["profit", "net profit", "p/l", "pnl"] },
  { key: "commission", label: "Commission", required: false, aliases: ["commission", "commissions"] },
  { key: "swap", label: "Swap", required: false, aliases: ["swap", "swaps", "rollover"] },
  { key: "magic_number", label: "Magic number", required: false, aliases: ["magic number", "magic_number", "magic"] },
  { key: "comment", label: "Comment", required: false, aliases: ["comment", "comments"] },
] as const;
export type CsvField = typeof CSV_FIELDS[number]["key"];
export type CsvMapping = Partial<Record<CsvField, number>>;

export function suggestCsvMapping(headers: string[]): CsvMapping {
  const normalised = headers.map(header => header.trim().toLowerCase().replace(/^\uFEFF/, ""));
  return Object.fromEntries(CSV_FIELDS.map(field => {
    const index = normalised.findIndex(header => (field.aliases as readonly string[]).includes(header));
    return [field.key, index >= 0 ? index : undefined];
  })) as CsvMapping;
}

export function mapCsvRows(rows: string[][], mapping: CsvMapping) {
  const missing = CSV_FIELDS.filter(field => field.required && mapping[field.key] == null);
  if (missing.length) return { trades: [], errors: [`Map the required columns: ${missing.map(field => field.label).join(", ")}.`] };
  const errors: string[] = [];
  const trades: Record<string, unknown>[] = [];
  rows.slice(1, 1001).forEach((cells, index) => {
    const line = index + 2;
    const get = (key: CsvField) => mapping[key] == null ? "" : (cells[mapping[key]!] ?? "").trim();
    const numeric = (key: CsvField, optional = false) => {
      const raw = get(key);
      if (!raw && optional) return key === "sl" || key === "tp" ? null : 0;
      const value = Number(raw.replace(/[$£€,\s]/g, ""));
      if (!Number.isFinite(value)) throw new Error(`${CSV_FIELDS.find(field => field.key === key)?.label} must be a number.`);
      return value;
    };
    try {
      const type = get("type").toLowerCase();
      if (!["buy", "sell", "long", "short"].includes(type)) throw new Error("Type must be buy, sell, long or short.");
      if (!get("ticket") || !get("symbol")) throw new Error("Ticket and symbol are required.");
      if (!get("open_time") || !get("close_time")) throw new Error("Open and close times are required.");
      const volume = numeric("volume");
      if (volume <= 0) throw new Error("Volume must be greater than zero.");
      const openPrice = numeric("open_price");
      const closePrice = numeric("close_price");
      if (openPrice < 0 || closePrice < 0) throw new Error("Prices cannot be negative.");
      trades.push({
        ticket: get("ticket"), symbol: get("symbol").toUpperCase(), type, volume,
        open_time: get("open_time"), close_time: get("close_time"), open_price: openPrice, close_price: closePrice,
        sl: numeric("sl", true), tp: numeric("tp", true), profit: numeric("profit"),
        commission: numeric("commission", true), swap: numeric("swap", true),
        magic_number: get("magic_number"), comment: get("comment"),
      });
    } catch (error) {
      if (errors.length < 12) errors.push(`Row ${line}: ${error instanceof Error ? error.message : "Invalid trade."}`);
    }
  });
  if (rows.length - 1 > 1000) errors.push("Only the first 1,000 rows can be imported at once. Split the CSV and import the next part separately.");
  return { trades, errors };
}
