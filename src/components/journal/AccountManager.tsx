import { useState } from "react";
import { Copy, Download, ExternalLink, KeyRound, Loader2, Pause, Plus, Radio, Share2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { accountStatus, type ConnectedAccount } from "@/lib/journal/accountAnalytics";
import { callAccountFunction, publisherEndpoint, readAccount } from "@/lib/journal/accountData";
import publisherBinary from "@/assets/publisher-current.ex5.asset.json";
import mt4PublisherBinary from "@/assets/publisher-mt4.ex4.asset.json";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { publisherSyncStatus, supportsPublisher } from "@/lib/journal/liveSync";

const inputCls = "mt-2 h-11 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20";
const maskAccount = (value: string) => value.length <= 4 ? "••••" : `${"•".repeat(Math.min(8, value.length - 4))}${value.slice(-4)}`;
async function copy(value: string, label: string) {
  try { await navigator.clipboard.writeText(value); toast.success(`${label} copied.`); }
  catch { toast.error("Copy was blocked. Select the value and copy it manually."); }
}

export default function AccountManager({ accounts, onChanged, onView, liveSync, onLiveSyncChange, refreshing }: { accounts: ConnectedAccount[]; onChanged: () => Promise<void>; onView: (id: string) => void; liveSync: boolean; onLiveSyncChange: (enabled: boolean) => void; refreshing: boolean }) {
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({ nickname: "", platform: "MT5", broker_name: "", account_number: "", currency: "USD" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState<{ account: ConnectedAccount; key: string } | null>(null);
  const [guideAccount, setGuideAccount] = useState<ConnectedAccount | null>(null);
  const [shareBusy, setShareBusy] = useState("");

  async function createAccount() {
    setBusy(true); setError("");
    try {
      const result = await callAccountFunction<{ account: Record<string, unknown>; api_key: string }>("create-journal-account", form);
      const account = readAccount(result.account);
      setCreated({ account, key: result.api_key });
      setGuideAccount(account);
      setAddOpen(false);
      setForm({ nickname: "", platform: "MT5", broker_name: "", account_number: "", currency: "USD" });
      await onChanged();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not add the account."); }
    finally { setBusy(false); }
  }

  async function toggleShare(account: ConnectedAccount, enabled: boolean) {
    setShareBusy(account.id);
    const { error } = await supabase.from("journal_accounts").update({ share_enabled: enabled, updated_at: new Date().toISOString() }).eq("id", account.id);
    setShareBusy("");
    if (error) { toast.error("Could not update the share setting."); return; }
    toast.success(enabled ? "Public report enabled." : "Public report turned off.");
    await onChanged();
  }

  const guide = guideAccount ?? created?.account;
  const isMt4 = guide?.platform === "MT4";
  const platform = isMt4 ? "MT4" : "MT5";
  const folder = isMt4 ? "MQL4" : "MQL5";
  const filename = isMt4 ? "PUBLISHER_MT4.ex4" : "publisher.ex5";
  const binary = isMt4 ? mt4PublisherBinary : publisherBinary;
  return <>
    <section className="modern-surface rounded-2xl p-4 sm:p-6" aria-labelledby="accounts-heading">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Read-only account sync</p>
          <h2 id="accounts-heading" className="mt-1 text-xl text-foreground">Connected accounts</h2>
          <p className="mt-1 text-sm text-muted-foreground">Import trading history without sharing your trading password.</p>
        </div>
        <div className="flex flex-wrap gap-2"><Button variant={liveSync ? "default" : "outline"} aria-pressed={liveSync} disabled={!accounts.some(account => supportsPublisher(account.platform))} onClick={() => onLiveSyncChange(!liveSync)}>{liveSync ? <Pause className="mr-2 h-4 w-4" /> : <Radio className="mr-2 h-4 w-4" />}{liveSync ? "Pause live sync" : "Live sync"}</Button><Button onClick={() => setAddOpen(true)}><Plus className="mr-2 h-4 w-4" /> Add account</Button></div>
      </div>
      {liveSync && <div className="mt-4 flex items-start gap-3 border-l-2 border-primary pl-3" role="status">{refreshing ? <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin text-primary" /> : <Radio className="mt-0.5 h-4 w-4 shrink-0 text-primary" />}<div><p className="text-sm font-semibold text-foreground">{refreshing ? "Checking for incoming trades…" : "Live sync on"}</p><p className="mt-1 text-xs leading-relaxed text-muted-foreground">Keep MT4 or MT5 open and connected, with the Publisher EA attached and configured. This page checks every 15 seconds while visible and online; the EA sends on its own schedule. Pausing here stops page refreshes, not the EA.</p></div></div>}

      {accounts.length === 0 ? <div className="mt-6 rounded-xl border border-dashed border-border bg-background/40 px-5 py-10 text-center">
        <Radio className="mx-auto h-7 w-7 text-primary" />
        <h3 className="mt-3 font-semibold text-foreground">No connected accounts yet</h3>
        <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">Add an MT4 or MT5 account to create its private connection key. You can also use the CSV import after adding it.</p>
        <Button className="mt-5" onClick={() => setAddOpen(true)}><Plus className="mr-2 h-4 w-4" /> Add your first account</Button>
        <p className="mt-3 text-xs text-muted-foreground">Never enter your trading password.</p>
      </div> : <div className="mt-6 grid gap-4 lg:grid-cols-2">
        {accounts.map(account => {
          const status = liveSync && supportsPublisher(account.platform) ? publisherSyncStatus(account.lastSyncedAt) : accountStatus(account.lastSyncedAt);
          const shareUrl = `${window.location.origin}/journal/shared/${account.shareToken}`;
          return <article key={account.id} className="rounded-xl border border-border/70 bg-background/45 p-4 sm:p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2"><h3 className="truncate text-lg font-semibold text-foreground">{account.nickname}</h3><Badge variant="secondary">{account.platform}</Badge></div>
                <p className="mt-1 truncate text-sm text-muted-foreground">{account.brokerName} · {maskAccount(account.accountNumber)} · {account.currency}</p>
              </div>
              <Badge variant="outline" className={status.tone === "success" ? "border-success/30 bg-success/10 text-success" : status.tone === "warning" ? "border-warning/30 bg-warning/10 text-warning" : "text-muted-foreground"}>{status.label}</Badge>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">Last sync: {account.lastSyncedAt ? new Date(account.lastSyncedAt).toLocaleString() : "No data received"}</p>
            <div className="mt-4 flex flex-wrap gap-2"><Button size="sm" onClick={() => onView(account.id)}>View analytics</Button><Button size="sm" variant="outline" onClick={() => setGuideAccount(account)}><KeyRound className="mr-1.5 h-3.5 w-3.5" /> Setup guide</Button></div>
            <div className="mt-4 border-t border-border/70 pt-4">
              <div className="flex items-start justify-between gap-4">
                <div><label htmlFor={`share-${account.id}`} className="flex items-center gap-2 text-sm font-semibold text-foreground"><Share2 className="h-4 w-4 text-primary" /> Share report</label><p className="mt-1 text-xs leading-relaxed text-muted-foreground">Anyone with the link can view performance, notes and tags. Account numbers, tickets, comments and magic numbers stay hidden.</p></div>
                <Switch id={`share-${account.id}`} checked={account.shareEnabled} disabled={shareBusy === account.id} onCheckedChange={enabled => void toggleShare(account, enabled)} aria-label={`Share ${account.nickname} report`} />
              </div>
              {account.shareEnabled && <div className="mt-3 flex gap-2"><Input readOnly value={shareUrl} aria-label={`${account.nickname} public report link`} className="h-10 min-w-0 text-xs" /><Button size="icon" variant="outline" className="h-10 w-10 shrink-0" onClick={() => void copy(shareUrl, "Report link")} aria-label="Copy public report link"><Copy className="h-4 w-4" /></Button><Button size="icon" variant="outline" className="h-10 w-10 shrink-0" asChild><a href={shareUrl} target="_blank" rel="noopener noreferrer" aria-label="Open public report"><ExternalLink className="h-4 w-4" /></a></Button></div>}
            </div>
          </article>;
        })}
      </div>}
    </section>

    <Dialog open={addOpen} onOpenChange={setAddOpen}>
      <DialogContent className="rounded-2xl sm:max-w-lg">
        <DialogHeader><DialogTitle>Add a connected account</DialogTitle><DialogDescription>Account details are private. Never enter your trading password.</DialogDescription></DialogHeader>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-semibold text-foreground sm:col-span-2">Nickname<Input className="mt-2 h-11" value={form.nickname} maxLength={80} placeholder="e.g. Main MT5" onChange={event => setForm({ ...form, nickname: event.target.value })} /></label>
          <label className="text-sm font-semibold text-foreground">Platform<select className={inputCls} value={form.platform} onChange={event => setForm({ ...form, platform: event.target.value })}><option>MT5</option><option>MT4</option></select></label>
          <label className="text-sm font-semibold text-foreground">Currency<select className={inputCls} value={form.currency} onChange={event => setForm({ ...form, currency: event.target.value })}>{["USD", "EUR", "GBP", "JPY", "AUD", "CAD", "CHF", "NZD"].map(currency => <option key={currency}>{currency}</option>)}</select></label>
          <label className="text-sm font-semibold text-foreground">Broker name<Input className="mt-2 h-11" value={form.broker_name} maxLength={120} placeholder="Your broker" onChange={event => setForm({ ...form, broker_name: event.target.value })} /></label>
          <label className="text-sm font-semibold text-foreground">Account number<Input className="mt-2 h-11" value={form.account_number} maxLength={80} inputMode="numeric" autoComplete="off" placeholder="Not your password" onChange={event => setForm({ ...form, account_number: event.target.value })} /></label>
        </div>
        <div className="flex gap-2 rounded-lg border border-primary/20 bg-primary/5 p-3 text-xs leading-relaxed text-muted-foreground"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" /> A random connection key is created for this account. It is shown once and only its secure hash is stored.</div>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <Button className="w-full" disabled={busy || !form.nickname.trim() || !form.broker_name.trim() || !form.account_number.trim()} onClick={() => void createAccount()}>{busy ? "Creating account…" : "Create connection key"}</Button>
      </DialogContent>
    </Dialog>

    <Dialog open={!!guide} onOpenChange={open => { if (!open) { setGuideAccount(null); setCreated(null); } }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-2xl sm:max-w-2xl">
        <DialogHeader><DialogTitle>Connect {guide?.nickname}</DialogTitle><DialogDescription>Use the read-only Publisher EA to send account history. No trading password is needed or requested.</DialogDescription></DialogHeader>
        {created && <div className="rounded-xl border border-warning/40 bg-warning/10 p-4"><p className="text-sm font-semibold text-foreground">Copy your connection key now</p><p className="mt-1 text-xs text-muted-foreground">For security, it cannot be shown again after you close this window.</p><div className="mt-3 flex gap-2"><Input readOnly value={created.key} aria-label="One-time account connection key" className="min-w-0 font-mono text-xs" /><Button variant="outline" size="icon" className="shrink-0" onClick={() => void copy(created.key, "Connection key")} aria-label="Copy one-time connection key"><Copy className="h-4 w-4" /></Button></div></div>}
        {!created && <p className="rounded-lg border border-border bg-background/50 p-3 text-sm text-muted-foreground">Your original key was shown only once. The setup steps remain available here.</p>}
        <Tabs defaultValue="windows" className="min-w-0">
          <TabsList className="grid w-full grid-cols-2"><TabsTrigger value="windows">Windows</TabsTrigger><TabsTrigger value="mac">Mac</TabsTrigger></TabsList>
          <TabsContent value="windows" className="space-y-2 text-sm leading-relaxed text-muted-foreground">
            <p>Use the {platform} desktop application. Open File → Open Data Folder inside {platform}, then {folder} → Experts. Copy {filename} into that folder, not the Windows program folder.</p>
          </TabsContent>
          <TabsContent value="mac" className="space-y-2 text-sm leading-relaxed text-muted-foreground">
            <p>Use the official {platform} macOS desktop installer, which runs the terminal through Wine. Check the official guide for current Mac requirements. Load {filename} inside {platform}; do not try to open it directly in Finder.</p>
            <p>Inside {platform}, choose File → Open Data Folder, then {folder} → Experts and copy {filename} there. This opens the correct Wine folder without guessing a Mac folder path. Refresh Expert Advisors in the Navigator, or restart {platform}.</p>
            <Button size="sm" variant="outline" asChild><a href={isMt4 ? "https://www.metatrader4.com/en/trading-platform/help/userguide/install_mac" : "https://www.metatrader5.com/en/terminal/help/start_advanced/install_mac"} target="_blank" rel="noopener noreferrer"><ExternalLink className="mr-2 h-3.5 w-3.5" /> Official Mac installation guide</a></Button>
          </TabsContent>
        </Tabs>
        <p className="border-l-2 border-warning pl-3 text-sm leading-relaxed text-muted-foreground">Publisher requires desktop {platform} on either computer. Web, iPhone and Android terminals cannot run this EA. Keep the computer awake, {platform} open and connected, and the EA attached; sleep or closing the terminal stops publishing. CSV import remains available on Windows and Mac.</p>
        <ol className="space-y-4">
          <li className="flex gap-3"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary font-number text-xs text-primary-foreground">1</span><div className="min-w-0"><p className="font-semibold text-foreground">Download the {platform} Publisher</p><p className="mt-1 text-sm text-muted-foreground">In {platform}, open File → Open Data Folder → {folder} → Experts and save {filename} there. Refresh Expert Advisors in the Navigator, or restart {platform}. No compilation is needed. MT4 and MT5 files are not interchangeable.</p><div className="mt-2 flex flex-wrap gap-2"><Button size="sm" asChild><a href={binary.url} download={filename}><Download className="mr-2 h-3.5 w-3.5" /> Download {platform} EA</a></Button>{!isMt4 && <Button size="sm" variant="outline" asChild><a href="/downloads/TradingJournalPublisher.mq5" download>Reviewed source (.mq5)</a></Button>}<Button size="sm" variant="outline" asChild><a href="/downloads/TradingJournalPublisher-README.txt" download>Setup &amp; limitations</a></Button></div></div></li>
          <li className="flex gap-3"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary font-number text-xs text-primary-foreground">2</span><div className="min-w-0 flex-1"><p className="font-semibold text-foreground">Allow the publisher endpoint</p><p className="mt-1 text-sm text-muted-foreground">In {platform}, open Tools → Options → Expert Advisors, enable Allow WebRequest, then add the copied endpoint to the allowed list.</p><Button className="mt-2" size="sm" variant="outline" onClick={() => void copy(publisherEndpoint(), "Publisher endpoint")}><Copy className="mr-2 h-3.5 w-3.5" /> Copy publisher endpoint</Button></div></li>
          <li className="flex gap-3"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary font-number text-xs text-primary-foreground">3</span><div><p className="font-semibold text-foreground">Attach the EA and paste your key</p><p className="mt-1 text-sm text-muted-foreground">On the matching {platform} account, attach the EA to one chart. In its Inputs, enter your connection key and the copied endpoint in the corresponding fields. {isMt4 ? "MT4 input names and defaults have not been verified; if these fields are absent, use CSV import until the publisher configuration is confirmed." : "The reviewed MT5 source calls these ApiKey and EndpointURL; its defaults are PublishSeconds 60 and BatchSize 100. Supplied binary inputs may differ."} Enable {isMt4 ? "AutoTrading" : "Algo Trading"} for the EA to run, and confirm Last sync advances here. Live sync only refreshes this page; it cannot start your terminal EA.</p></div></li>
        </ol>
        <div className="flex items-start gap-2 rounded-lg bg-secondary/60 p-3 text-xs leading-relaxed text-muted-foreground"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-warning" /> Test on a demo account first and confirm Last sync advances. This is your supplied {platform} binary. It has not been independently audited or tested in Windows or Mac terminals here. {isMt4 ? "No MT4 source was supplied, so its payload, permissions and input names remain unverified." : "It has not been matched to the separate reviewed MT5 source."} Never enter your trading password. See setup notes for limitations.</div>
      </DialogContent>
    </Dialog>
  </>;
}
