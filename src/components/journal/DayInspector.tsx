import { ArrowDown, ArrowUp, NotebookPen } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { dailySummary } from "@/lib/journal/dashboardJourney";
import { netProfit, type AccountTrade } from "@/lib/journal/accountAnalytics";

export default function DayInspector({ day, trades, currency, timeZone, onClose, onFocus, onReview, readOnly }: {
  day: string | null; trades: AccountTrade[]; currency: string; timeZone: string; onClose: () => void;
  onFocus: (symbol: string) => void; onReview: (trade: AccountTrade) => void; readOnly: boolean;
}) {
  const summary = dailySummary(trades);
  const money = (value: number) => new Intl.NumberFormat(undefined, { style: "currency", currency }).format(value);
  const time = (value: string) => new Date(value).toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", timeZone });
  return <Dialog open={day !== null} onOpenChange={open => !open && onClose()}><DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
    <DialogHeader><DialogTitle>{day ? new Date(`${day}T12:00:00Z`).toLocaleDateString(undefined, { dateStyle: "full", timeZone: "UTC" }) : "Daily trades"}</DialogTitle><DialogDescription>UTC close date · Trade times shown in {timeZone}</DialogDescription></DialogHeader>
    <div className="grid grid-cols-2 gap-4 border-y border-border py-4 sm:grid-cols-4"><div><p className="text-xs text-muted-foreground">Net earned / lost</p><p className={`mt-1 break-words font-number text-lg font-semibold ${summary.net > 0 ? "text-success" : summary.net < 0 ? "text-destructive" : "text-foreground"}`}>{money(summary.net)}</p></div><div><p className="text-xs text-muted-foreground">Closed trades</p><p className="mt-1 font-number text-lg text-foreground">{trades.length}</p></div><div><p className="text-xs text-muted-foreground">Win rate</p><p className="mt-1 font-number text-lg text-foreground">{trades.length ? `${(summary.wins / trades.length * 100).toFixed(0)}%` : "—"}</p></div><div><p className="text-xs text-muted-foreground">Total lots</p><p className="mt-1 font-number text-lg text-foreground">{Number(summary.volume.toFixed(4))}</p></div></div>
    <p className="text-xs text-muted-foreground">{summary.wins} wins · {summary.losses} losses · {summary.flat} breakeven · Includes commission and swap</p>
    <div className="divide-y divide-border">{trades.map(trade => <article key={trade.id} className="py-4"><div className="flex items-center justify-between gap-2"><Button variant="link" className="h-auto p-0 text-base" onClick={() => { onFocus(trade.symbol); onClose(); }}>{trade.symbol}</Button><span className={`font-number font-semibold ${netProfit(trade) > 0 ? "text-success" : netProfit(trade) < 0 ? "text-destructive" : "text-foreground"}`}>{money(netProfit(trade))}</span></div><div className="mt-2 flex flex-wrap items-center gap-2"><Badge variant="outline" className="gap-1 capitalize">{trade.direction === "long" ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />}{trade.direction}</Badge><span className="text-xs text-muted-foreground">{trade.volume} lots</span>{trade.tags.map(tag => <Badge key={tag} variant="secondary">{tag}</Badge>)}</div><div className="mt-3 grid gap-1 text-xs text-muted-foreground sm:grid-cols-2"><p>Opened {time(trade.openTime)}</p><p>Closed {time(trade.closeTime)}</p></div>{trade.notes && <p className="mt-3 whitespace-pre-wrap break-words text-sm text-foreground">{trade.notes}</p>}<Button variant="ghost" size="sm" className="mt-2" onClick={() => { onClose(); onReview(trade); }}><NotebookPen className="mr-2 h-4 w-4" />{readOnly ? "View details" : "Review trade"}</Button></article>)}</div>
    {!trades.length && <p className="py-6 text-center text-muted-foreground">No trades match this day and the current filters.</p>}
  </DialogContent></Dialog>;
}