import { useEffect, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, BarChart3, CalendarDays, ChevronLeft, ChevronRight, Download, NotebookPen, Search, Trophy, X } from "lucide-react";
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import AccountJourney from "./AccountJourney";
import DayInspector from "./DayInspector";
import { closedProfitCurve, dayTrades } from "@/lib/journal/dashboardJourney";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { calculateAnalytics, combineSnapshots, emptyFilters, filterAccountTrades, formatHold, netProfit, type AccountTrade, type AnalyticsFilters, type BalanceSnapshot, type ConnectedAccount, type PerformanceGroup } from "@/lib/journal/accountAnalytics";
import { performanceCsv } from "@/lib/journal/performanceReport";
import TimingPerformance from "./TimingPerformance";
import BehaviorInsights from "./BehaviorInsights";
import ImprovementPlan from "./ImprovementPlan";
import CotAlignmentPanel from "./CotAlignmentPanel";
import TradeTagEditor from "./TradeTagEditor";
import { cleanTags, priceRiskReward, tagPerformance } from "@/lib/journal/tradingInsights";
import { localDate, preferredTimeZone } from "@/lib/journal/tradingSessions";

const selectCls = "h-11 rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20";
const money = (value: number | null, currency: string) => value == null ? "—" : new Intl.NumberFormat(undefined, { style: "currency", currency, maximumFractionDigits: 2 }).format(value);
const dateLabel = (value: string) => new Date(value).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
const dateTimeLabel = (value: string) => new Date(value).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
const netClass = (value: number) => value > 0 ? "text-success" : value < 0 ? "text-destructive" : "text-foreground";

function Metric({ label, value, detail }: { label: string; value: string; detail?: string }) {
  return <div className="rounded-xl border border-border/70 bg-background/45 p-4"><p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">{label}</p><p className="mt-2 break-words font-number text-xl text-foreground sm:text-2xl">{value}</p>{detail && <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{detail}</p>}</div>;
}

function TradeRisk({ trade }: { trade: AccountTrade }) {
  const value = priceRiskReward(trade);
  if (!value) return <p className="rounded-lg border border-border bg-background/40 p-3 text-xs text-muted-foreground">Price R is unavailable because the imported record has no valid stop on the correct side of entry. Target R:R also needs a valid target.</p>;
  return <div className="grid grid-cols-2 gap-3 rounded-lg border border-border bg-background/40 p-3 text-sm"><div><p className="text-xs text-muted-foreground">Realised price R</p><p className="mt-1 font-number font-semibold text-foreground">{value.realisedR.toFixed(2)}R</p></div><div><p className="text-xs text-muted-foreground">Planned reward:risk</p><p className="mt-1 font-number font-semibold text-foreground">{value.plannedRatio == null ? "No valid target" : `1 : ${value.plannedRatio.toFixed(2)}`}</p></div></div>;
}

function PerformanceList({ groups, currency, onFocus }: { groups: PerformanceGroup[]; currency: string; onFocus?: (symbol: string) => void }) {
  const max = Math.max(...groups.map(group => Math.abs(group.net)), 1);
  if (!groups.length) return <p className="py-10 text-center text-sm text-muted-foreground">No closed trades match these filters.</p>;
  return <div className="space-y-3">{groups.slice(0, 12).map(group => <div key={group.key} className="grid grid-cols-[minmax(82px,1fr)_minmax(100px,2fr)_auto] items-center gap-3 sm:grid-cols-[minmax(120px,1fr)_minmax(160px,3fr)_auto]">
    <div className="min-w-0"><div>{onFocus ? <Button variant="link" className="h-auto max-w-full truncate p-0 text-sm" onClick={() => onFocus(group.key)}>{group.key}</Button> : <p className="truncate text-sm font-semibold text-foreground">{group.key}</p>}</div><p className="text-[11px] text-muted-foreground">{group.trades} trades · {group.winRate.toFixed(0)}% wins</p></div>
    <div className="h-2 overflow-hidden rounded-full bg-secondary"><div className={`h-full rounded-full ${group.net >= 0 ? "bg-success" : "bg-destructive"}`} style={{ width: `${Math.max(3, Math.abs(group.net) / max * 100)}%` }} /></div>
    <span className={`font-number text-sm ${netClass(group.net)}`}>{money(group.net, currency)}</span>
  </div>)}</div>;
}

