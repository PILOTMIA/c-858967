import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Archive,
  BarChart3,
  BookOpen,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronRight,
  CircleDashed,
  ClipboardPaste,
  Download,
  FileImage,
  ImagePlus,
  KeyRound,
  Layers3,
  Loader2,
  Lock,
  NotebookPen,
  Plus,
  RotateCcw,
  ScanLine,
  Search,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import SetupReviewPanel from "@/components/journal/SetupReviewPanel";
import { plannedR, riskError, SAMPLE_DRAFT, tradeInputSchema, type ChartDraft, type TradeInput } from "@/lib/journal/chart";
import { SETUP_FOCUS, REVIEW_DEFINITIONS, type ReviewParameters } from "@/lib/journal/setups";
import { filterTrades, journalCsv, normaliseTrade, type JournalFilter, type JournalTrade, type TradeRow } from "@/lib/journal/records";
import { journalProgress } from "@/lib/journal/progress";
import JournalJourney from "@/components/journal/JournalJourney";
import AccountAnalytics from "@/components/journal/AccountAnalytics";
import JournalCompounding from "@/components/journal/JournalCompounding";

type FormValues = {
  symbol: string;
  timeframe: string;
  direction: TradeInput["direction"];
  entry: string;
  stopLoss: string;
  takeProfit: string;
  setup: string;
  session: TradeInput["session"];
  stage: TradeInput["stage"];
  tradeDate: string;
  notes: string;
  outcome: TradeInput["outcome"];
};

const emptyForm = (): FormValues => ({
  symbol: "",
  timeframe: "",
  direction: "unknown",
  entry: "",
  stopLoss: "",
  takeProfit: "",
  setup: "",
  session: "Unknown",
  stage: "planned",
  tradeDate: "",
  notes: "",
  outcome: "not_recorded",
});
const asNumber = (s: string) => (s.trim() === "" ? null : Number(s));
const price = (n: number | null) => (n == null ? "—" : String(n));
const outcomeLabels = { not_recorded: "Not recorded", win: "Win", loss: "Loss", breakeven: "Breakeven" } as const;
const stageLabels = { planned: "Planned", open: "Open", closed: "Closed" } as const;
const selectCls = "h-11 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/20";
const fieldCls = "block text-sm font-semibold text-foreground";
const panelCls = "modern-surface rounded-2xl";
const MARKET_GROUPS = [
  { label: "Forex majors", options: ["EURUSD", "GBPUSD", "USDJPY", "USDCHF", "AUDUSD", "USDCAD", "NZDUSD"] },
  { label: "Forex crosses", options: ["EURJPY", "GBPJPY", "AUDJPY", "NZDJPY", "EURGBP", "EURCHF", "EURAUD", "GBPAUD", "GBPCAD", "AUDCAD"] },
  { label: "Metals and crypto", options: ["XAUUSD", "XAGUSD", "BTCUSD", "ETHUSD"] },
  { label: "Indices and energy", options: ["SP500", "NAS100", "US30", "DXY", "USOIL", "UKOIL"] },
] as const;
const MARKET_OPTIONS: readonly string[] = MARKET_GROUPS.flatMap(group => [...group.options]);
const TIMEFRAMES = [
  { value: "1m", label: "1 minute" },
  { value: "5m", label: "5 minutes" },
  { value: "15m", label: "15 minutes" },
  { value: "30m", label: "30 minutes" },
  { value: "1h", label: "1 hour" },
  { value: "2h", label: "2 hours" },
  { value: "4h", label: "4 hours" },
  { value: "1d", label: "Daily" },
  { value: "1w", label: "Weekly" },
  { value: "1M", label: "Monthly" },
] as const;
const normaliseMarket = (value: string) => value.toUpperCase().replace(/[\s/]/g, "").slice(0, 30);
const FN_URL = `https://${import.meta.env.VITE_SUPABASE_PROJECT_ID}.supabase.co/functions/v1`;

async function callFunction(name: string, body: FormData, extra: Record<string, string> = {}) {
  const { data } = await supabase.auth.getSession();
  const res = await fetch(`${FN_URL}/${name}`, {
    method: "POST",
    body,
    headers: {
      ...extra,
      Authorization: `Bearer ${data.session?.access_token ?? ""}`,
      apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    },
  });
  const json = await res.json().catch(() => ({}));
  return { ok: res.ok, data: json };
}

async function hasImageSignature(file: File) {
  const b = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const s = (a: number, z: number) => String.fromCharCode(...b.slice(a, z));
  return (
    (b[0] === 0x89 && s(1, 4) === "PNG") ||
    (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) ||
    (s(0, 4) === "RIFF" && s(8, 12) === "WEBP")
  );
}

function StatCard({ icon, label, value, detail }: { icon: ReactNode; label: string; value: number; detail: string }) {
  return (
    <div className={`${panelCls} flex items-center gap-4 p-4 sm:p-5`}>
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">{label}</p>
        <p className="mt-0.5 font-number text-2xl text-foreground">{value}</p>
        <p className="truncate text-xs text-muted-foreground">{detail}</p>
      </div>
    </div>
  );
}

