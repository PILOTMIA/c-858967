import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { KeyRound, Mail } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

// Capture before the auth client finishes consuming the recovery fragment.
const recoveryLink = new URLSearchParams(window.location.hash.slice(1)).get("type") === "recovery";

export default function PasswordRecovery({ reset = false }: { reset?: boolean }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const [checking, setChecking] = useState(reset);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!reset) return;
    let active = true;
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (active && event === "PASSWORD_RECOVERY" && session) {
        setReady(true);
        setChecking(false);
      }
    });
    void supabase.auth.getUser().then(({ data }) => {
      if (!active) return;
      if (recoveryLink && data.user) setReady(true);
      setChecking(false);
    }).catch(() => { if (active) setChecking(false); });
    return () => { active = false; data.subscription.unsubscribe(); };
  }, [reset]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    if (reset && !ready) return;
    if (reset && password !== confirmation) {
      setError("Passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      const result = reset
        ? await supabase.auth.updateUser({ password })
        : await supabase.auth.resetPasswordForEmail(email.trim(), {
            redirectTo: `${window.location.origin}/reset-password`,
          });
      if (result.error) {
        setError(reset
          ? "Your password could not be changed. Try a stronger password or request a new reset link."
          : "We couldn't send the reset email. Please try again shortly.");
      } else {
        setDone(true);
        if (reset) await supabase.auth.signOut();
      }
    } catch {
      setError("We couldn't connect. Please check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-[70vh] max-w-md items-center px-4 py-12">
      <section className="w-full space-y-6 rounded-lg border border-border bg-card p-6 sm:p-8">
        <div className="space-y-3">
          {reset ? <KeyRound className="h-8 w-8 text-primary" /> : <Mail className="h-8 w-8 text-primary" />}
          <h1 className="text-2xl font-semibold text-foreground">{reset ? "Set a new password" : "Forgot password?"}</h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {reset ? "Choose a new password for your MIA FX Labs account." : "Enter your account email to receive a password reset link."}
          </p>
        </div>
        {done ? (
          <div role="status" className="space-y-4">
            <p className="text-sm leading-relaxed text-foreground">
              {reset ? "Your password has been updated. Sign in with your new password." : "If an account exists for this email, you'll receive a reset link. Check your inbox and spam folder."}
            </p>
            <Button asChild className="w-full"><Link to="/auth">Back to sign in</Link></Button>
          </div>
        ) : checking ? <p role="status" className="text-sm text-muted-foreground">Checking your reset link…</p>
          : reset && !ready ? (
            <div className="space-y-4">
              <p role="alert" className="text-sm text-foreground">This reset link is missing, expired, or already used. Request a new link to continue.</p>
              <Button asChild className="w-full"><Link to="/forgot-password">Request a new reset link</Link></Button>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-4">
              {reset ? <>
                <div className="space-y-2">
                  <Label htmlFor="new-password">New password</Label>
                  <Input id="new-password" type="password" autoComplete="new-password" minLength={6} required value={password} onChange={e => setPassword(e.target.value)} />
                  <p className="text-xs text-muted-foreground">At least 6 characters.</p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="confirm-new-password">Confirm new password</Label>
                  <Input id="confirm-new-password" type="password" autoComplete="new-password" minLength={6} required value={confirmation} onChange={e => setConfirmation(e.target.value)} />
                </div>
              </> : <div className="space-y-2">
                <Label htmlFor="recovery-email">Email</Label>
                <Input id="recovery-email" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} />
              </div>}
              {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
              <Button type="submit" disabled={busy} className="w-full">{busy ? "Please wait…" : reset ? "Update password" : "Send reset link"}</Button>
              <Button asChild variant="link" className="w-full"><Link to="/auth">Back to sign in</Link></Button>
            </form>
          )}
      </section>
    </main>
  );
}