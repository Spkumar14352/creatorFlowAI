import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Lock, Eye, EyeOff, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { BrandLogo } from "@/components/brand-logo";
import { toast } from "sonner";

export const Route = createFileRoute("/reset-password")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Set New Password — CreatorFlowAI" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [checking, setChecking] = useState(true);
  const [hasRecoverySession, setHasRecoverySession] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function inspectRecovery() {
      try {
        const href = window.location.href;
        const url = new URL(href);
        const errDesc = url.searchParams.get("error_description") || url.searchParams.get("error");
        if (errDesc) {
          if (!cancelled) {
            setError("This recovery link is invalid or has expired. Please request a new reset link.");
            setHasRecoverySession(false);
            setChecking(false);
          }
          return;
        }
        if (url.searchParams.has("code")) {
          await supabase.auth.exchangeCodeForSession(href).catch(() => undefined);
        }
        const { data } = await supabase.auth.getSession();
        if (!cancelled) {
          setHasRecoverySession(Boolean(data.session));
          if (!data.session) {
            setError("No active password recovery session found. Please open the reset link directly from your email or request a fresh one.");
          }
          setChecking(false);
        }
      } catch {
        if (!cancelled) {
          setError("Unable to verify recovery session.");
          setChecking(false);
        }
      }
    }
    inspectRecovery();
    return () => { cancelled = true; };
  }, []);

  async function handleReset(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError("New password must be at least 8 characters long.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      const { error: upErr } = await supabase.auth.updateUser({ password });
      if (upErr) throw upErr;
      setDone(true);
      toast.success("Password updated securely.");
      setTimeout(() => navigate({ to: "/auth", search: { mode: "signin" } }), 1200);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update password. Your recovery link may have expired.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <Link to="/" className="flex items-center gap-2 justify-center">
          <BrandLogo alt="CreatorFlowAI" className="h-8 w-auto object-contain" />
          <span className="text-xs text-muted-foreground">by ProdXStore</span>
        </Link>

        <div className="glass rounded-2xl p-7 sm:p-8 shadow-[var(--shadow-glow)] space-y-5">
          <div>
            <h1 className="text-2xl font-bold">Set a new password</h1>
            <p className="text-xs text-muted-foreground mt-1">Choose a strong password (at least 8 characters).</p>
          </div>

          {checking ? (
            <div className="py-8 text-center text-xs text-muted-foreground space-y-2">
              <Loader2 className="w-5 h-5 animate-spin mx-auto text-primary" />
              <p>Verifying recovery session…</p>
            </div>
          ) : done ? (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm space-y-2">
              <div className="flex items-center gap-2 font-semibold text-emerald-500">
                <CheckCircle2 className="w-4 h-4" /> Password updated
              </div>
              <p className="text-xs text-muted-foreground">Redirecting you cleanly to Sign In…</p>
            </div>
          ) : !hasRecoverySession ? (
            <div className="space-y-4">
              {error && (
                <div role="alert" className="flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-400">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}
              <Link
                to="/forgot-password"
                className="w-full inline-flex justify-center rounded-xl gradient-primary text-white py-2.5 text-sm font-semibold"
              >
                Request New Reset Link
              </Link>
            </div>
          ) : (
            <form onSubmit={handleReset} className="space-y-4">
              {error && (
                <div role="alert" className="flex items-start gap-2 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-400">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}
              <div>
                <label htmlFor="new-pw" className="text-xs font-medium block mb-1.5">New password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                  <input
                    id="new-pw"
                    required
                    minLength={8}
                    type={showPw ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    className="w-full bg-input/50 border border-border rounded-lg pl-10 pr-10 py-2.5 text-sm focus:outline-none focus:border-primary"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((s) => !s)}
                    aria-label={showPw ? "Hide password" : "Show password"}
                    className="absolute right-3 top-2.5 text-muted-foreground hover:text-foreground"
                  >
                    {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <div>
                <label htmlFor="confirm-pw" className="text-xs font-medium block mb-1.5">Confirm new password</label>
                <input
                  id="confirm-pw"
                  required
                  minLength={8}
                  type={showPw ? "text" : "password"}
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  placeholder="Re-enter new password"
                  className="w-full bg-input/50 border border-border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-primary"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-xl gradient-primary text-white py-2.5 text-sm font-semibold shadow-[var(--shadow-glow)] disabled:opacity-60 flex items-center justify-center gap-2"
              >
                {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                Reset Password
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