function ProfitCalendar({ groups, currency, onSelectDay, selectedDay }: { groups: PerformanceGroup[]; currency: string; onSelectDay: (day: string) => void; selectedDay: string | null }) {
  const values = useMemo(() => new Map(groups.map(group => [group.key, group])), [groups]);
  const latest = groups.map(group => group.key).sort().at(-1) ?? new Date().toISOString().slice(0, 10);
  const [month, setMonth] = useState(latest.slice(0, 7));
  useEffect(() => { if (groups.length) setMonth(latest.slice(0, 7)); }, [groups.length, latest]);
  const [year, monthNumber] = month.split("-").map(Number);
  const first = new Date(Date.UTC(year, monthNumber - 1, 1));
  const days = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  const offset = (first.getUTCDay() + 6) % 7;
  const cells = Array.from({ length: offset + days }, (_, index) => index < offset ? null : `${month}-${String(index - offset + 1).padStart(2, "0")}`);
  function shift(amount: number) { setMonth(new Date(Date.UTC(year, monthNumber - 1 + amount, 1)).toISOString().slice(0, 7)); }
  return <div>
    <div className="mb-4 flex items-center justify-between"><Button variant="outline" size="icon" onClick={() => shift(-1)} aria-label="Previous calendar month"><ChevronLeft className="h-4 w-4" /></Button><h3 className="font-semibold text-foreground">{first.toLocaleDateString(undefined, { month: "long", year: "numeric", timeZone: "UTC" })}</h3><Button variant="outline" size="icon" onClick={() => shift(1)} aria-label="Next calendar month"><ChevronRight className="h-4 w-4" /></Button></div>
    <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-semibold uppercase text-muted-foreground sm:gap-2">{["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(day => <div key={day} className="pb-1">{day}</div>)}</div>
    <div className="grid grid-cols-7 gap-1 sm:gap-2">{cells.map((day, index) => {
      if (!day) return <div key={`blank-${index}`} />;
      const group = values.get(day);
      const value = group?.net ?? 0;
      return <Button variant="ghost" disabled={!group} onClick={() => onSelectDay(day)} aria-pressed={selectedDay === day} key={day} title={group ? `${day}: ${money(value, currency)} across ${group.trades} trades` : `${day}: No closed trades`} aria-label={group ? `${day}, ${money(value, currency)}, ${group.trades} trades` : `${day}, no closed trades`} className={`h-auto min-w-0 flex min-h-12 flex-col items-center justify-center rounded-md border p-0.5 disabled:opacity-100 sm:min-h-20 sm:p-2 ${selectedDay === day ? "ring-2 ring-primary" : ""} ${group ? value > 0 ? "border-success/30 bg-success/15" : value < 0 ? "border-destructive/30 bg-destructive/15" : "border-border bg-secondary/50" : "border-border/40 bg-background/30"}`}>
        <span className="font-number text-[11px] text-muted-foreground sm:text-xs">{Number(day.slice(-2))}</span>
        {group && <><span className={`mt-0.5 hidden font-number text-xs sm:block ${netClass(value)}`}>{money(value, currency)}</span><span className={`mt-1 h-1.5 w-1.5 rounded-full sm:hidden ${value > 0 ? "bg-success" : value < 0 ? "bg-destructive" : "bg-muted-foreground"}`} /><span className="hidden text-[10px] text-muted-foreground sm:block">{group.trades} trades</span></>}
      </Button>;
    })}</div>
    <p className="mt-3 text-xs text-muted-foreground">Daily net P&amp;L uses close dates in UTC. On phones, green and red dots mark profitable and losing days.</p>
  </div>;
}

