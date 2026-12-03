import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Mail, ArrowLeft, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { BrandLogo } from "@/components/brand-logo";
import { useTheme } from "@/lib/theme";
import { Sun, Moon, Monitor } from "lucide-react";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({
    meta: [
      { title: "Forgot Password — CreatorFlowAI" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: ForgotPasswordPage,
});

function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { theme, cycleTheme } = useTheme();
  const ThemeIcon = theme === "light" ? Sun : theme === "dark" ? Moon : Monitor;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const clean = email.trim();
    if (!clean) return;
    setBusy(true);
    setError(null);
    try {
      const redirectTo =
        typeof window !== "undefined" ? `${window.location.origin}/reset-password` : undefined;
      const { error: resetErr } = await supabase.auth.resetPasswordForEmail(clean, {
        redirectTo,
      });
      if (resetErr) throw resetErr;
      // Generic anti-enumeration confirmation regardless of account existence.
      setSent(true);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      if (/rate|limit|too many/i.test(msg)) {
        setError("Too many recovery attempts right now. Please wait a few minutes before retrying.");
      } else {
        // Avoid disclosing whether an email address is registered.
        setSent(true);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <BrandLogo alt="CreatorFlowAI" className="h-8 w-auto object-contain" />
            <span className="text-xs text-muted-foreground">by ProdXStore</span>
          </Link>
          <button
            type="button"
            onClick={cycleTheme}
            aria-label={`Switch theme (current ${theme})`}
            className="rounded-lg border border-border bg-secondary p-2 text-muted-foreground hover:text-foreground"
          >
            <ThemeIcon className="w-4 h-4" />
          </button>
        </div>

        <div className="glass rounded-2xl p-7 sm:p-8 shadow-[var(--shadow-glow)] space-y-5">
          <div>
            <h1 className="text-2xl font-bold">Reset your password</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Enter your account email and we&apos;ll send a secure Supabase password recovery link.
            </p>
          </div>

          {error && (
            <div role="alert" className="flex items-start gap-2 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-400">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {sent ? (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 space-y-2 text-sm">
              <div className="flex items-center gap-2 font-semibold text-emerald-500">
                <CheckCircle2 className="w-4 h-4" /> Recovery request received
              </div>
              <p className="text-xs text-muted-foreground">
                If an account exists for <strong className="text-foreground">{email}</strong>, a password reset link has been sent to your inbox. Check your spam folder if it doesn&apos;t arrive within two minutes.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="forgot-email" className="text-xs font-medium block mb-1.5">
                  Email address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                  <input
                    id="forgot-email"
                    required
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@creator.com"
                    className="w-full bg-input/50 border border-border rounded-lg pl-10 pr-3 py-2.5 text-sm focus:outline-none focus:border-primary"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-xl gradient-primary text-white py-2.5 text-sm font-semibold shadow-[var(--shadow-glow)] disabled:opacity-60 flex items-center justify-center gap-2"
              >
                {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                Send Reset Link
              </button>
            </form>
          )}

          <div className="pt-2 border-t border-border/60 flex items-center justify-between text-xs">
            <Link to="/auth" search={{ mode: "signin" }} className="inline-flex items-center gap-1 text-primary hover:underline">
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Sign In
            </Link>
            <Link to="/help" className="text-muted-foreground hover:text-foreground">
              Need Help?
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
