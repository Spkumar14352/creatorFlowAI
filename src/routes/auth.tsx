import { createFileRoute, Link, useSearch } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { z } from "zod";
import { Mail, Lock, User, Loader2, AlertCircle, Eye, EyeOff, Sun, Moon, Monitor, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { BrandLogo } from "@/components/brand-logo";
import { getAuthCallbackUrl, redirectToSafePath, getSafeAuthRedirect } from "@/lib/auth-redirect";
import { useTheme } from "@/lib/theme";
import { readOnboardingState, shouldRedirectToOnboarding } from "@/lib/production";

const searchSchema = z.object({
  mode: z.enum(["signin", "signup"]).optional(),
  next: z.string().optional(),
});

export const Route = createFileRoute("/auth")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Sign In or Create Account — CreatorFlowAI" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  validateSearch: searchSchema,
  component: AuthPage,
});

function AuthPage() {
  const { mode: initialMode, next } = useSearch({ from: "/auth" });
  const [mode, setMode] = useState<"signin" | "signup">(initialMode ?? "signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [acceptedLegal, setAcceptedLegal] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [initializing, setInitializing] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [signupNotice, setSignupNotice] = useState<string | null>(null);
  const { theme, cycleTheme } = useTheme();
  const ThemeIcon = theme === "light" ? Sun : theme === "dark" ? Moon : Monitor;

  useEffect(() => {
    if (initialMode) setMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    let cancelled = false;
    async function init() {
      try {
        const href = window.location.href;
        const url = new URL(href);
        const hasCode = url.searchParams.has("code");
        const hasHashToken = window.location.hash.includes("access_token");
        const errParam = url.searchParams.get("error_description") || url.searchParams.get("error");

        if (errParam) {
          if (!cancelled) {
            setAuthError(decodeURIComponent(errParam));
            setInitializing(false);
          }
          return;
        }

        if (hasCode) {
          const { error } = await supabase.auth.exchangeCodeForSession(href);
          if (error) {
            const { data } = await supabase.auth.getSession();
            if (!data.session) throw error;
          }
        } else if (hasHashToken) {
          await new Promise((r) => setTimeout(r, 150));
        }

        const { data } = await supabase.auth.getSession();
        if (cancelled) return;
        if (data.session) {
          const onboarding = readOnboardingState(data.session.user.id);
          const defaultDest = shouldRedirectToOnboarding(onboarding) ? "/onboarding" : "/dashboard";
          redirectToSafePath(next ?? defaultDest);
          return;
        }
        setInitializing(false);
      } catch (err) {
        if (!cancelled) {
          setAuthError(err instanceof Error ? err.message : "Authentication initialization failed");
          setInitializing(false);
        }
      }
    }
    init();
    return () => { cancelled = true; };
  }, [next]);

  async function handleEmail(e: React.FormEvent) {
    e.preventDefault();
    setAuthError(null);
    setSignupNotice(null);

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setAuthError("Please enter your email address.");
      return;
    }

    if (mode === "signup") {
      if (password.length < 8) {
        setAuthError("Password must be at least 8 characters for new accounts.");
        return;
      }
      if (password !== confirmPassword) {
        setAuthError("Password and confirmation do not match.");
        return;
      }
      if (!acceptedLegal) {
        setAuthError("Please accept the Terms of Service and Privacy Policy to create an account.");
        return;
      }
    }

    setLoading(true);
    try {
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            emailRedirectTo: getAuthCallbackUrl(next ?? "/onboarding"),
            data: { full_name: fullName.trim() },
          },
        });
        if (error) throw error;
        if (data.session) {
          toast.success("Account created!");
          redirectToSafePath(next ?? "/onboarding");
        } else {
          setSignupNotice(
            "Confirmation email sent if this email is eligible. Please verify your inbox to sign in.",
          );
          toast.success("Account created! Check your email to confirm.");
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (error) throw error;
        toast.success("Welcome back!");
        const userId = data.user?.id ?? "guest";
        const onboarding = readOnboardingState(userId);
        const dest = next ? getSafeAuthRedirect(next) : shouldRedirectToOnboarding(onboarding) ? "/onboarding" : "/dashboard";
        redirectToSafePath(dest);
      }
    } catch (err) {
      const raw = err instanceof Error ? err.message : "Authentication failed";
      const safeMessage = /invalid login credentials/i.test(raw)
        ? "Invalid email or password."
        : /email not confirmed/i.test(raw)
          ? "Please verify your email address before signing in."
          : raw;
      setAuthError(safeMessage);
      toast.error(safeMessage);
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogle() {
    setLoading(true);
    setAuthError(null);
    const redirectTo = getAuthCallbackUrl(next ?? "/dashboard");
    try {
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo,
          queryParams: { prompt: "select_account", access_type: "offline" },
        },
      });
      if (error) throw error;
      if (data?.url) window.location.href = data.url;
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Google sign-in failed";
      setAuthError(msg);
      toast.error(msg);
      setLoading(false);
    }
  }

  if (initializing) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 py-12">
        <div className="text-center">
          <Loader2 className="mx-auto h-6 w-6 animate-spin text-primary" />
          <p className="mt-3 text-sm text-muted-foreground">Checking session…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-md space-y-6">
        <div className="flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2" aria-label="CreatorFlowAI home">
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

        <div className="glass rounded-2xl p-7 sm:p-8 shadow-[var(--shadow-glow)]">
          <h1 className="text-2xl font-bold text-center">
            {mode === "signin" ? "Welcome back" : "Create your CreatorFlowAI account"}
          </h1>
          <p className="text-center text-xs text-muted-foreground mt-1">
            {mode === "signin"
              ? "Sign in to access your projects, timeline studio, and exports"
              : "Includes configured 50 one-time starter credits — no card required"}
          </p>

          {authError && (
            <div role="alert" className="mt-4 flex items-start gap-2 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-400">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{authError}</span>
            </div>
          )}

          {signupNotice && (
            <div className="mt-4 flex items-start gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-400">
              <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{signupNotice}</span>
            </div>
          )}

          {/* Configured Google OAuth via Direct Supabase */}
          <button
            type="button"
            onClick={handleGoogle}
            disabled={loading}
            className="mt-5 w-full flex items-center justify-center gap-3 rounded-xl border border-border bg-white text-slate-900 py-2.5 text-sm font-medium hover:bg-slate-100 disabled:opacity-60 transition"
          >
            <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
              <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3c-1.6 4.7-6.1 8-11.3 8-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.1 8 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.3-.4-3.5z" />
              <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.1 8 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
              <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2c-2 1.4-4.5 2.4-7.2 2.4-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.1 44 24 44z" />
              <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.3-2.3 4.3-4.1 5.6l6.2 5.2C40.9 35.8 44 30.4 44 24c0-1.3-.1-2.3-.4-3.5z" />
            </svg>
            Continue with Google
          </button>

          <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
            <div className="flex-1 h-px bg-border" /> or continue with email <div className="flex-1 h-px bg-border" />
          </div>

          <form onSubmit={handleEmail} className="space-y-3.5">
            {mode === "signup" && (
              <div>
                <label htmlFor="auth-name" className="text-xs font-medium block mb-1">Full name</label>
                <div className="relative">
                  <User className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                  <input
                    id="auth-name"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Your name"
                    className="w-full bg-input/50 border border-border rounded-lg pl-10 pr-3 py-2.5 text-sm focus:outline-none focus:border-primary"
                  />
                </div>
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="text-xs font-medium block mb-1">Email address</label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                <input
                  id="auth-email"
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

            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="auth-password" className="text-xs font-medium">Password</label>
                {mode === "signin" && (
                  <Link to="/forgot-password" className="text-xs text-primary hover:underline">
                    Forgot password?
                  </Link>
                )}
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                <input
                  id="auth-password"
                  required
                  type={showPassword ? "text" : "password"}
                  minLength={mode === "signup" ? 8 : 6}
                  autoComplete={mode === "signin" ? "current-password" : "new-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === "signup" ? "Minimum 8 characters" : "Your password"}
                  className="w-full bg-input/50 border border-border rounded-lg pl-10 pr-10 py-2.5 text-sm focus:outline-none focus:border-primary"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-2.5 text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {mode === "signup" && (
              <>
                <div>
                  <label htmlFor="auth-confirm-pw" className="text-xs font-medium block mb-1">Confirm password</label>
                  <input
                    id="auth-confirm-pw"
                    required
                    type={showPassword ? "text" : "password"}
                    minLength={8}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="w-full bg-input/50 border border-border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-primary"
                  />
                </div>

                <label className="flex items-start gap-2 text-xs text-muted-foreground cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={acceptedLegal}
                    onChange={(e) => setAcceptedLegal(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span>
                    I accept the{" "}
                    <Link to="/terms" className="underline text-foreground">Terms of Service</Link>,{" "}
                    <Link to="/privacy" className="underline text-foreground">Privacy Policy</Link>, and{" "}
                    <Link to="/refund-policy" className="underline text-foreground">Refund Policy</Link>.
                  </span>
                </label>
              </>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl gradient-primary text-white py-2.5 text-sm font-semibold shadow-[var(--shadow-glow)] disabled:opacity-60 flex items-center justify-center gap-2"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              {mode === "signin" ? "Sign In" : "Create Account"}
            </button>
          </form>

          <p className="text-center text-xs text-muted-foreground mt-6">
            {mode === "signin" ? "New to CreatorFlowAI?" : "Already have an account?"}{" "}
            <button
              type="button"
              onClick={() => {
                setAuthError(null);
                setSignupNotice(null);
                setMode(mode === "signin" ? "signup" : "signin");
              }}
              className="text-primary hover:underline font-semibold"
            >
              {mode === "signin" ? "Create Account" : "Sign In"}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
