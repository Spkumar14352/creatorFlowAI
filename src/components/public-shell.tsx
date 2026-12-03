import { Link } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { Menu, Moon, Sun, Monitor, X } from "lucide-react";
import { OfferBanner } from "@/components/offer-code";
import { BrandLogo } from "@/components/brand-logo";
import { SiteLanguageSwitcher } from "@/components/site-language-switcher";
import { useAccess } from "@/lib/access";
import { useTheme } from "@/lib/theme";
import { SUPPORT_EMAIL } from "@/lib/constants";

/**
 * Shared marketing shell for public pages (Screens 26, 29, 30, 33 & legal routes).
 * Enforces CreatorFlowAI by ProdXStore branding, Dark/Light/System theme control,
 * responsive mobile navigation drawer, and safe workspace CTA when signed in.
 */
export function PublicShell({ children }: { children: ReactNode }) {
  const { data: access } = useAccess();
  const authed = !!access?.email;
  const { theme, cycleTheme } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);

  const ThemeIcon = theme === "light" ? Sun : theme === "dark" ? Moon : Monitor;

  return (
    <div className="min-h-screen flex flex-col">
      <OfferBanner />
      <header className="sticky top-0 z-50 backdrop-blur-xl bg-background/80 border-b border-border/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3">
          <Link to="/" className="flex items-center gap-2.5 shrink-0" aria-label="CreatorFlowAI by ProdXStore home">
            <BrandLogo alt="CreatorFlowAI" className="h-8 md:h-9 w-auto object-contain" />
            <span className="hidden sm:inline text-[11px] font-medium text-muted-foreground border-l border-border pl-2.5">
              by ProdXStore
            </span>
          </Link>

          <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-5 text-sm font-medium text-muted-foreground whitespace-nowrap">
            <Link to="/" className="hover:text-foreground" activeProps={{ className: "text-foreground font-semibold" }}>
              Home
            </Link>
            <Link to="/features" className="hover:text-foreground" activeProps={{ className: "text-foreground font-semibold" }}>
              Features
            </Link>
            <Link to="/use-cases" className="hover:text-foreground" activeProps={{ className: "text-foreground font-semibold" }}>
              Use Cases
            </Link>
            <Link to="/blog" className="hover:text-foreground" activeProps={{ className: "text-foreground font-semibold" }}>
              Blog
            </Link>
            <Link to="/pricing" className="hover:text-foreground" activeProps={{ className: "text-foreground font-semibold" }}>
              Pricing
            </Link>
            <Link to="/help" className="hover:text-foreground" activeProps={{ className: "text-foreground font-semibold" }}>
              Help
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            <SiteLanguageSwitcher />
            <button
              type="button"
              onClick={cycleTheme}
              aria-label={`Theme: ${theme}. Switch appearance`}
              title={`Theme: ${theme}`}
              className="rounded-lg border border-border bg-secondary/70 p-2 text-muted-foreground hover:text-foreground transition"
            >
              <ThemeIcon className="w-4 h-4" />
            </button>

            {authed ? (
              <Link
                to="/dashboard"
                className="rounded-xl gradient-primary px-4 py-2 text-sm font-semibold text-white shadow-[var(--shadow-glow)] hover:brightness-110 transition whitespace-nowrap"
              >
                Open Workspace
              </Link>
            ) : (
              <>
                <Link to="/auth" search={{ mode: "signin" }} className="hidden sm:inline text-sm font-medium text-muted-foreground hover:text-foreground px-2">
                  Sign In
                </Link>
                <Link
                  to="/auth"
                  search={{ mode: "signup" }}
                  className="rounded-xl gradient-primary px-4 py-2 text-sm font-semibold text-white shadow-[var(--shadow-glow)] hover:brightness-110 transition whitespace-nowrap"
                >
                  Get Started
                </Link>
              </>
            )}

            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={menuOpen}
              className="lg:hidden rounded-lg border border-border p-2 hover:bg-secondary/60"
            >
              {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="lg:hidden border-t border-border bg-background/95 px-4 py-3 grid gap-1 text-sm font-medium"
            onClick={() => setMenuOpen(false)}
          >
            <Link to="/" className="rounded-lg px-3 py-2.5 hover:bg-secondary/60">Home</Link>
            <Link to="/features" className="rounded-lg px-3 py-2.5 hover:bg-secondary/60">Features</Link>
            <Link to="/use-cases" className="rounded-lg px-3 py-2.5 hover:bg-secondary/60">Use Cases</Link>
            <Link to="/blog" className="rounded-lg px-3 py-2.5 hover:bg-secondary/60">Blog &amp; Guides</Link>
            <Link to="/how-it-works" className="rounded-lg px-3 py-2.5 hover:bg-secondary/60">How It Works</Link>
            <Link to="/pricing" className="rounded-lg px-3 py-2.5 hover:bg-secondary/60">Pricing</Link>
            <Link to="/help" className="rounded-lg px-3 py-2.5 hover:bg-secondary/60">Help Center</Link>
            <Link to="/contact" className="rounded-lg px-3 py-2.5 hover:bg-secondary/60">Contact</Link>
            {!authed && (
              <Link to="/auth" search={{ mode: "signin" }} className="rounded-lg px-3 py-2.5 text-primary font-semibold hover:bg-secondary/60">
                Sign In
              </Link>
            )}
          </nav>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-border/60 mt-16 bg-background/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid gap-8 md:grid-cols-4 text-sm">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <BrandLogo alt="CreatorFlowAI" className="h-8 w-auto object-contain" />
              <span className="text-xs text-muted-foreground">by ProdXStore</span>
            </div>
            <p className="text-muted-foreground text-xs leading-relaxed">
              From Idea to Ready-to-Publish Content. Script, storyboard, edit timelines, mix voice/subtitles, and prepare exports in one creator studio.
            </p>
          </div>

          <div>
            <div className="font-semibold mb-3 text-xs uppercase tracking-wider text-muted-foreground">Product</div>
            <ul className="space-y-2 text-muted-foreground text-xs">
              <li><Link to="/features" className="hover:text-foreground">Features</Link></li>
              <li><Link to="/use-cases" className="hover:text-foreground">Use Cases</Link></li>
              <li><Link to="/blog" className="hover:text-foreground">Blog &amp; Guides</Link></li>
              <li><Link to="/how-it-works" className="hover:text-foreground">How It Works</Link></li>
              <li><Link to="/pricing" className="hover:text-foreground">Pricing</Link></li>
              <li><Link to="/help" className="hover:text-foreground">Help Center</Link></li>
            </ul>
          </div>

          <div>
            <div className="font-semibold mb-3 text-xs uppercase tracking-wider text-muted-foreground">Legal &amp; Trust</div>
            <ul className="space-y-2 text-muted-foreground text-xs">
              <li><Link to="/terms" className="hover:text-foreground">Terms of Service</Link></li>
              <li><Link to="/privacy" className="hover:text-foreground">Privacy Policy</Link></li>
              <li><Link to="/refund-policy" className="hover:text-foreground">Refund &amp; Credit Policy</Link></li>
              <li><Link to="/contact" className="hover:text-foreground">Contact &amp; Support</Link></li>
            </ul>
          </div>

          <div>
            <div className="font-semibold mb-3 text-xs uppercase tracking-wider text-muted-foreground">Support &amp; Workspace</div>
            <p className="text-muted-foreground text-xs mb-3">
              Questions? Visit the Help Center or reach us at{" "}
              <a href={`mailto:${SUPPORT_EMAIL}`} className="underline hover:text-foreground">{SUPPORT_EMAIL}</a>.
            </p>
            <Link
              to={authed ? "/dashboard" : "/auth"}
              className="inline-flex rounded-xl gradient-primary text-white px-4 py-2 text-xs font-semibold"
            >
              {authed ? "Open Dashboard" : "Create Account"}
            </Link>
          </div>
        </div>
        <div className="border-t border-border/50 py-5 px-4 text-center text-xs text-muted-foreground">
          © {new Date().getFullYear()} ProdXStore · CreatorFlowAI. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
