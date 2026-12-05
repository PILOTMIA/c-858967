import { useState } from "react";
import { FileSpreadsheet, Loader2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CSV_FIELDS, mapCsvRows, parseCsv, suggestCsvMapping, type CsvField, type CsvMapping } from "@/lib/journal/accountAnalytics";
import { callAccountFunction } from "@/lib/journal/accountData";

const selectCls = "h-10 w-full rounded-lg border border-input bg-background px-2 text-sm text-foreground";

export default function CsvImport({ accountId, onImported }: { accountId: string; onImported: () => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState<string[][]>([]);
  const [mapping, setMapping] = useState<CsvMapping>({});
  const [balance, setBalance] = useState("");
  const [equity, setEquity] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const mapped = rows.length ? mapCsvRows(rows, mapping) : { trades: [], errors: [] };

  async function chooseFile(file?: File) {
    setError(""); setRows([]); setMapping({});
    if (!file) return;
    if (file.size > 3_000_000) { setError("Choose a CSV smaller than 3 MB and import up to 1,000 trades at a time."); return; }
    try {
      const parsed = parseCsv(await file.text());
      if (parsed.length < 2) throw new Error("The CSV needs a header row and at least one closed trade.");
      setRows(parsed); setMapping(suggestCsvMapping(parsed[0]));
    } catch (reason) { setError(reason instanceof Error ? reason.message : "The CSV could not be read."); }
  }

  async function importTrades() {
    const currentBalance = Number(balance); const currentEquity = Number(equity);
    if (!Number.isFinite(currentBalance) || !Number.isFinite(currentEquity) || !balance.trim() || !equity.trim()) { setError("Enter the current balance and equity for this import snapshot."); return; }
    if (mapped.errors.length || !mapped.trades.length) { setError("Resolve the mapping or row errors before importing."); return; }
    setBusy(true); setError("");
    try {
      const result = await callAccountFunction<{ imported: number; duplicates_in_file: number }>("ingest-trades", { account_id: accountId, balance: currentBalance, equity: currentEquity, trades: mapped.trades });
      toast.success(`${result.imported} trades imported or refreshed.`, { description: result.duplicates_in_file ? `${result.duplicates_in_file} repeated tickets in the file were consolidated.` : "Existing private notes and tags were preserved." });
      setOpen(false); setRows([]); setBalance(""); setEquity("");
      await onImported();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "The import failed."); }
    finally { setBusy(false); }
  }

  return <>
    <Button variant="outline" onClick={() => setOpen(true)}><Upload className="mr-2 h-4 w-4" /> Import CSV</Button>
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-h-[92vh] max-w-4xl overflow-y-auto rounded-2xl">
        <DialogHeader><DialogTitle>Import an MT4/MT5 CSV</DialogTitle><DialogDescription>Match your file columns, check the rows, then import closed trades. Re-importing a ticket updates it without duplicating or erasing notes.</DialogDescription></DialogHeader>
        <label className="flex cursor-pointer flex-col items-center rounded-xl border border-dashed border-primary/30 bg-primary/5 px-4 py-7 text-center">
          <FileSpreadsheet className="h-7 w-7 text-primary" /><span className="mt-2 text-sm font-semibold text-foreground">Choose a CSV file</span><span className="mt-1 text-xs text-muted-foreground">Up to 3 MB · 1,000 rows per import</span>
          <input type="file" accept=".csv,text/csv" className="sr-only" onChange={event => void chooseFile(event.target.files?.[0])} />
        </label>
        {rows.length > 0 && <>
          <div className="rounded-xl border border-border/70 bg-background/40 p-4"><p className="text-sm font-semibold text-foreground">{rows.length - 1} data rows found</p><p className="mt-1 text-xs leading-relaxed text-muted-foreground">Times in ISO format keep their timezone. MT4/MT5 times such as 2026.12.01 08:00 are interpreted as UTC; adjust your source export if needed.</p></div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {CSV_FIELDS.map(field => <label key={field.key} className="text-xs font-semibold text-foreground">{field.label}{field.required ? " *" : ""}<select aria-label={`Map ${field.label}`} className={`${selectCls} mt-1`} value={mapping[field.key] ?? ""} onChange={event => setMapping({ ...mapping, [field.key]: event.target.value === "" ? undefined : Number(event.target.value) })}><option value="">Not mapped</option>{rows[0].map((header, index) => <option key={`${header}-${index}`} value={index}>{header || `Column ${index + 1}`}</option>)}</select></label>)}
          </div>
          <div className="grid gap-3 sm:grid-cols-2"><label className="text-sm font-semibold text-foreground">Current balance<Input className="mt-2" type="number" step="any" value={balance} onChange={event => setBalance(event.target.value)} placeholder="e.g. 10000" /></label><label className="text-sm font-semibold text-foreground">Current equity<Input className="mt-2" type="number" step="any" value={equity} onChange={event => setEquity(event.target.value)} placeholder="e.g. 10025" /></label></div>
          {mapped.errors.length > 0 && <div role="alert" className="rounded-xl border border-destructive/40 bg-destructive/10 p-4"><p className="text-sm font-semibold text-foreground">Check these CSV issues before importing</p><ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-muted-foreground">{mapped.errors.map(message => <li key={message}>{message}</li>)}</ul></div>}
          {mapped.trades.length > 0 && <div className="overflow-x-auto rounded-xl border border-border/70"><table className="w-full min-w-[620px] text-left text-xs"><thead className="bg-secondary/60 text-muted-foreground"><tr><th className="p-3">Ticket</th><th className="p-3">Symbol</th><th className="p-3">Type</th><th className="p-3">Volume</th><th className="p-3">Close time</th><th className="p-3">Profit</th></tr></thead><tbody>{mapped.trades.slice(0, 3).map((trade, index) => <tr key={index} className="border-t border-border/60 text-foreground"><td className="p-3">{String(trade.ticket)}</td><td className="p-3">{String(trade.symbol)}</td><td className="p-3 capitalize">{String(trade.type)}</td><td className="p-3">{String(trade.volume)}</td><td className="p-3">{String(trade.close_time)}</td><td className="p-3">{String(trade.profit)}</td></tr>)}</tbody></table></div>}
        </>}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <Button className="w-full" disabled={busy || !mapped.trades.length || mapped.errors.length > 0} onClick={() => void importTrades()}>{busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}{busy ? "Importing…" : `Import ${mapped.trades.length || ""} trades`}</Button>
      </DialogContent>
    </Dialog>
  </>;
}
