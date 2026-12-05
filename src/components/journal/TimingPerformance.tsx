import { useEffect, useMemo, useState } from "react";
import { Clock3 } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { timingPerformance } from "@/lib/journal/performanceReport";
import type { AccountTrade } from "@/lib/journal/accountAnalytics";
import { localDate, sessionSchedule, TRADING_SESSIONS, inTradingSession } from "@/lib/journal/tradingSessions";
import TimeZoneSelector from "./TimeZoneSelector";
import { Input } from "@/components/ui/input";

export default function TimingPerformance({ trades, currency, timeZone, onTimeZoneChange, sessionDate, onSessionDateChange }: { trades: AccountTrade[]; currency: string; timeZone: string; onTimeZoneChange: (zone: string) => void; sessionDate: string; onSessionDateChange: (date: string) => void }) {
  const [view, setView] = useState<"sessions" | "hours" | "holds">("sessions");
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const timer = window.setInterval(() => setNow(new Date()), 60000); return () => window.clearInterval(timer); }, []);
  const timing = useMemo(() => timingPerformance(trades, timeZone), [trades, timeZone]);
  const schedule = useMemo(() => sessionSchedule(sessionDate, timeZone), [sessionDate, timeZone]);
  const groups = timing[view];
  const observed = groups.filter(group => group.trades > 0);
  const money = (value: number) => new Intl.NumberFormat(undefined, { style: "currency", currency }).format(value);
  return <section className="modern-surface min-w-0 rounded-2xl p-4 sm:p-6" aria-label="Timing performance">
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div className="flex items-center gap-2"><Clock3 className="h-5 w-5 shrink-0 text-primary" /><div><h2 className="font-semibold text-foreground">Find your trading rhythm</h2><p className="mt-1 text-xs text-muted-foreground">{view === "holds" ? "Actual time from entry to close" : `Entry times · ${timeZone}`}</p></div></div>
      <div className="flex flex-wrap gap-1" role="group" aria-label="Timing breakdown">{([ ["sessions", "Sessions"], ["hours", "Entry hour"], ["holds", "Hold time"] ] as const).map(([key, label]) => <Button key={key} size="sm" variant={view === key ? "default" : "outline"} aria-pressed={view === key} onClick={() => setView(key)}>{label}</Button>)}</div>
    </div>
    <div className="mt-5"><TimeZoneSelector value={timeZone} onChange={onTimeZoneChange} /></div>
    <div className="mt-4 flex flex-wrap items-end justify-between gap-3"><p className="text-sm text-foreground">Your time: <span className="font-number font-semibold">{now.toLocaleString("en-US", { timeZone, weekday: "short", hour: "numeric", minute: "2-digit", hour12: true })}</span></p><label className="text-xs text-muted-foreground">Session date (market local)<Input aria-label="Session date" type="date" className="mt-1 w-44" value={sessionDate} onChange={event => { if (/^\d{4}-\d{2}-\d{2}$/.test(event.target.value) && Number(event.target.value.slice(0, 4)) >= 1900) onSessionDateChange(event.target.value); }} /></label><Button variant="ghost" size="sm" onClick={() => onSessionDateChange(localDate(now, timeZone))}>Today</Button></div>
    <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Local session hours">{schedule.map((session, index) => <div key={session.name} className="min-w-0 rounded-lg border border-border bg-background/40 p-3"><div className="flex items-center justify-between gap-2"><h3 className="text-sm font-semibold text-foreground">{session.name} session</h3>{inTradingSession(now, TRADING_SESSIONS[index]) && <span className="text-xs font-semibold text-success">Active now</span>}</div><p className="mt-2 text-sm font-number text-foreground">{session.hours}</p><p className="mt-1 text-xs text-muted-foreground">{session.name === "Asia" ? "Tokyo" : session.name} {String(session.open).padStart(2, "0")}:00–{session.close}:00 local</p></div>)}</div>
    <p className="mt-3 text-xs leading-relaxed text-muted-foreground">Typical weekday forex sessions; Asia uses Tokyo hours. Dates above show overnight shifts in your time zone. Sessions overlap, so a trade can count in more than one session. Historical entries use daylight saving on their trade date. Holidays and broker hours may differ; calendar and date filters remain UTC.</p>
    {observed.length ? <>
      <div className="mt-5 h-64 sm:h-72"><ResponsiveContainer width="100%" height="100%"><BarChart data={groups.map(group => ({ ...group, rate: group.trades ? group.winRate : null }))} margin={{ top: 8, right: 8, left: -12, bottom: 8 }}>
        <CartesianGrid stroke="hsl(var(--border))" strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="key" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }} tickLine={false} axisLine={false} interval={view === "hours" ? 3 : "preserveStartEnd"} minTickGap={12} />
        <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tickFormatter={value => `${value}%`} tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }} tickLine={false} axisLine={false} width={56} />
        <Tooltip cursor={{ fill: "hsl(var(--muted) / 0.5)" }} content={({ active, payload }) => {
          const group = payload?.[0]?.payload;
          if (!active || !group) return null;
          return <div className="rounded-lg border border-border bg-popover p-3 text-sm text-popover-foreground shadow-lg"><p className="font-semibold">{group.key}{view === "hours" ? ` · ${timeZone}` : ""}</p><p className="mt-1">{group.trades ? `${group.winRate.toFixed(1)}% wins · ${group.trades} trades` : "No trades"}</p><p>Net: {money(group.net)}</p></div>;
        }} />
        <Bar dataKey="rate" name="Win rate" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} maxBarSize={64} isAnimationActive={false} />
      </BarChart></ResponsiveContainer></div>
      <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">{observed.map(group => <div key={group.key} className="rounded-lg border border-border bg-background/40 p-3"><p className="text-sm font-semibold text-foreground">{group.key}</p><div className="mt-2 flex items-baseline justify-between gap-2"><span className="font-number text-lg text-foreground">{group.winRate.toFixed(1)}% <span className="text-xs text-muted-foreground">wins</span></span><span className={`font-number text-sm ${group.net > 0 ? "text-success" : group.net < 0 ? "text-destructive" : "text-foreground"}`}>{money(group.net)}</span></div><p className="mt-1 text-xs text-muted-foreground">{group.wins} wins / {group.trades} trades{group.trades < 10 ? " · Small sample" : ""}</p></div>)}</div>
    </> : <p className="py-12 text-center text-sm text-muted-foreground">No closed trades with valid {view === "holds" ? "holding durations" : "entry times"} match these filters.</p>}
    <p className="mt-4 text-xs leading-relaxed text-muted-foreground">Wins use net profit after commission and swap; break-even trades count in the total. Past results are not predictions.{timing.omittedEntries > 0 ? ` ${timing.omittedEntries} invalid entry times excluded.` : ""}{timing.omittedHolds > 0 ? ` ${timing.omittedHolds} invalid holding durations excluded.` : ""}</p>
  </section>;
}