function FormSection({ number, title, description, children }: { number: string; title: string; description: string; children: ReactNode }) {
  return (
    <section className="space-y-4">
      <div className="flex items-start gap-3 border-b border-border/70 pb-3">
        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-secondary font-number text-[11px] text-secondary-foreground">
          {number}
        </span>
        <div>
          <h3 className="text-sm font-bold text-foreground">{title}</h3>
          <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{description}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

export default function Journal() {
  const [userId, setUserId] = useState<string | null | undefined>(undefined);
  const [view, setView] = useState<"review" | "journal" | "accounts" | "compounding">("review");
  const location = useLocation();
  const navigate = useNavigate();
  const [file, setFile] = useState<File | null>(null);
  const [imageUrl, setImageUrl] = useState("");
  const [imageKey, setImageKey] = useState<string | null>(null);
  const [isSample, setIsSample] = useState(false);
  const [draft, setDraft] = useState<ChartDraft | null>(null);
  const [form, setForm] = useState<FormValues>(emptyForm);
  const [marketMode, setMarketMode] = useState<"listed" | "custom">("listed");
  const [verified, setVerified] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState<"analyse" | "save" | "sample" | null>(null);
  const [error, setError] = useState("");
  const [providerDetails, setProviderDetails] = useState<{ code?: string; providerDetails?: string; requestId?: string } | null>(null);
  const [focus, setFocus] = useState<ReviewParameters["focus"]>("auto");
  const [context, setContext] = useState("");
  const [rules, setRules] = useState("");
  const [trades, setTrades] = useState<JournalTrade[]>([]);
  const [loading, setLoading] = useState(false);
  const [journalError, setJournalError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<JournalFilter>("all");
  const [archived, setArchived] = useState(false);
  const [selected, setSelected] = useState<JournalTrade | null>(null);
  const [selectedImage, setSelectedImage] = useState("");
  const [archiveBusy, setArchiveBusy] = useState(false);
  // The user's Anthropic key lives only in this component's memory: never persisted, cleared on reload.
  const [apiKey, setApiKey] = useState("");
  const [keyInput, setKeyInput] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const pickFileRef = useRef<(file: File) => Promise<boolean>>(async () => false);

  useEffect(() => {
    if (location.pathname === "/journal/compounding") setView("compounding");
    else if (location.pathname === "/journal/accounts") setView("accounts");
    else if (location.pathname === "/journal/reviews") setView("journal");
    else if (location.pathname === "/journal" || location.pathname === "/journal/") setView("review");
  }, [location.pathname]);

  function changeView(next: "review" | "journal" | "accounts" | "compounding") {
    setView(next);
    navigate(next === "compounding" ? "/journal/compounding" : next === "accounts" ? "/journal/accounts" : next === "journal" ? "/journal/reviews" : "/journal");
  }

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => setUserId(session?.user.id ?? null));
    supabase.auth.getUser().then(({ data }) => setUserId(data.user?.id ?? null));
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => () => {
    if (imageUrl.startsWith("blob:")) URL.revokeObjectURL(imageUrl);
  }, [imageUrl]);

  const loadJournal = useCallback(async () => {
    setLoading(true);
    setJournalError("");
    const { data, error } = await supabase
      .from("trades")
      .select("id, created_at, archived, record, image_key")
      .order("created_at", { ascending: false })
      .limit(500);
    if (error) setJournalError("Could not load your journal.");
    else setTrades((data as TradeRow[]).map(normaliseTrade));
    setLoading(false);
  }, []);

  useEffect(() => {
    if (userId) void loadJournal();
    else setTrades([]);
  }, [userId, loadJournal]);

  useEffect(() => {
    function onPaste(event: ClipboardEvent) {
      if (view !== "review" || !userId || busy) return;
      const target = event.target;
      if (target instanceof HTMLElement && target.closest("input, textarea, select, [contenteditable='true']")) return;
      const image = Array.from(event.clipboardData?.files ?? []).find(item => item.type.startsWith("image/"))
        ?? Array.from(event.clipboardData?.items ?? []).find(item => item.type.startsWith("image/"))?.getAsFile();
      if (!image) return;
      event.preventDefault();
      void pickFileRef.current(image).then(ok => { if (ok) toast.success("Screenshot pasted — no saved file needed."); });
    }
    document.addEventListener("paste", onPaste);
    return () => document.removeEventListener("paste", onPaste);
  }, [view, userId, busy]);

  useEffect(() => {
    setSelectedImage("");
    if (!selected?.imageKey) return;
    let cancelled = false;
    supabase.storage.from("chart-images").createSignedUrl(selected.imageKey, 300).then(({ data }) => {
      if (!cancelled && data) setSelectedImage(data.signedUrl);
    });
    return () => {
      cancelled = true;
    };
  }, [selected?.id, selected?.imageKey]);

  function update<K extends keyof FormValues>(key: K, value: FormValues[K]) {
    setForm(f => ({ ...f, [key]: value }));
    setVerified(false);
    setError("");
  }

  function settingsChanged() {
    setDraft(null);
    setVerified(false);
    setError("");
  }

  function reset() {
    setFile(null);
    setImageUrl("");
    setImageKey(null);
    setIsSample(false);
    setDraft(null);
    setForm(emptyForm());
    setMarketMode("listed");
    setVerified(false);
    setError("");
    setProviderDetails(null);
  }

  async function pickFile(next: File) {
    if (!["image/png", "image/jpeg", "image/webp"].includes(next.type)) {
      setError("Choose a PNG, JPG or WebP screenshot.");
      return false;
    }
    if (next.size > 5 * 1024 * 1024) {
      setError("Choose an image smaller than 5 MB.");
      return false;
    }
    if (!(await hasImageSignature(next))) {
      setError("This file is not a valid PNG, JPG or WebP image.");
      return false;
    }
    reset();
    setFile(next);
    setImageUrl(URL.createObjectURL(next));
    return true;
  }
  pickFileRef.current = pickFile;

  async function pasteChart() {
    if (!navigator.clipboard?.read) {
      toast.info("Click the chart area, then press Ctrl+V or Cmd+V to paste your screenshot.");
      return;
    }
    try {
      const items = await navigator.clipboard.read();
      for (const item of items) {
        const type = item.types.find(candidate => candidate.startsWith("image/"));
        if (!type) continue;
        const blob = await item.getType(type);
        const extension = type === "image/jpeg" ? "jpg" : type.split("/")[1] || "png";
        const pastedFile = new File([blob], `clipboard-chart.${extension}`, { type });
        if (await pickFile(pastedFile)) toast.success("Screenshot pasted — no saved file needed.");
        return;
      }
      toast.error("Your clipboard has no image. Copy the screenshot itself, then try again.");
    } catch {
      toast.error("Clipboard access was blocked. Click the chart area and press Ctrl+V or Cmd+V instead.");
    }
  }

  function applyDraft(d: ChartDraft) {
    const symbol = normaliseMarket(d.symbol || "");
    setDraft(d);
    setVerified(false);
    setMarketMode(symbol && !MARKET_OPTIONS.includes(symbol) ? "custom" : "listed");
    setForm(f => ({
      ...f,
      symbol,
      timeframe: d.timeframe || "",
      direction: d.direction || "unknown",
      entry: d.entry == null ? "" : String(d.entry),
      stopLoss: d.stopLoss == null ? "" : String(d.stopLoss),
      takeProfit: d.takeProfit == null ? "" : String(d.takeProfit),
      setup: d.setup || "",
    }));
  }

  async function loadSample() {
    setBusy("sample");
    try {
      const res = await fetch("/sample-chart.png");
      if (!res.ok) throw new Error();
      const f = new File([await res.blob()], "prepared-sample-chart.png", { type: "image/png" });
      if (await pickFile(f)) {
        setIsSample(true);
        setFocus("auto");
        setContext("Prepared sample chart");
        setRules("");
        applyDraft(SAMPLE_DRAFT);
        setForm(v => ({ ...v, session: "London" }));
        toast("Prepared sample loaded. These are example details, not a live AI reading.");
      }
    } catch {
      setError("The sample chart could not be loaded.");
    }
    setBusy(null);
  }

  async function analyse() {
    if (!file || busy || !apiKey) return;
    setBusy("analyse");
    setError("");
    setProviderDetails(null);
    const body = new FormData();
    body.append("image", file);
    body.append("focus", focus);
    body.append("context", context);
    body.append("rules", rules);
    const { ok, data } = await callFunction("analyse-chart", body, { "x-claude-key": apiKey }).catch(() => ({
      ok: false,
      data: { error: "Could not reach the analysis service." },
    }));
    setBusy(null);
    if (!ok) {
      setError(data.error || "The chart could not be read.");
      setProviderDetails(data);
      return;
    }
    if (!data.draft?.isTradingChart) {
      setError(data.draft?.summary || "Try a screenshot with a financial price chart.");
      return;
    }
    setIsSample(false);
    applyDraft(data.draft);
    setImageKey(data.imageKey);
    toast("Setup assessment ready. Check the evidence and trade details before saving.");
  }

  function recordInput(): TradeInput | null {
    const parsed = tradeInputSchema.safeParse({
      ...form,
      entry: asNumber(form.entry),
      stopLoss: asNumber(form.stopLoss),
      takeProfit: asNumber(form.takeProfit),
      verified,
      isSample,
      analysis: draft,
    });
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      setError(
        issue?.path[0] === "verified"
          ? "Tick the confirmation box before saving."
          : ["entry", "stopLoss", "takeProfit"].includes(String(issue?.path[0]))
            ? "Prices must be positive numbers, or left blank if not shown."
            : issue?.message || "Please check the trade details.",
      );
      return null;
    }
    const risk = riskError(parsed.data);
    if (risk) {
      setError(risk);
      return null;
    }
    return parsed.data;
  }

  function requestSave() {
    if (recordInput()) setConfirmOpen(true);
  }

  async function save() {
    const record = recordInput();
    if (!record || !file) return;
    setConfirmOpen(false);
    setBusy("save");
    setError("");
    const beforeProgress = journalProgress(trades);
    const body = new FormData();
    body.append("record", JSON.stringify(record));
    if (imageKey) body.append("imageKey", imageKey);
    else body.append("image", file);
    const { ok, data } = await callFunction("save-trade", body).catch(() => ({
      ok: false,
      data: { error: "Could not reach the journal." },
    }));
    setBusy(null);
    if (!ok) {
      setError(data.error || "Could not save your review.");
      return;
    }
    const trade = normaliseTrade(data.trade);
    const nextTrades = [trade, ...trades];
    const afterProgress = journalProgress(nextTrades);
    const earnedXp = afterProgress.xp - beforeProgress.xp;
    setTrades(nextTrades);
    reset();
    setView("journal");
    setArchived(false);
    setSelected(trade);
    toast.success(afterProgress.level > beforeProgress.level ? `Level up: ${afterProgress.levelName}!` : `+${earnedXp} Learning XP`, { description: "Your review is saved to your private journal." });
  }

  async function toggleArchive(t: JournalTrade) {
    setArchiveBusy(true);
    const { error } = await supabase.from("trades").update({ archived: !t.archived }).eq("id", t.id);
    setArchiveBusy(false);
    if (error) {
      toast.error("Could not update the review.");
      return;
    }
    const updated = { ...t, archived: !t.archived };
    setTrades(prev => prev.map(r => (r.id === t.id ? updated : r)));
    setSelected(updated);
    toast(updated.archived ? "Review archived. You can restore it any time." : "Review restored.");
  }

  const filtered = useMemo(() => filterTrades(trades, { archived, filter, search }), [trades, archived, filter, search]);

  function exportCsv() {
    const url = URL.createObjectURL(new Blob([journalCsv(filtered)], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "trading-journal.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const rr = plannedR({
    direction: form.direction,
    entry: asNumber(form.entry),
    stopLoss: asNumber(form.stopLoss),
    takeProfit: asNumber(form.takeProfit),
  });

  if (userId === undefined) {
    return (
      <main className="container mx-auto flex justify-center px-4 py-16">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </main>
    );
  }

  if (!userId) {
    return (
      <main className="container mx-auto max-w-lg px-4 py-16 text-center">
        <div className={`${panelCls} space-y-5 p-8`}>
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Lock className="h-7 w-7" />
          </div>
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Private workspace</p>
            <h1 className="text-3xl text-foreground">Trading Journal</h1>
            <p className="leading-relaxed text-muted-foreground">
              Sign in to review charts and keep a private journal. Your trades and chart images are visible only to you.
            </p>
          </div>
          <Button asChild size="lg" className="w-full">
            <Link to="/auth">Sign in to your journal</Link>
          </Button>
          <Button asChild variant="link" className="w-full">
            <Link to="/forgot-password">Forgot password?</Link>
          </Button>
        </div>
      </main>
    );
  }

  const activeTrades = trades.filter(t => !t.archived);
  const progress = journalProgress(trades);
  const activeCount = activeTrades.length;
  const openCount = activeTrades.filter(t => t.stage === "open" && !t.isSample).length;
  const sampleCount = activeTrades.filter(t => t.isSample).length;
  const archivedCount = trades.length - activeCount;
  const visibleCount = archived ? archivedCount : activeCount;

  return (
    <main className="relative mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-96 bg-gradient-to-b from-primary/10 via-primary/[0.025] to-transparent" />

      <header className={`${panelCls} relative overflow-hidden p-5 sm:p-7`}>
        <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-primary/10 blur-3xl" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4">
            <div className="hidden h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-primary/25 bg-primary/10 text-primary sm:flex">
              <NotebookPen className="h-7 w-7" />
            </div>
            <div>
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Private workspace</p>
                <Badge variant="outline" className="gap-1 border-border/70 bg-background/50 text-[10px] text-muted-foreground">
                  <ShieldCheck className="h-3 w-3 text-primary" /> Private by default
                </Badge>
              </div>
              <h1 className="font-display text-3xl tracking-tight text-foreground sm:text-4xl">Trading Journal</h1>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                Capture the setup, check the details, and keep the lesson. Every review starts with your chart—not a trade signal.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-1 rounded-xl border border-border/70 bg-background/70 p-1 sm:grid-cols-4" role="tablist" aria-label="Journal views">
            <button
              type="button"
              role="tab"
              aria-selected={view === "review"}
              onClick={() => changeView("review")}
              className={`flex h-11 items-center justify-center gap-2 rounded-lg px-2 text-xs font-semibold transition-colors sm:px-4 sm:text-sm ${view === "review" ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:bg-secondary hover:text-foreground"}`}
            >
              <ScanLine className="h-4 w-4" /> New review
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={view === "journal"}
              onClick={() => changeView("journal")}
              className={`flex h-11 items-center justify-center gap-2 rounded-lg px-2 text-xs font-semibold transition-colors sm:px-4 sm:text-sm ${view === "journal" ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:bg-secondary hover:text-foreground"}`}
            >
              <BookOpen className="h-4 w-4" /> My journal
              <span className={`hidden rounded-md px-1.5 py-0.5 font-number text-xs sm:inline ${view === "journal" ? "bg-primary-foreground/15" : "bg-secondary"}`}>{activeCount}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={view === "accounts"}
              onClick={() => changeView("accounts")}
              className={`flex h-11 items-center justify-center gap-2 rounded-lg px-2 text-xs font-semibold transition-colors sm:px-4 sm:text-sm ${view === "accounts" ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:bg-secondary hover:text-foreground"}`}
            >
              <BarChart3 className="h-4 w-4" /> Accounts
            </button>
            <Button role="tab" aria-selected={view === "compounding"} variant={view === "compounding" ? "default" : "ghost"} className="h-11 gap-2 px-2 text-xs sm:text-sm" onClick={() => changeView("compounding")}><TrendingUp className="h-4 w-4" />Compounding</Button>
          </div>
        </div>
      </header>

      {(view === "review" || view === "journal") && <section className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Journal summary">
        <StatCard icon={<BookOpen className="h-5 w-5" />} label="Active" value={activeCount} detail="Saved reviews" />
        <StatCard icon={<CircleDashed className="h-5 w-5" />} label="Open" value={openCount} detail="Real trade plans" />
        <StatCard icon={<Sparkles className="h-5 w-5" />} label="Samples" value={sampleCount} detail="Practice reviews" />
        <StatCard icon={<Archive className="h-5 w-5" />} label="Archived" value={archivedCount} detail="Restorable anytime" />
      </section>}

      {(view === "review" || view === "journal") && <JournalJourney progress={progress} />}

      {view === "compounding" && userId ? <JournalCompounding ownerId={userId} /> : view === "accounts" ? <AccountAnalytics /> : view === "review" ? (
        <>
          <ol className={`${panelCls} mt-5 grid gap-2 p-3 sm:grid-cols-3`} aria-label="Review progress">
            {[
              { number: "1", title: "Add your chart", detail: file ? "Chart attached" : "Upload or use the sample", complete: !!file },
              { number: "2", title: "Check the setup", detail: draft ? "Assessment ready" : "AI optional; manual works", complete: !!draft },
              { number: "3", title: "Confirm and save", detail: verified ? "Details checked" : "Your confirmation required", complete: verified },
            ].map(step => (
              <li key={step.number} className={`flex items-center gap-3 rounded-xl px-3 py-3 ${step.complete ? "bg-primary/[0.07]" : ""}`}>
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border font-number text-xs ${step.complete ? "border-primary/30 bg-primary text-primary-foreground" : "border-border bg-background text-muted-foreground"}`}>
                  {step.complete ? <Check className="h-4 w-4" /> : step.number}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground">{step.title}</p>
                  <p className="truncate text-xs text-muted-foreground">{step.detail}</p>
                </div>
              </li>
            ))}
          </ol>

          <div className="mt-5 grid items-start gap-5 xl:grid-cols-[minmax(0,1.12fr)_minmax(380px,0.88fr)]">
            <div className="min-w-0 space-y-5">
              <section className={`${panelCls} p-4 sm:p-6`} aria-labelledby="chart-heading">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Step 1</p>
                    <h2 id="chart-heading" className="mt-1 text-xl text-foreground">Start with your chart</h2>
                    <p className="mt-1 text-sm text-muted-foreground">Add a screenshot, then review it yourself or request an AI assessment.</p>
                  </div>
                  {isSample && <Badge variant="outline" className="border-primary/30 bg-primary/10 text-primary">Prepared sample</Badge>}
                </div>

                <input
                  ref={inputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  hidden
                  onChange={e => {
                    const f = e.target.files?.[0];
                    if (f) void pickFile(f);
                    e.target.value = "";
                  }}
                  data-testid="chart-input"
                />

                {!file ? (
                  <div
                    className="group mt-5 rounded-2xl border border-dashed border-primary/30 bg-primary/[0.035] px-5 py-10 text-center transition-colors hover:border-primary/60 hover:bg-primary/[0.06] sm:py-12"
                    onDragOver={e => e.preventDefault()}
                    onDrop={e => {
                      e.preventDefault();
                      const f = e.dataTransfer.files[0];
                      if (f) void pickFile(f);
                    }}
                  >
                    <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-primary/20 bg-card text-primary shadow-sm transition-transform group-hover:-translate-y-0.5">
                      <ImagePlus className="h-7 w-7" />
                    </div>
                    <h3 className="mt-5 text-lg text-foreground">Paste or drop your chart here</h3>
                    <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
                      Copy a screenshot, then press Ctrl+V or Cmd+V. No need to save it as a file first.
                    </p>
                    <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
                      <Button size="lg" onClick={() => void pasteChart()} disabled={!!busy}>
                        <ClipboardPaste className="mr-2 h-4 w-4" /> Paste screenshot
                      </Button>
                      <Button size="lg" variant="outline" onClick={() => inputRef.current?.click()}>
                        <ImagePlus className="mr-2 h-4 w-4" /> Choose a file
                      </Button>
                      <Button size="lg" variant="outline" onClick={loadSample} disabled={!!busy}>
                        {busy === "sample" ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
                        Try prepared sample
                      </Button>
                    </div>
                    <p className="mt-4 text-xs text-muted-foreground">PNG, JPG or WebP · Up to 5 MB · No AI key needed for the sample or manual entry.</p>
                  </div>
                ) : (
                  <div className="mt-5 space-y-4">
                    <div className="overflow-hidden rounded-xl border border-border bg-background p-2">
                      <img
                        src={imageUrl}
                        alt={isSample ? "Prepared illustrative GBPUSD 15-minute sample chart" : "Your uploaded chart"}
                        className="max-h-[560px] w-full rounded-lg object-contain"
                      />
                    </div>
                    <div className="flex flex-col gap-3 rounded-xl border border-border/70 bg-background/50 p-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex min-w-0 items-center gap-3">
                        <FileImage className="h-5 w-5 shrink-0 text-primary" />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-foreground">{isSample ? "Prepared example chart" : file.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {isSample ? "Illustrative data · not a live market chart" : `${(file.size / 1024).toFixed(0)} KB · ready for your review`}
                          </p>
                        </div>
                      </div>
                      <div className="flex shrink-0 flex-wrap gap-2">
                        <Button variant="outline" size="sm" onClick={() => inputRef.current?.click()} disabled={!!busy}>Choose file</Button>
                        <Button variant="outline" size="sm" onClick={() => void pasteChart()} disabled={!!busy}><ClipboardPaste className="mr-1.5 h-3.5 w-3.5" /> Paste</Button>
                        {!isSample && (
                          <Button size="sm" onClick={analyse} disabled={!!busy || !apiKey} title={apiKey ? undefined : "Add your own Anthropic key to run an AI review"}>
                            {busy === "analyse" ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
                            {busy === "analyse" ? "Reading chart…" : draft ? "Reassess setup" : "Analyse setup"}
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                <details className="group mt-5 overflow-hidden rounded-xl border border-border/70 bg-background/40">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4">
                    <span className="flex items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
                        <KeyRound className="h-4 w-4" />
                      </span>
                      <span>
                        <span className="block text-sm font-semibold text-foreground">Optional AI chart review</span>
                        <span className="mt-0.5 block text-xs text-muted-foreground">Use your own Anthropic key for this tab only</span>
                      </span>
                    </span>
                    <Badge variant="outline" className={apiKey ? "border-primary/30 text-primary" : "text-muted-foreground"}>
                      {apiKey ? "Key added" : "Not connected"}
                    </Badge>
                  </summary>
                  <div className="space-y-4 border-t border-border/70 p-4">
                    {apiKey ? (
                      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-primary/20 bg-primary/[0.06] p-3">
                        <span className="flex items-center gap-2 text-sm text-foreground"><CheckCircle2 className="h-4 w-4 text-primary" /> Key added for this tab.</span>
                        <Button size="sm" variant="outline" onClick={() => setApiKey("")}>Remove key</Button>
                      </div>
                    ) : (
                      <div className="flex flex-col gap-2 sm:flex-row">
                        <Input
                          type="password"
                          autoComplete="off"
                          spellCheck={false}
                          aria-label="Anthropic API key"
                          placeholder="Paste your Anthropic API key"
                          value={keyInput}
                          maxLength={1000}
                          onChange={e => setKeyInput(e.target.value)}
                          className="h-11"
                        />
                        <Button
                          variant="outline"
                          className="h-11 shrink-0"
                          onClick={() => {
                            const k = keyInput.trim();
                            if (k.length < 15 || /\s/.test(k)) {
                              toast.error("Paste a valid Anthropic API key.");
                              return;
                            }
                            setApiKey(k);
                            setKeyInput("");
                          }}
                        >
                          Use for this tab
                        </Button>
                      </div>
                    )}
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      Your key stays in this tab and is only sent to Anthropic to run your review. Anthropic bills your account; the site owner pays nothing.
                    </p>
                    {!apiKey && (
                      <p className="text-xs leading-relaxed text-muted-foreground">
                        AI review is off without a key. Get one from the <a className="text-primary underline underline-offset-2" href="https://console.anthropic.com/settings/keys" target="_blank" rel="noopener noreferrer">Anthropic console</a>, or continue with the prepared sample or manual entry.
                      </p>
                    )}
                    <label className={fieldCls}>
                      Review focus
                      <select
                        className={`${selectCls} mt-2`}
                        value={focus}
                        onChange={e => {
                          setFocus(e.target.value as ReviewParameters["focus"]);
                          settingsChanged();
                        }}
                        disabled={!!busy}
                      >
                        {SETUP_FOCUS.map(f => <option key={f.id} value={f.id}>{f.label}</option>)}
                      </select>
                    </label>
                    <details className="rounded-lg border border-border/60 p-3 text-sm">
                      <summary className="cursor-pointer font-semibold text-foreground">Add chart context and your rules <span className="font-normal text-muted-foreground">(optional)</span></summary>
                      <div className="mt-3 space-y-3">
                        <Textarea value={context} maxLength={1200} rows={2} placeholder="e.g. M15, London session; the shaded range is Asia." onChange={e => { setContext(e.target.value); settingsChanged(); }} aria-label="Chart context" />
                        <Textarea value={rules} maxLength={2400} rows={3} placeholder="e.g. Require a sweep of the Asia low, then an M15 close above the prior swing." onChange={e => { setRules(e.target.value); settingsChanged(); }} aria-label="Your setup rules" />
                        <p className="text-xs leading-relaxed text-muted-foreground">These guide the assessment; they are not proof a condition is visible.</p>
                      </div>
                    </details>
                    <details className="rounded-lg border border-border/60 p-3 text-sm">
                      <summary className="cursor-pointer font-semibold text-foreground">How the review labels evidence</summary>
                      <div className="mt-3 space-y-2">
                        {REVIEW_DEFINITIONS.map(d => (
                          <p key={d.title} className="leading-relaxed"><strong className="text-foreground">{d.title}: </strong><span className="text-muted-foreground">{d.text}</span></p>
                        ))}
                      </div>
                    </details>
                  </div>
                </details>
              </section>

              {draft && <SetupReviewPanel draft={draft} isSample={isSample} />}

              {draft && (
                <details className={`${panelCls} p-4 text-sm sm:p-5`}>
                  <summary className="cursor-pointer font-semibold text-foreground">{isSample ? "Original example draft" : "Original AI draft"}</summary>
                  <p className="mt-3 leading-relaxed text-foreground">{draft.summary}</p>
                  <div className="mt-3 space-y-2">
                    {draft.observations.map((o, i) => (
                      <div key={i} className="flex flex-col gap-2 rounded-lg bg-background/50 p-3 sm:flex-row sm:items-start">
                        <Badge variant="outline" className="w-fit shrink-0">{o.kind === "visible" ? "Visible" : o.kind === "interpretation" ? "Interpretation" : "Not shown"}</Badge>
                        <span className="leading-relaxed text-muted-foreground">{o.text}</span>
                      </div>
                    ))}
                  </div>
                </details>
              )}
            </div>

            <section className={`${panelCls} min-w-0 p-4 sm:p-6`} aria-labelledby="details-heading">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Steps 2 and 3</p>
                  <h2 id="details-heading" className="mt-1 text-xl text-foreground">Make it your review</h2>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                    {draft ? "Check the draft and correct anything that needs it." : "Fill in the details yourself. AI review is always optional."}
                  </p>
                </div>
                <Badge variant="outline" className="shrink-0 text-muted-foreground">Editable</Badge>
              </div>

              <div className="mt-6 space-y-7">
                <FormSection number="01" title="Market and setup" description="Identify what you are reviewing and the idea you want to remember.">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className={fieldCls}>Pair or market
                      <select
                        aria-label="Pair or market"
                        className={`${selectCls} mt-2`}
                        value={marketMode === "custom" ? "__custom" : form.symbol}
                        onChange={e => {
                          if (e.target.value === "__custom") {
                            setMarketMode("custom");
                            update("symbol", "");
                          } else {
                            setMarketMode("listed");
                            update("symbol", e.target.value);
                          }
                        }}
                      >
                        <option value="" disabled>Select a market</option>
                        {MARKET_GROUPS.map(group => (
                          <optgroup key={group.label} label={group.label}>
                            {group.options.map(symbol => <option key={symbol} value={symbol}>{symbol}</option>)}
                          </optgroup>
                        ))}
                        <option value="__custom">Other market…</option>
                      </select>
                    </label>
                    <label className={fieldCls}>Timeframe
                      <select aria-label="Timeframe" className={`${selectCls} mt-2`} value={form.timeframe} onChange={e => update("timeframe", e.target.value)}>
                        <option value="" disabled>Select a timeframe</option>
                        {TIMEFRAMES.map(timeframe => <option key={timeframe.value} value={timeframe.value}>{timeframe.label}</option>)}
                        {form.timeframe && !TIMEFRAMES.some(timeframe => timeframe.value === form.timeframe) && <option value={form.timeframe}>{form.timeframe} · from chart</option>}
                      </select>
                    </label>
                  </div>
                  {marketMode === "custom" && (
                    <label className={fieldCls}>Custom market name
                      <Input className="mt-2 h-11" value={form.symbol} onChange={e => update("symbol", normaliseMarket(e.target.value))} placeholder="e.g. CADJPY" maxLength={30} autoFocus />
                    </label>
                  )}
                  <label className={fieldCls}>Setup name
                    <Input className="mt-2 h-11" value={form.setup} onChange={e => update("setup", e.target.value)} maxLength={100} placeholder="e.g. Asian range sweep" />
                  </label>
                </FormSection>

                <FormSection number="02" title="Your trade plan" description="Record only levels you can verify. Blank fields stay blank; nothing is inferred as a fill.">
                  <fieldset>
                    <legend className="text-sm font-semibold text-foreground">Trade direction</legend>
                    {form.direction !== "unknown" && <div className="mt-1 text-right"><button type="button" className="text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground" onClick={() => update("direction", "unknown")}>Clear selection</button></div>}
                    <div className="mt-2 grid grid-cols-2 gap-3">
                      <Button type="button" className="h-12 text-base" variant={form.direction === "long" ? "default" : "outline"} aria-pressed={form.direction === "long"} onClick={() => update("direction", "long")}>
                        <TrendingUp className="mr-2 h-5 w-5" /> Long
                      </Button>
                      <Button type="button" className="h-12 text-base" variant={form.direction === "short" ? "default" : "outline"} aria-pressed={form.direction === "short"} onClick={() => update("direction", "short")}>
                        <TrendingDown className="mr-2 h-5 w-5" /> Short
                      </Button>
                    </div>
                    <p className="mt-2 text-xs text-muted-foreground">Choose Long or Short only when it is shown or part of your plan.</p>
                  </fieldset>
                  <div className="grid gap-4 sm:grid-cols-3">
                    {([["entry", "Entry price"], ["stopLoss", "Stop loss"], ["takeProfit", "Take profit"]] as const).map(([k, label]) => (
                      <label key={k} className={fieldCls}>{label}
                        <Input className="mt-2 h-11 font-number" type="number" min="0" step="any" inputMode="decimal" value={form[k]} onChange={e => update(k, e.target.value)} placeholder="Not shown" />
                      </label>
                    ))}
                  </div>
                  <div className="flex items-center gap-3 rounded-xl border border-primary/20 bg-primary/[0.055] p-4">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"><Target className="h-5 w-5" /></div>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Planned reward to risk</p>
                      <p className="mt-0.5 font-number text-xl text-foreground">{rr == null ? "—" : `1 : ${rr.toFixed(2)}`}</p>
                      <p className="text-xs text-muted-foreground">Calculated from your levels, not a confirmed result.</p>
                    </div>
                  </div>
                </FormSection>

                <FormSection number="03" title="Journal context" description="Add the details that will make this review useful when you return to it.">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className={fieldCls}>Session
                      <select className={`${selectCls} mt-2`} value={form.session} onChange={e => update("session", e.target.value as FormValues["session"])}>
                        {["Unknown", "Asia", "London", "New York", "Other"].map(s => <option key={s}>{s}</option>)}
                      </select>
                    </label>
                    <label className={fieldCls}>Trade stage
                      <select className={`${selectCls} mt-2`} value={form.stage} onChange={e => update("stage", e.target.value as FormValues["stage"])}>
                        {Object.entries(stageLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                      </select>
                    </label>
                    <label className={fieldCls}>Outcome <span className="font-normal text-muted-foreground">(your record)</span>
                      <select className={`${selectCls} mt-2`} value={form.outcome} onChange={e => update("outcome", e.target.value as FormValues["outcome"])}>
                        {Object.entries(outcomeLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                      </select>
                    </label>
                    <label className={fieldCls}>Trade date <span className="font-normal text-muted-foreground">(optional)</span>
                      <Input className="mt-2 h-11" type="date" value={form.tradeDate} onChange={e => update("tradeDate", e.target.value)} />
                    </label>
                  </div>
                  <label className={fieldCls}>Your review note <span className="font-normal text-muted-foreground">(optional)</span>
                    <Textarea className="mt-2 min-h-28 leading-relaxed" value={form.notes} onChange={e => update("notes", e.target.value)} rows={4} maxLength={5000} placeholder="Why this setup? What will you check next time?" />
                  </label>
                </FormSection>
              </div>

              {error && (
                <div role="alert" className="mt-6 rounded-xl border border-destructive/50 bg-destructive/10 p-4 text-sm leading-relaxed text-foreground">
                  {error}
                  {providerDetails?.code === "billing" && <a className="ml-1 text-primary underline" href="https://platform.claude.com/settings/billing" target="_blank" rel="noopener noreferrer">Open Claude Billing</a>}
                  {providerDetails?.providerDetails && (
                    <details className="mt-2"><summary className="cursor-pointer text-xs">Technical details</summary><p className="mt-1 text-xs">{providerDetails.providerDetails}</p>{providerDetails.requestId && <small>Reference: {providerDetails.requestId}</small>}</details>
                  )}
                </div>
              )}

              <div className="mt-7 rounded-xl border border-border/70 bg-background/50 p-4">
                <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed text-foreground">
                  <input type="checkbox" className="mt-0.5 h-4 w-4 shrink-0 accent-primary" checked={verified} onChange={e => setVerified(e.target.checked)} disabled={!file || !!busy} />
                  <span><strong>I’ve checked these details against my chart.</strong><span className="mt-1 block text-xs text-muted-foreground">Required before saving. You will see one final confirmation.</span></span>
                </label>
                <Button size="lg" className="mt-4 h-12 w-full" onClick={requestSave} disabled={!file || !verified || !!busy}>
                  {busy === "save" ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <BookOpen className="mr-2 h-4 w-4" />}
                  {busy === "save" ? "Saving your review…" : "Review and save"}
                </Button>
                <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-xs text-primary"><Sparkles className="h-3.5 w-3.5" /> Earn Learning XP, with bonuses for a complete plan and thoughtful notes.</p>
                <p className="mt-2 flex items-center justify-center gap-1.5 text-center text-xs text-muted-foreground"><Lock className="h-3 w-3" /> Private to your account. Never shared publicly.</p>
              </div>
            </section>
          </div>
        </>
      ) : (
        <section className={`${panelCls} mt-5 overflow-hidden`} aria-labelledby="saved-reviews-heading">
          <div className="border-b border-border/70 p-4 sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Your private library</p>
                <h2 id="saved-reviews-heading" className="mt-1 text-xl text-foreground">Saved reviews</h2>
                <p className="mt-1 text-sm text-muted-foreground">Revisit the plan, the evidence, and the lesson—not just the outcome.</p>
              </div>
              <Button onClick={() => setView("review")}><Plus className="mr-2 h-4 w-4" /> New review</Button>
            </div>

            <div className="mt-6 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
              <div className="grid grid-cols-2 self-start rounded-xl border border-border/70 bg-background p-1">
                <button type="button" onClick={() => setArchived(false)} className={`flex h-9 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors ${!archived ? "bg-secondary text-foreground" : "text-muted-foreground hover:text-foreground"}`}>
                  Active <span className="font-number text-xs">{activeCount}</span>
                </button>
                <button type="button" onClick={() => setArchived(true)} className={`flex h-9 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors ${archived ? "bg-secondary text-foreground" : "text-muted-foreground hover:text-foreground"}`}>
                  Archived <span className="font-number text-xs">{archivedCount}</span>
                </button>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row">
                <div className="relative min-w-0 sm:w-64">
                  <Search className="absolute left-3 top-3.5 h-4 w-4 text-muted-foreground" />
                  <Input className="h-11 pl-9" aria-label="Search journal" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search market, setup, notes…" />
                </div>
                <select aria-label="Filter reviews" className={`${selectCls} sm:w-48`} value={filter} onChange={e => setFilter(e.target.value as JournalFilter)}>
                  <option value="all">All reviews</option>
                  <option value="planned">Planned · real</option>
                  <option value="open">Open · real</option>
                  <option value="closed">Closed · real</option>
                  <option value="sample">Samples only</option>
                </select>
                <Button variant="outline" className="h-11" onClick={exportCsv} disabled={!filtered.length}><Download className="mr-2 h-4 w-4" /> Export CSV</Button>
              </div>
            </div>
          </div>

          <div className="p-4 sm:p-6">
            <div className="mb-4 flex items-center justify-between gap-3 text-xs text-muted-foreground">
              <span>{loading ? "Updating…" : `${filtered.length} of ${visibleCount} ${visibleCount === 1 ? "review" : "reviews"}`}</span>
              <span className="hidden items-center gap-1.5 sm:flex"><ShieldCheck className="h-3.5 w-3.5 text-primary" /> Summary data only in CSV exports</span>
            </div>

            {loading ? (
              <div className="flex flex-col items-center justify-center py-16 text-center"><Loader2 className="h-6 w-6 animate-spin text-primary" /><p className="mt-3 text-sm text-muted-foreground">Opening your journal…</p></div>
            ) : journalError ? (
              <div className="py-16 text-center"><p className="text-foreground">{journalError}</p><Button className="mt-4" variant="outline" onClick={loadJournal}>Try again</Button></div>
            ) : !filtered.length ? (
              <div className="flex flex-col items-center rounded-2xl border border-dashed border-border bg-background/40 px-5 py-14 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-secondary text-secondary-foreground">
                  {search || filter !== "all" ? <Search className="h-6 w-6" /> : archived ? <Archive className="h-6 w-6" /> : <NotebookPen className="h-6 w-6" />}
                </div>
                <h3 className="mt-4 text-lg text-foreground">{search || filter !== "all" ? "No matching reviews" : archived ? "No archived reviews" : "Your journal is ready"}</h3>
                <p className="mt-1 max-w-md text-sm leading-relaxed text-muted-foreground">
                  {search || filter !== "all" ? "Try another search or choose a different filter." : archived ? "Archived reviews can be restored whenever you need them." : "Save your first checked chart review and it will appear here."}
                </p>
                {!archived && !search && filter === "all" && <Button className="mt-5" onClick={() => setView("review")}><Plus className="mr-2 h-4 w-4" /> Create your first review</Button>}
              </div>
            ) : (
              <ul className="grid gap-4 md:grid-cols-2">
                {filtered.map(t => (
                  <li key={t.id}>
                    <button
                      className="group flex h-full w-full flex-col rounded-2xl border border-border/70 bg-background/45 p-5 text-left transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:bg-primary/[0.035] focus:outline-none focus:ring-2 focus:ring-primary"
                      onClick={() => setSelected(t)}
                      aria-label={`Open ${t.symbol} ${t.setup || "chart"} review`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <strong className="font-display text-xl tracking-tight text-foreground">{t.symbol}</strong>
                            {t.isSample && <Badge variant="outline" className="border-primary/30 text-primary">Sample</Badge>}
                          </div>
                          <p className="mt-1 text-sm text-muted-foreground">{t.timeframe || "Timeframe not recorded"}</p>
                        </div>
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors group-hover:border-primary/30 group-hover:bg-primary/10 group-hover:text-primary"><ChevronRight className="h-4 w-4" /></span>
                      </div>

                      <p className="mt-4 line-clamp-2 min-h-10 text-sm font-semibold leading-relaxed text-foreground">{t.setup || "No setup name recorded"}</p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <Badge variant="outline" className="bg-card">{t.direction === "unknown" ? "Direction not shown" : t.direction === "long" ? "Long" : "Short"}</Badge>
                        <Badge variant="secondary">{stageLabels[t.stage]}</Badge>
                        {t.outcome !== "not_recorded" && <Badge variant="outline" className={t.outcome === "win" ? "border-success/30 text-success" : t.outcome === "loss" ? "border-destructive/30 text-destructive" : "text-muted-foreground"}>{outcomeLabels[t.outcome]}</Badge>}
                      </div>

                      <div className="mt-5 grid grid-cols-3 gap-3 border-t border-border/70 pt-4">
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Session</p>
                          <p className="mt-1 truncate text-sm text-foreground">{t.session}</p>
                        </div>
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Planned R:R</p>
                          <p className="mt-1 font-number text-sm text-foreground">{t.plannedR == null ? "—" : `1 : ${t.plannedR.toFixed(2)}`}</p>
                        </div>
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Recorded</p>
                          <p className="mt-1 text-sm text-foreground">{new Date(t.createdAt).toLocaleDateString()}</p>
                        </div>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-6 flex items-start gap-2 text-xs leading-relaxed text-muted-foreground"><Layers3 className="mt-0.5 h-3.5 w-3.5 shrink-0" /> Plans and chart reviews are educational records, kept separate from verified trading performance.</p>
          </div>
        </section>
      )}

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="rounded-2xl border-border/70 sm:max-w-lg">
          <DialogHeader>
            <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary"><CheckCircle2 className="h-5 w-5" /></div>
            <DialogTitle className="text-xl">Save this review?</DialogTitle>
            <DialogDescription className="leading-relaxed">One final check before it goes into your private journal.</DialogDescription>
          </DialogHeader>
          <div className="rounded-xl border border-border/70 bg-card p-4">
            <p className="text-lg font-semibold text-foreground">{form.symbol || "Market not recorded"} <span className="font-normal text-muted-foreground">· {form.timeframe || "—"}</span></p>
            <p className="mt-1 text-sm text-muted-foreground">{form.setup || "No setup name"} · {form.direction === "unknown" ? "direction not shown" : form.direction}</p>
            <div className="mt-4 grid grid-cols-3 gap-3">
              {[ ["Entry", form.entry], ["Stop", form.stopLoss], ["Target", form.takeProfit] ].map(([label, value]) => (
                <div key={label}><p className="text-xs text-muted-foreground">{label}</p><p className="mt-1 font-number text-sm text-foreground">{value || "—"}</p></div>
              ))}
            </div>
          </div>
          <p className="text-sm leading-relaxed text-muted-foreground">The trade details and chart image will be saved privately. Planned levels do not record a fill or result.</p>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><Button variant="outline" onClick={() => setConfirmOpen(false)}>Go back</Button><Button onClick={save}><Check className="mr-2 h-4 w-4" /> Confirm and save</Button></div>
        </DialogContent>
      </Dialog>

      <Dialog open={!!selected} onOpenChange={o => !o && setSelected(null)}>
        <DialogContent className="max-h-[90vh] max-w-4xl overflow-y-auto rounded-2xl border-border/70 p-4 sm:p-6">
          {selected && <>
            <DialogHeader className="pr-8">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary"><NotebookPen className="h-4 w-4" /> Saved chart review</div>
              <DialogTitle className="pt-1 font-display text-2xl">{selected.symbol} <span className="font-normal text-muted-foreground">· {selected.timeframe || "—"}</span></DialogTitle>
              <DialogDescription>{selected.setup || "No setup name recorded"}</DialogDescription>
            </DialogHeader>
            <div className="flex flex-wrap gap-2"><Badge className="gap-1"><CheckCircle2 className="h-3 w-3" /> Confirmed by you</Badge>{selected.isSample && <Badge variant="outline">Sample chart · illustrative data</Badge>}{selected.archived && <Badge variant="secondary">Archived</Badge>}</div>
            {selected.imageKey ? (
              selectedImage ? <div className="overflow-hidden rounded-xl border border-border bg-card p-2"><img src={selectedImage} alt={`Saved ${selected.symbol} chart`} className="max-h-[560px] w-full rounded-lg object-contain" /></div> : <p className="rounded-xl border border-border p-6 text-center text-sm text-muted-foreground">Loading private chart…</p>
            ) : <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">No chart image stored.</p>}
            <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3 lg:grid-cols-5">
              {([
                ["Direction", selected.direction === "unknown" ? "Not shown" : selected.direction],
                ["Entry", price(selected.entry)],
                ["Stop loss", price(selected.stopLoss)],
                ["Target", price(selected.takeProfit)],
                ["Planned R:R", selected.plannedR == null ? "—" : `1 : ${selected.plannedR.toFixed(2)}`],
                ["Stage", stageLabels[selected.stage]],
                ["Setup", selected.setup || "Not recorded"],
                ["Session", selected.session],
                ["Trade date", selected.tradeDate || "Not recorded"],
                ["Outcome", outcomeLabels[selected.outcome]],
              ] as const).map(([l, v]) => (
                <div key={l} className="rounded-xl border border-border/60 bg-card/60 p-3"><dt className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{l}</dt><dd className="mt-1 break-words font-semibold capitalize text-foreground">{v}</dd></div>
              ))}
            </dl>
            {selected.notes && <div className="rounded-xl border border-border/70 bg-card/60 p-4"><h3 className="flex items-center gap-2 text-sm font-semibold text-foreground"><NotebookPen className="h-4 w-4 text-primary" /> Your review note</h3><p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-foreground">{selected.notes}</p></div>}
            {selected.analysis && <SetupReviewPanel draft={selected.analysis} isSample={selected.isSample} />}
            <div className="flex flex-col gap-3 border-t border-border/70 pt-4 sm:flex-row sm:items-center sm:justify-between">
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground"><CalendarDays className="h-3.5 w-3.5" /> Recorded {new Date(selected.createdAt).toLocaleString()}</span>
              <Button variant="outline" onClick={() => toggleArchive(selected)} disabled={archiveBusy}>{selected.archived ? <RotateCcw className="mr-2 h-4 w-4" /> : <Archive className="mr-2 h-4 w-4" />}{selected.archived ? "Restore review" : "Archive review"}</Button>
            </div>
          </>}
        </DialogContent>
      </Dialog>
    </main>
  );
}