export default function AnalyticsDashboard({ accounts, trades, snapshots, selection, onSelectionChange, readOnly = false, onChanged }: {
  accounts: ConnectedAccount[]; trades: AccountTrade[]; snapshots: BalanceSnapshot[]; selection: string;
  onSelectionChange: (selection: string) => void; readOnly?: boolean; onChanged?: () => Promise<void>;
}) {
  const [tab, setTab] = useState("overview");
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [filters, setFilters] = useState<AnalyticsFilters>(emptyFilters);
  const [timeZone, setTimeZone] = useState(preferredTimeZone);
  const [sessionDate, setSessionDate] = useState(() => localDate(new Date(), preferredTimeZone()));
  function changeTimeZone(zone: string) {
    setTimeZone(zone);
    try { localStorage.setItem("journal-time-zone", zone); } catch { /* Keep working without browser storage. */ }
  }
  const [breakdown, setBreakdown] = useState("symbol");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<{ key: "closeTime" | "symbol" | "net"; direction: "asc" | "desc" }>({ key: "closeTime", direction: "desc" });
  const [page, setPage] = useState(1);
  const [noteTrade, setNoteTrade] = useState<AccountTrade | null>(null);
  const [notes, setNotes] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [savingNote, setSavingNote] = useState(false);
  const currencies = Array.from(new Set(accounts.map(account => account.currency))).sort();
  const selectedAccounts = accounts.filter(account => selection.startsWith("currency:") ? account.currency === selection.slice(9) : account.id === selection);
  const accountIds = new Set(selectedAccounts.map(account => account.id));
  const currency = selectedAccounts[0]?.currency ?? "USD";
  const selectedTrades = trades.filter(trade => accountIds.has(trade.accountId));
  const selectedSnapshots = snapshots.filter(snapshot => accountIds.has(snapshot.accountId));
  const filtered = useMemo(() => filterAccountTrades(selectedTrades, filters), [selectedTrades, filters]);
  const curve = selectedAccounts.length > 1 ? combineSnapshots(selectedAccounts.map(account => selectedSnapshots.filter(snapshot => snapshot.accountId === account.id))) : selectedSnapshots;
  const filteredCurve = curve.filter(point => (!filters.from || point.syncedAt.slice(0, 10) >= filters.from) && (!filters.to || point.syncedAt.slice(0, 10) <= filters.to));
  const focused = filters.symbol !== "all" || filters.direction !== "all" || filters.magic !== "all" || (filters.tag && filters.tag !== "all");
  const analytics = useMemo(() => calculateAnalytics(filtered, focused ? [] : filteredCurve), [filtered, filteredCurve, focused]);
  const profitCurve = useMemo(() => closedProfitCurve(filtered), [filtered]);
  function focusPair(symbol: string) { setFilters(current => ({ ...current, symbol })); setSelectedDay(null); setTab("overview"); }
  const symbols = Array.from(new Set(selectedTrades.map(trade => trade.symbol))).sort();
  const magics = Array.from(new Set(selectedTrades.map(trade => trade.magicNumber || "No magic number"))).sort();
  const allTags = Array.from(new Map(selectedTrades.flatMap(trade => trade.tags).map(tag => [tag.trim().toLowerCase(), tag.trim()] as const)).values()).filter(Boolean).sort((a, b) => a.localeCompare(b));
  const query = search.trim().toLowerCase();
  const history = filtered.filter(trade => !query || `${trade.ticket} ${trade.symbol} ${trade.magicNumber} ${trade.comment} ${trade.notes} ${trade.tags.join(" ")}`.toLowerCase().includes(query)).sort((a, b) => {
    const left = sort.key === "net" ? netProfit(a) : sort.key === "symbol" ? a.symbol : a.closeTime;
    const right = sort.key === "net" ? netProfit(b) : sort.key === "symbol" ? b.symbol : b.closeTime;
    const compared = typeof left === "number" && typeof right === "number" ? left - right : String(left).localeCompare(String(right));
    return sort.direction === "asc" ? compared : -compared;
  });
  const pageSize = 10;
  const pages = Math.max(1, Math.ceil(history.length / pageSize));
  const pageRows = history.slice((page - 1) * pageSize, page * pageSize);
  const breakdownGroups = breakdown === "symbol" ? analytics.bySymbol : breakdown === "day" ? analytics.byDay : breakdown === "hour" ? analytics.byHour : breakdown === "tag" ? tagPerformance(filtered) : analytics.byMagic;

  useEffect(() => { setPage(1); }, [search, filters, selection]);
  useEffect(() => { if (page > pages) setPage(pages); }, [page, pages]);
  useEffect(() => { setFilters(emptyFilters); setSearch(""); setPage(1); setSelectedDay(null); }, [selection]);

  function openNotes(trade: AccountTrade) { setNoteTrade(trade); setNotes(trade.notes); setTags(cleanTags(trade.tags)); }
  async function saveNotes() {
    if (!noteTrade || !onChanged) return;
    setSavingNote(true);
    const { error } = await supabase.from("journal_account_trades").update({ notes: notes.slice(0, 5000), tags: cleanTags(tags) }).eq("id", noteTrade.id);
    setSavingNote(false);
    if (error) { toast.error("Could not save the trade note."); return; }
    toast.success("Private trade note saved."); setNoteTrade(null); await onChanged();
  }
  function changeSort(key: typeof sort.key) { setSort(current => ({ key, direction: current.key === key && current.direction === "desc" ? "asc" : "desc" })); }
  function downloadPerformance() {
    const url = URL.createObjectURL(new Blob(["\uFEFF", performanceCsv(filtered, filteredCurve, currency, timeZone, sessionDate)], { type: "text/csv;charset=utf-8;" }));
    const link = document.createElement("a");
    link.href = url; link.download = `journal-performance-${currency}-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click(); window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast.success("Performance summary downloaded. Current filters applied; no trade notes or identifiers included.");
  }

  if (!selectedAccounts.length) return <section className="modern-surface rounded-2xl p-8 text-center"><BarChart3 className="mx-auto h-8 w-8 text-primary" /><h2 className="mt-3 text-xl text-foreground">Choose an account to view analytics</h2><p className="mt-2 text-sm text-muted-foreground">Add an account above, then import a CSV or connect the Publisher EA.</p></section>;

  return <div className="space-y-5">
    <section className="modern-surface rounded-2xl p-4 sm:p-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Performance analytics</p><h2 className="mt-1 text-xl text-foreground">{selectedAccounts.length > 1 ? `Combined ${currency} accounts` : selectedAccounts[0].nickname}</h2><p className="mt-1 text-sm text-muted-foreground">Closed trades · Net P&amp;L includes profit, commission and swap{readOnly ? " · Public read-only report" : ""}</p></div>
        {!readOnly && <div className="flex flex-col gap-3 sm:flex-row sm:items-end"><label className="text-xs font-semibold text-muted-foreground">Account view<select aria-label="Analytics account" className={`${selectCls} mt-1 w-full lg:w-64`} value={selection} onChange={event => onSelectionChange(event.target.value)}>{currencies.map(code => <option key={code} value={`currency:${code}`}>All {code} accounts</option>)}{accounts.map(account => <option key={account.id} value={account.id}>{account.nickname} · {account.currency}</option>)}</select></label><Button variant="outline" disabled={!filtered.length} onClick={downloadPerformance}><Download className="mr-2 h-4 w-4" />Performance CSV</Button></div>}
      </div>
      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <label className="text-xs font-semibold text-muted-foreground">From<input aria-label="Filter from date" type="date" className={`${selectCls} mt-1 w-full`} value={filters.from} onChange={event => setFilters({ ...filters, from: event.target.value })} /></label>
        <label className="text-xs font-semibold text-muted-foreground">To<input aria-label="Filter to date" type="date" className={`${selectCls} mt-1 w-full`} value={filters.to} onChange={event => setFilters({ ...filters, to: event.target.value })} /></label>
        <label className="text-xs font-semibold text-muted-foreground">Symbol<select aria-label="Filter symbol" className={`${selectCls} mt-1 w-full`} value={filters.symbol} onChange={event => setFilters({ ...filters, symbol: event.target.value })}><option value="all">All symbols</option>{symbols.map(symbol => <option key={symbol}>{symbol}</option>)}</select></label>
        <label className="text-xs font-semibold text-muted-foreground">Direction<select aria-label="Filter direction" className={`${selectCls} mt-1 w-full`} value={filters.direction} onChange={event => setFilters({ ...filters, direction: event.target.value })}><option value="all">Long and short</option><option value="long">Long only</option><option value="short">Short only</option></select></label>
        <label className="text-xs font-semibold text-muted-foreground">Custom tag<select aria-label="Filter custom tag" className={`${selectCls} mt-1 w-full`} value={filters.tag ?? "all"} onChange={event => setFilters({ ...filters, tag: event.target.value })}><option value="all">All tags</option>{allTags.map(tag => <option key={tag}>{tag}</option>)}</select></label>
      </div>
      {!readOnly && <details className="mt-4"><summary className="cursor-pointer text-xs font-medium text-muted-foreground">Broker filters{filters.magic !== "all" ? " · Active" : ""}</summary><label className="mt-3 block max-w-xs text-xs font-semibold text-muted-foreground">Magic number<select aria-label="Filter magic number" className={`${selectCls} mt-1 w-full`} value={filters.magic} onChange={event => setFilters({ ...filters, magic: event.target.value })}><option value="all">All magic numbers</option>{magics.map(magic => <option key={magic}>{magic}</option>)}</select></label></details>}
    </section>

    {filters.symbol !== "all" && <div className="flex items-center justify-between gap-3 border-l-2 border-primary bg-primary/10 p-3"><span className="font-semibold text-foreground">Viewing {filters.symbol}</span><Button variant="ghost" size="sm" onClick={() => setFilters(current => ({ ...current, symbol: "all" }))}><X className="mr-1 h-4 w-4" />All pairs</Button></div>}
    {!readOnly && <AccountJourney trades={selectedTrades} onReview={() => setTab("log")} />}
    <Tabs value={tab} onValueChange={setTab}>
      <TabsList className="grid h-auto w-full grid-cols-3"><TabsTrigger value="overview" className="min-w-0 px-1 py-3 text-xs sm:text-sm">Overview</TabsTrigger><TabsTrigger value="performance" className="min-w-0 whitespace-normal px-1 py-3 text-xs sm:text-sm">Performance &amp; COT</TabsTrigger><TabsTrigger value="log" className="min-w-0 px-1 py-3 text-xs sm:text-sm">Trade Log</TabsTrigger></TabsList>
      <TabsContent value="overview" className="mt-5 space-y-5">
    <section className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5" aria-label="Performance summary">
      <Metric label="Net profit" value={money(analytics.net, currency)} detail={`${analytics.trades} closed trades`} />
      <Metric label="Win rate" value={analytics.winRate == null ? "—" : `${analytics.winRate.toFixed(1)}%`} detail={`${analytics.wins} wins · ${analytics.losses} losses`} />
      <Metric label="Profit factor" value={analytics.profitFactor == null ? analytics.trades ? "No losses" : "—" : analytics.profitFactor.toFixed(2)} detail="Gross wins ÷ gross losses" />
      <Metric label="Expectancy" value={money(analytics.expectancy, currency)} detail="Average net per trade" />
      <Metric label="Max drawdown" value={money(analytics.maxDrawdown, currency)} detail={analytics.maxDrawdownPct == null ? "Needs equity snapshots" : `${analytics.maxDrawdownPct.toFixed(1)}% from equity peak`} />
    </section>
    <details className="border-b border-border pb-4"><summary className="cursor-pointer text-sm font-medium text-muted-foreground">More performance numbers</summary><div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
      <Metric label="Average win" value={money(analytics.averageWin, currency)} />
      <Metric label="Average loss" value={money(analytics.averageLoss, currency)} detail="Shown as a positive amount" />
      <Metric label="Best trade" value={money(analytics.best ? netProfit(analytics.best) : null, currency)} detail={analytics.best?.symbol} />
      <Metric label="Worst trade" value={money(analytics.worst ? netProfit(analytics.worst) : null, currency)} detail={analytics.worst?.symbol} />
      <Metric label="Average hold" value={formatHold(analytics.averageHoldMs)} detail="Open to close time" />
    </div></details>

    <div className="grid gap-5">
      <section className="modern-surface min-w-0 overflow-hidden rounded-2xl p-4 sm:p-6"><div className="flex items-center gap-2"><BarChart3 className="h-5 w-5 text-primary" /><div><h2 className="font-semibold text-foreground">{focused ? "Cumulative closed-trade P&L" : "Balance and equity curve"}</h2><p className="text-xs text-muted-foreground">{focused ? "Filtered realised net P&L · Not account equity" : "Reported snapshots"}{selectedAccounts.length > 1 ? ` · summed by UTC day for ${currency} accounts` : ""}</p></div></div>
        {(focused ? profitCurve.length : filteredCurve.length) ? <div className="mt-5 h-72 w-full sm:h-80"><ResponsiveContainer width="100%" height="100%"><LineChart data={(focused ? profitCurve : filteredCurve).map(point => ({ ...point, label: dateLabel(point.syncedAt) }))} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}><CartesianGrid stroke="hsl(var(--border))" strokeDasharray="3 3" /><XAxis dataKey="label" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }} tickLine={false} axisLine={{ stroke: "hsl(var(--border))" }} minTickGap={28} /><YAxis tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }} tickLine={false} axisLine={{ stroke: "hsl(var(--border))" }} width={72} /><Tooltip contentStyle={{ background: "hsl(var(--popover))", border: "1px solid hsl(var(--border))", borderRadius: 12, color: "hsl(var(--popover-foreground))" }} labelStyle={{ color: "hsl(var(--popover-foreground))" }} formatter={(value, name) => [money(Number(value), currency), name]} /><Legend wrapperStyle={{ color: "hsl(var(--foreground))" }} />{focused ? <Line type="stepAfter" dataKey="net" name="Closed net P&L" stroke="hsl(var(--primary))" strokeWidth={2.5} dot={false} /> : <><Line type="monotone" dataKey="balance" name="Balance" stroke="hsl(var(--primary))" strokeWidth={2.5} dot={false} /><Line type="monotone" dataKey="equity" name="Equity" stroke="hsl(var(--success))" strokeWidth={2.5} dot={false} /></>}</LineChart></ResponsiveContainer></div> : <div className="mt-5 rounded-xl border border-dashed border-border bg-background/40 px-5 py-14 text-center"><BarChart3 className="mx-auto h-7 w-7 text-muted-foreground" /><p className="mt-3 text-sm font-semibold text-foreground">{focused ? "No closed trades match" : "No balance or equity snapshots yet"}</p><p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-muted-foreground">A Publisher sync or CSV import with current balance and equity creates the curve. Trade P&amp;L is not substituted for account equity.</p></div>}
      </section>

    </div>




    <section className="modern-surface rounded-2xl p-4 sm:p-6"><div className="mb-5 flex items-center gap-2"><CalendarDays className="h-5 w-5 text-primary" /><div><h2 className="font-semibold text-foreground">Daily P&amp;L calendar</h2><p className="text-xs text-muted-foreground">Filtered closed-trade results by UTC close date</p></div></div><ProfitCalendar groups={analytics.daily} currency={currency} onSelectDay={setSelectedDay} selectedDay={selectedDay} /></section>
    </TabsContent>
    <TabsContent value="performance" className="mt-5 space-y-5">
      <section className="modern-surface rounded-2xl p-4 sm:p-6"><div className="flex items-center justify-between gap-3"><div><h2 className="font-semibold text-foreground">Performance breakdown</h2><p className="text-xs text-muted-foreground">Net after commission and swap</p></div><select aria-label="Performance breakdown" className={selectCls} value={breakdown} onChange={event => setBreakdown(event.target.value)}><option value="symbol">By symbol</option><option value="day">By weekday</option><option value="hour">By close hour</option><option value="tag">By custom tag</option>{!readOnly && <option value="magic">By magic number</option>}</select></div><div className="mt-6"><PerformanceList groups={breakdownGroups} currency={currency} onFocus={breakdown === "symbol" ? focusPair : undefined} /></div></section>
    <BehaviorInsights trades={filtered} currency={currency} readOnly={readOnly} />
    {!readOnly && <ImprovementPlan key={`${selection}:${filters.symbol}:${filters.direction}:${filters.tag}:${filters.from}:${filters.to}`} trades={filtered} currency={currency} timeZone={timeZone} />}
    <CotAlignmentPanel trades={filtered} currency={currency} />
    <TimingPerformance trades={filtered} currency={currency} timeZone={timeZone} onTimeZoneChange={changeTimeZone} sessionDate={sessionDate} onSessionDateChange={setSessionDate} />

    </TabsContent>
    <TabsContent value="log" className="mt-5 space-y-5">
    <section className="modern-surface overflow-hidden rounded-2xl"><div className="border-b border-border/70 p-4 sm:p-6"><div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"><div><h2 className="text-xl text-foreground">Trade history</h2><p className="mt-1 text-sm text-muted-foreground">{history.length} matching trades · Select a row to {readOnly ? "read notes and tags" : "add notes and tags"}</p></div><div className="relative lg:w-72"><Search className="absolute left-3 top-3.5 h-4 w-4 text-muted-foreground" /><Input aria-label="Search account trades" className="h-11 pl-9" value={search} onChange={event => setSearch(event.target.value)} placeholder="Search trades and notes…" /></div></div></div>
      {!pageRows.length ? <div className="px-5 py-14 text-center"><Search className="mx-auto h-7 w-7 text-muted-foreground" /><p className="mt-3 font-semibold text-foreground">No trades match</p><p className="mt-1 text-sm text-muted-foreground">Change the filters or import your first closed trades.</p></div> : <>
        <div className="hidden overflow-x-auto md:block"><table className="w-full min-w-[820px] text-left text-sm"><thead className="bg-secondary/40 text-xs text-muted-foreground"><tr>{([["closeTime", "Closed"], ["symbol", "Symbol"], ["net", "Net P&L"]] as const).map(([key, label]) => <th key={key} className="p-4"><Button variant="ghost" size="sm" className="h-auto px-0 font-semibold" onClick={() => changeSort(key)}>{label}<ArrowUpDown className="ml-1.5 h-3 w-3" /></Button></th>)}<th className="p-4">Direction</th><th className="p-4">Volume</th>{!readOnly && <th className="p-4">Ticket</th>}{!readOnly && <th className="p-4">Magic</th>}<th className="p-4">Notes</th></tr></thead><tbody>{pageRows.map(trade => <tr key={trade.id} className="border-t border-border/60 transition-colors hover:bg-secondary/30"><td className="p-4 text-muted-foreground">{dateTimeLabel(trade.closeTime)}</td><td className="p-4"><Button variant="link" className="h-auto p-0" onClick={() => focusPair(trade.symbol)}>{trade.symbol}</Button></td><td className={`p-4 font-number font-semibold ${netClass(netProfit(trade))}`}>{money(netProfit(trade), currency)}</td><td className="p-4"><Badge variant="outline" className="gap-1">{trade.direction === "long" ? <ArrowUp className="h-3 w-3 text-success" /> : <ArrowDown className="h-3 w-3 text-destructive" />}{trade.direction}</Badge></td><td className="p-4 font-number text-foreground">{trade.volume}</td>{!readOnly && <td className="p-4 font-number text-muted-foreground">{trade.ticket}</td>}{!readOnly && <td className="p-4 text-muted-foreground">{trade.magicNumber || "—"}</td>}<td className="p-4"><Button size="sm" variant="ghost" onClick={() => openNotes(trade)} aria-label={`${readOnly ? "View" : "Edit"} notes for ${trade.symbol} closed ${trade.closeTime}`}><NotebookPen className="mr-1.5 h-4 w-4" />{trade.notes || trade.tags.length ? "View" : readOnly ? "None" : "Add"}</Button></td></tr>)}</tbody></table></div>
        <div className="divide-y divide-border/60 md:hidden">{pageRows.map(trade => <article key={trade.id} className="block w-full p-4 text-left"><div className="flex items-start justify-between gap-3"><div><Button variant="link" className="h-auto p-0" onClick={() => focusPair(trade.symbol)}>{trade.symbol}</Button><p className="mt-1 text-xs text-muted-foreground">{dateTimeLabel(trade.closeTime)}</p></div><span className={`font-number font-semibold ${netClass(netProfit(trade))}`}>{money(netProfit(trade), currency)}</span></div><div className="mt-3 flex flex-wrap items-center gap-2"><Badge variant="outline" className="capitalize">{trade.direction}</Badge><Badge variant="secondary">{trade.volume} lots</Badge>{trade.tags.slice(0, 2).map(tag => <Badge key={tag} variant="secondary">{tag}</Badge>)}<Button variant="ghost" size="sm" className="ml-auto gap-1 text-xs text-primary" onClick={() => openNotes(trade)}><NotebookPen className="h-3.5 w-3.5" />{readOnly ? "Details" : "Review"}</Button></div></article>)}</div>
        <div className="flex items-center justify-between border-t border-border/70 p-4"><Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(value => value - 1)}><ChevronLeft className="mr-1 h-4 w-4" /> Previous</Button><span className="text-xs text-muted-foreground">Page {page} of {pages}</span><Button variant="outline" size="sm" disabled={page >= pages} onClick={() => setPage(value => value + 1)}>Next <ChevronRight className="ml-1 h-4 w-4" /></Button></div>
      </>}
    </section>

    </TabsContent>
    </Tabs>
    <DayInspector day={selectedDay} trades={selectedDay ? dayTrades(filtered, selectedDay) : []} currency={currency} timeZone={timeZone} onClose={() => setSelectedDay(null)} onFocus={focusPair} onReview={openNotes} readOnly={readOnly} />
    <Dialog open={!!noteTrade} onOpenChange={open => !open && setNoteTrade(null)}><DialogContent className="rounded-2xl sm:max-w-xl">{noteTrade && <><DialogHeader><DialogTitle>{noteTrade.symbol} · {money(netProfit(noteTrade), currency)}</DialogTitle><DialogDescription>{dateTimeLabel(noteTrade.closeTime)} · {noteTrade.direction} · {noteTrade.volume} lots</DialogDescription></DialogHeader>{!readOnly && <TradeRisk trade={noteTrade} />}{readOnly ? <div className="space-y-4"><div><h3 className="text-sm font-semibold text-foreground">Trade note</h3><p className="mt-2 whitespace-pre-wrap rounded-xl border border-border bg-background/50 p-4 text-sm leading-relaxed text-foreground">{noteTrade.notes || "No note shared for this trade."}</p></div><div><h3 className="text-sm font-semibold text-foreground">Tags</h3><div className="mt-2 flex flex-wrap gap-2">{noteTrade.tags.length ? noteTrade.tags.map(tag => <Badge key={tag} variant="secondary">{tag}</Badge>) : <span className="text-sm text-muted-foreground">No tags shared.</span>}</div></div></div> : <><label className="text-sm font-semibold text-foreground">Private trade note<Textarea className="mt-2 min-h-32" value={notes} maxLength={5000} onChange={event => setNotes(event.target.value)} placeholder="What happened? What would you repeat or change?" /></label><TradeTagEditor value={tags} onChange={setTags} existing={allTags} /><p className="text-xs text-muted-foreground">Notes and tags stay private unless you enable this account’s Share report option.</p><Button className="w-full" disabled={savingNote} onClick={() => void saveNotes()}>{savingNote ? "Saving note…" : "Save note and tags"}</Button></>}</>}</DialogContent></Dialog>

    <p className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground"><Trophy className="mt-0.5 h-4 w-4 shrink-0 text-primary" /> Analytics describe imported history; they do not verify broker records independently or predict future results. Weekday and hour breakdowns use UTC close times.</p>
  </div>;
}
