import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import {
  AtSign,
  Bell,
  BookOpen,
  Check,
  Clock3,
  ExternalLink,
  Gauge,
  Instagram,
  Loader2,
  LogOut,
  Mail,
  Phone,
  Save,
  Search,
  Send,
  Settings2,
  ShieldCheck,
  SlidersHorizontal,
  Star,
  TrendingUp,
  User as UserIcon,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import ChartPatternsDisplay from "@/components/ChartPatternsDisplay";

const ALL_PAIRS = [
  "EUR/USD", "GBP/USD", "USD/JPY", "USD/CHF", "AUD/USD", "USD/CAD", "NZD/USD", "USD/MXN",
  "EUR/JPY", "GBP/JPY", "EUR/GBP", "GBP/CAD", "AUD/JPY", "EUR/AUD", "GBP/AUD", "EUR/CAD",
  "NZD/JPY", "CAD/JPY", "CHF/JPY", "EUR/CHF", "GBP/CHF", "AUD/CHF", "AUD/CAD", "EUR/NZD",
  "GBP/NZD", "XAU/USD", "XTI/USD",
];
const TIMEFRAMES = ["1H", "4H", "Daily", "Weekly"];
const displayPair = (pair: string) => pair.replace("/", "");

type TradingStyle = "conservative" | "moderate" | "aggressive";
const STYLE_OPTIONS: { value: TradingStyle; label: string; description: string; icon: LucideIcon }[] = [
  { value: "conservative", label: "Conservative", description: "Simple, beginner-friendly patterns", icon: ShieldCheck },
  { value: "moderate", label: "Moderate", description: "A balanced mix of pattern difficulty", icon: Gauge },
  { value: "aggressive", label: "Aggressive", description: "The complete educational library", icon: TrendingUp },
];

const Profile = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [fullName, setFullName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [tradingStyle, setTradingStyle] = useState<TradingStyle>("moderate");
  const [favoritePairs, setFavoritePairs] = useState<string[]>([]);
  const [preferredTimeframe, setPreferredTimeframe] = useState("4H");
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [socialMedia, setSocialMedia] = useState({ twitter: "", instagram: "", telegram: "" });
  const [pairQuery, setPairQuery] = useState("");
  const [activeTab, setActiveTab] = useState("account");

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      if (!session) navigate("/auth");
    });
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      if (!session) navigate("/auth");
      else void fetchProfile(session.user.id);
    });
    return () => subscription.unsubscribe();
  }, [navigate]);

  const fetchProfile = async (userId: string) => {
    try {
      const { data, error } = await supabase.from("profiles").select("*").eq("user_id", userId).single();
      if (error && error.code !== "PGRST116") console.error("Error fetching profile:", error);
      if (data) {
        setFullName(data.full_name || "");
        setPhoneNumber(data.phone_number || "");
        setTradingStyle((data.trading_style as TradingStyle) || "moderate");
        setFavoritePairs(data.favorite_pairs || []);
        setPreferredTimeframe(data.preferred_timeframe || "4H");
        setNotificationsEnabled(data.notifications_enabled ?? true);
        const handles = data.social_media_handles as Record<string, string> | null;
        setSocialMedia(handles ? { twitter: handles.twitter || "", instagram: handles.instagram || "", telegram: handles.telegram || "" } : { twitter: "", instagram: "", telegram: "" });
      }
    } catch (error) {
      console.error("Error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveProfile = async () => {
    if (!user) return;
    setIsSaving(true);
    try {
      const { error } = await supabase.from("profiles").upsert({
        user_id: user.id,
        email: user.email,
        full_name: fullName,
        phone_number: phoneNumber,
        trading_style: tradingStyle,
        favorite_pairs: favoritePairs,
        preferred_timeframe: preferredTimeframe,
        notifications_enabled: notificationsEnabled,
        social_media_handles: socialMedia,
      }, { onConflict: "user_id" });
      if (error) throw error;
      toast.success("Profile saved successfully!");
    } catch (error) {
      console.error("Error saving profile:", error);
      toast.error("Failed to save profile");
    } finally {
      setIsSaving(false);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    toast.success("Signed out");
    navigate("/");
  };
  const toggleFavoritePair = (pair: string) => setFavoritePairs(previous => previous.includes(pair) ? previous.filter(item => item !== pair) : [...previous, pair]);

  if (isLoading) return (
    <main className="flex min-h-screen items-center justify-center bg-background">
      <Loader2 className="h-8 w-8 animate-spin text-primary" aria-label="Loading your profile" />
    </main>
  );
  if (!user) return null;

  const initials = (fullName.trim() || user.email || "M").split(/\s+/).map(part => part[0]).slice(0, 2).join("").toUpperCase();
  const normalizedQuery = pairQuery.toUpperCase().replace(/[\s/]/g, "");
  const visiblePairs = ALL_PAIRS.filter(pair => displayPair(pair).includes(normalizedQuery));
  const styleLabel = STYLE_OPTIONS.find(option => option.value === tradingStyle)?.label ?? "Moderate";

  return (
    <main className="min-h-screen bg-background">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
        <section className="modern-surface relative overflow-hidden rounded-2xl p-5 sm:p-7">
          <div className="pointer-events-none absolute -right-20 -top-28 h-72 w-72 rounded-full bg-primary/10 blur-3xl" />
          <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex min-w-0 items-center gap-4">
              <Avatar className="h-16 w-16 shrink-0 border border-primary/25 bg-primary/10 sm:h-20 sm:w-20">
                <AvatarFallback className="bg-primary/10 font-display text-xl font-semibold text-primary sm:text-2xl">{initials}</AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Your workspace</p>
                <h1 className="mt-1 break-words font-display text-3xl tracking-tight text-foreground sm:text-4xl">{fullName.trim() || "Profile & preferences"}</h1>
                <p className="mt-1 break-all text-sm text-muted-foreground">{user.email}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Badge variant="outline" className="bg-background/60">{styleLabel}</Badge>
                  <Badge variant="outline" className="bg-background/60">{preferredTimeframe} timeframe</Badge>
                  <Badge variant="outline" className="bg-background/60">{favoritePairs.length} favorite {favoritePairs.length === 1 ? "market" : "markets"}</Badge>
                </div>
              </div>
            </div>
            <div className="grid shrink-0 grid-cols-2 gap-2 sm:flex">
              <Button variant="outline" onClick={handleSignOut} className="h-11"><LogOut className="mr-2 h-4 w-4" /> Sign out</Button>
              <Button onClick={handleSaveProfile} disabled={isSaving} className="h-11 sm:px-6">
                {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                {isSaving ? "Saving…" : "Save changes"}
              </Button>
            </div>
          </div>
        </section>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="mt-6">
          <TabsList className="grid h-auto w-full grid-cols-3 rounded-xl border border-border/60 bg-card p-1.5">
            <TabsTrigger value="account" className="h-10 gap-2 rounded-lg px-2 text-xs sm:text-sm"><UserIcon className="h-4 w-4" /> Account</TabsTrigger>
            <TabsTrigger value="preferences" className="h-10 gap-2 rounded-lg px-2 text-xs sm:text-sm"><SlidersHorizontal className="h-4 w-4" /> Preferences</TabsTrigger>
            <TabsTrigger value="patterns" className="h-10 gap-2 rounded-lg px-2 text-xs sm:text-sm"><BookOpen className="h-4 w-4" /> Patterns</TabsTrigger>
          </TabsList>

          <TabsContent value="account" className="mt-5">
            <div className="grid items-start gap-5 lg:grid-cols-2">
              <Card className="modern-surface rounded-2xl">
                <CardHeader>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><UserIcon className="h-5 w-5" /></div>
                  <CardTitle className="pt-2 text-xl">Personal details</CardTitle>
                  <CardDescription>Keep your account information accurate and up to date.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <div className="space-y-2">
                    <Label htmlFor="profile-email">Email address</Label>
                    <div className="relative"><Mail className="absolute left-3 top-3.5 h-4 w-4 text-muted-foreground" /><Input id="profile-email" value={user.email || ""} disabled className="h-11 bg-muted/40 pl-9" /></div>
                    <p className="text-xs text-muted-foreground">Your sign-in email cannot be edited here.</p>
                  </div>
                  <div className="space-y-2"><Label htmlFor="profile-name">Full name</Label><Input id="profile-name" autoComplete="name" value={fullName} onChange={event => setFullName(event.target.value)} placeholder="Enter your name" className="h-11" /></div>
                  <div className="space-y-2">
                    <Label htmlFor="profile-phone">Phone number <span className="font-normal text-muted-foreground">(optional)</span></Label>
                    <div className="relative"><Phone className="absolute left-3 top-3.5 h-4 w-4 text-muted-foreground" /><Input id="profile-phone" type="tel" autoComplete="tel" value={phoneNumber} onChange={event => setPhoneNumber(event.target.value)} placeholder="Enter your phone number" className="h-11 pl-9" /></div>
                  </div>
                </CardContent>
              </Card>

              <Card className="modern-surface rounded-2xl">
                <CardHeader>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><AtSign className="h-5 w-5" /></div>
                  <CardTitle className="pt-2 text-xl">Social profiles</CardTitle>
                  <CardDescription>Add your handles if you want them associated with your profile.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <div className="space-y-2"><Label htmlFor="social-twitter">Twitter / X</Label><div className="relative"><AtSign className="absolute left-3 top-3.5 h-4 w-4 text-muted-foreground" /><Input id="social-twitter" value={socialMedia.twitter} onChange={event => setSocialMedia({ ...socialMedia, twitter: event.target.value })} placeholder="username" className="h-11 pl-9" /></div></div>
                  <div className="space-y-2"><Label htmlFor="social-instagram">Instagram</Label><div className="relative"><Instagram className="absolute left-3 top-3.5 h-4 w-4 text-muted-foreground" /><Input id="social-instagram" value={socialMedia.instagram} onChange={event => setSocialMedia({ ...socialMedia, instagram: event.target.value })} placeholder="username" className="h-11 pl-9" /></div></div>
                  <div className="space-y-2"><Label htmlFor="social-telegram">Telegram</Label><div className="relative"><Send className="absolute left-3 top-3.5 h-4 w-4 text-muted-foreground" /><Input id="social-telegram" value={socialMedia.telegram} onChange={event => setSocialMedia({ ...socialMedia, telegram: event.target.value })} placeholder="username" className="h-11 pl-9" /></div></div>
                  <p className="rounded-xl border border-border/60 bg-muted/30 p-3 text-xs leading-relaxed text-muted-foreground">These fields are optional. Leave them blank if you do not want to store social handles.</p>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="preferences" className="mt-5 space-y-5">
            <Card className="modern-surface rounded-2xl">
              <CardHeader>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><Settings2 className="h-5 w-5" /></div>
                <CardTitle className="pt-2 text-xl">Trading preferences</CardTitle>
                <CardDescription>Choose how the educational pattern library should be personalized.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-7">
                <fieldset>
                  <legend className="text-sm font-semibold text-foreground">Trading style</legend>
                  <div className="mt-3 grid gap-3 md:grid-cols-3">
                    {STYLE_OPTIONS.map(option => {
                      const Icon = option.icon;
                      const selected = tradingStyle === option.value;
                      return (
                        <button key={option.value} type="button" aria-pressed={selected} onClick={() => setTradingStyle(option.value)} className={`rounded-xl border p-4 text-left transition-colors ${selected ? "border-primary bg-primary/10" : "border-border/70 bg-background/40 hover:border-primary/40"}`}>
                          <div className="flex items-center justify-between gap-3"><Icon className={`h-5 w-5 ${selected ? "text-primary" : "text-muted-foreground"}`} />{selected && <Check className="h-4 w-4 text-primary" />}</div>
                          <p className="mt-3 font-semibold text-foreground">{option.label}</p>
                          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{option.description}</p>
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
                <fieldset>
                  <legend className="flex items-center gap-2 text-sm font-semibold text-foreground"><Clock3 className="h-4 w-4 text-primary" /> Preferred timeframe</legend>
                  <div className="mt-3 grid grid-cols-4 gap-2">
                    {TIMEFRAMES.map(timeframe => <Button key={timeframe} type="button" variant={preferredTimeframe === timeframe ? "default" : "outline"} aria-pressed={preferredTimeframe === timeframe} onClick={() => setPreferredTimeframe(timeframe)} className="px-2">{timeframe}</Button>)}
                  </div>
                </fieldset>
                <div className="flex items-center justify-between gap-4 rounded-xl border border-border/70 bg-background/40 p-4">
                  <div className="flex items-start gap-3"><div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"><Bell className="h-4 w-4" /></div><div><Label htmlFor="email-notifications">Email notifications</Label><p className="mt-1 text-xs text-muted-foreground">Receive trading alerts and account updates.</p></div></div>
                  <Switch id="email-notifications" checked={notificationsEnabled} onCheckedChange={setNotificationsEnabled} />
                </div>
              </CardContent>
            </Card>

            <Card className="modern-surface rounded-2xl">
              <CardHeader className="gap-4 sm:flex-row sm:items-start sm:justify-between sm:space-y-0">
                <div>
                  <CardTitle className="flex items-center gap-2 text-xl"><Star className="h-5 w-5 text-primary" /> Favorite markets</CardTitle>
                  <CardDescription className="mt-1">Select the markets you want to keep close. No nested scrolling.</CardDescription>
                </div>
                <Badge variant="secondary" className="w-fit">{favoritePairs.length} selected</Badge>
              </CardHeader>
              <CardContent>
                <div className="relative mb-4 max-w-md"><Search className="absolute left-3 top-3.5 h-4 w-4 text-muted-foreground" /><Input aria-label="Search favorite markets" value={pairQuery} onChange={event => setPairQuery(event.target.value)} placeholder="Search EURUSD, XAUUSD…" className="h-11 pl-9" /></div>
                {visiblePairs.length ? (
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8">
                    {visiblePairs.map(pair => {
                      const selected = favoritePairs.includes(pair);
                      return <button key={pair} type="button" aria-pressed={selected} onClick={() => toggleFavoritePair(pair)} className={`flex h-11 items-center justify-center gap-1.5 rounded-lg border px-2 text-xs font-semibold transition-colors ${selected ? "border-primary bg-primary text-primary-foreground" : "border-border/70 bg-background/40 text-foreground hover:border-primary/40"}`}>{selected && <Check className="h-3.5 w-3.5" />}{displayPair(pair)}</button>;
                    })}
                  </div>
                ) : <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">No markets match “{pairQuery}”.</div>}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="patterns" className="mt-5">
            <section className="modern-surface rounded-2xl p-4 sm:p-6">
              <div className="mb-6 flex flex-col gap-3 border-b border-border/70 pb-5 sm:flex-row sm:items-center sm:justify-between">
                <div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Personalized education</p><h2 className="mt-1 text-2xl text-foreground">Chart pattern library</h2><p className="mt-1 text-sm text-muted-foreground">Matched to your {styleLabel.toLowerCase()} selection. Educational guides, not trade signals.</p></div>
                <Button variant="outline" onClick={() => setActiveTab("preferences")}><Settings2 className="mr-2 h-4 w-4" /> Change style</Button>
              </div>
              <ChartPatternsDisplay tradingStyle={tradingStyle} />
            </section>
          </TabsContent>
        </Tabs>

        <div className="mt-10 flex flex-col items-center gap-3 border-t border-border/60 pt-8">
          <a href="https://www.midasfx.com/?ib=1127736" target="_blank" rel="noopener noreferrer sponsored" className="flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"><ExternalLink className="h-3.5 w-3.5" /> Broker partner: open a MidasFX account</a>
          <a href="https://www.midasfx.com/?ib=1127736" target="_blank" rel="noopener noreferrer sponsored" aria-label="Open a MidasFX account" className="opacity-80 transition-opacity hover:opacity-100">
            <img src="https://my.midasfx.com/themes/midasfx/img/b/468x60.png" alt="MidasFX Trading" className="h-auto w-full max-w-[468px] rounded-xl" loading="lazy" onError={(e) => { e.currentTarget.style.display = "none"; }} />
          </a>
        </div>
      </div>
    </main>
  );
};

export default Profile;
