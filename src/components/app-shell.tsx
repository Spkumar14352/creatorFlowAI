import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { type ReactNode, useEffect, useMemo, useState } from "react";
import {
  LayoutDashboard,
  Plus,
  Image as ImageIcon,
  Type,
  Settings,
  CreditCard,
  LogOut,
  Menu,
  X,
  Crown,
  Film,
  Layers,
  Mail,
  Receipt,
  Zap,
  Infinity as InfinityIcon,
  Wallet,
  Sparkles,
  Plug,
  Linkedin,
  ChevronLeft,
  Search,
  Bot,
  Palette,
  Split,
  Send,
  BarChart3,
  Store,
  Target,
  Calendar as CalendarIcon,
  Library,
  Megaphone,
  Tag,
  Bell,
  FolderKanban,
  Command as CommandIcon,
  Clapperboard,
  Lock,
  Repeat,
  Wand2,
  ChevronDown,
  Home,
  HelpCircle,
  Video,
  FileText,
  Users,
  Mic2,
  Sliders,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useAccess, getAvailableCredits } from "@/lib/access";
import { MODULE_CONTENT_TYPES, type ModuleId } from "@/lib/content-types";
import { usePlanAccess, useUpgradeDialog, userTier } from "@/lib/use-plan-access";
import { TIER_LABEL } from "@/lib/plan-access";
import { CommandPalette, openCommandPalette } from "@/components/command-palette";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ConfirmDialogHost } from "@/components/confirm-dialog";
import { BrandLogo } from "@/components/brand-logo";
import { getSupportChat } from "@/lib/support-chat.functions";
import { isHiddenPath, CONNECTIONS_PATH } from "@/lib/hidden-features";
import {
  readEcosystemNotifications,
  markEcosystemNotificationRead,
  NOTIFICATIONS_UPDATED_EVENT,
} from "@/lib/production/notifications-store";
import { useSocialPublishingAvailable } from "@/lib/use-social-publishing";
import { PromptDialogHost } from "@/components/prompt-dialog";
import { CelebrateHost } from "@/components/celebrate";
import { CreateMenuHost, openCreateMenu } from "@/components/create-menu";
import { WelcomeDialog } from "@/components/welcome-dialog";
import { ThemeToggle, ThemeSegmented } from "@/components/ui/theme-toggle";
import { EnterpriseWorkspaceSwitcher } from "@/components/enterprise/EnterpriseWorkspaceSwitcher";

// Map a project's `content_type` to the top-level sidebar tab that should
// show the "active" highlight while the user is editing that project at
// `/projects/$id`.
const CONTENT_TYPE_TO_NAV: Record<string, string> = {
  long_video: "/videos",
  short_reel: "/videos",
  talking_object: "/videos",
  documentary: "/videos",
  product_promo: "/videos",
  promo_video: "/promo-videos",
  ai_image: "/images",
  carousel: "/carousels",
  thumbnail: "/thumbnails",
  caption_only: "/captions",
  seo_pack: "/captions",
};

const ROUTE_NAV_ALIASES: Array<[prefix: string, nav: string]> = [
  ["/create/carousel", "/carousels"],
];

type NavItem = {
  to: string;
  search?: Record<string, string>;
  label: string;
  icon: typeof LayoutDashboard;
  moduleId?: ModuleId;
  /** Shown with a "Soon" badge: a coming-soon page, not a working feature. */
  soon?: boolean;
};

type NavSection = {
  label: string;
  items: readonly NavItem[];
  adminOnly?: boolean;
};

const SECTIONS: readonly NavSection[] = [
  {
    label: "Workspace",
    items: [
      { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { to: "/projects", label: "Projects", icon: FolderKanban, moduleId: "videos" },
      { to: "/assistant", label: "AI Assistant", icon: Sparkles },
    ],
  },
  {
    label: "Create",
    items: [
      { to: "/create", label: "Create Project", icon: Plus },
      { to: "/videos", search: { new: "idea" }, label: "Video Studio", icon: Video, moduleId: "videos" },
      { to: "/documentary", label: "Documentary Studio", icon: Film, moduleId: "videos" },
      { to: "/script-editor", label: "Script & Story", icon: FileText, moduleId: "videos" },
      { to: "/storyboard", label: "Storyboard & Blueprint", icon: Layers, moduleId: "videos" },
      { to: "/timeline", label: "Timeline Editor", icon: Sliders, moduleId: "videos" },
      { to: "/images", label: "Image Studio", icon: ImageIcon, moduleId: "images" },
      { to: "/characters", label: "Character Studio", icon: Users },
      { to: "/create", label: "AI Studio", icon: Bot },
      { to: "/model-studio", label: "Model Studio", icon: Clapperboard },
      { to: "/promo-videos", label: "Business Promo", icon: Megaphone, moduleId: "promo_videos" },
      { to: "/ad-creatives", label: "Ad Creatives", icon: Target },
      { to: "/thumbnails", label: "Thumbnail Studio", icon: Sparkles, moduleId: "thumbnails" },
      { to: "/carousels", label: "Carousel Studio", icon: Layers, moduleId: "carousels" },
      { to: "/audio-studio", label: "Audio Studio", icon: Mic2 },
      { to: "/subtitles", label: "Subtitle Studio", icon: Type },
      { to: "/captions", label: "Captions", icon: Type, moduleId: "captions" },
      { to: "/seo", label: "SEO Package", icon: Type },
      { to: "/linkedin-posts", label: "LinkedIn Posts", icon: Linkedin, moduleId: "linkedin" },
      { to: "/repurpose", label: "Repurpose", icon: Split },
    ],
  },
  {
    label: "Content Management",
    items: [
      { to: "/library", label: "Media Library", icon: Library },
      { to: "/templates", label: "Templates", icon: Sparkles },
      { to: "/brand-kit", label: "Brand Kits", icon: Palette },
      { to: "/series", label: "Content Series", icon: Repeat },
      { to: "/queue", label: "Queue & Exports", icon: Layers },
    ],
  },
  {
    label: "Growth",
    items: [
      { to: "/research", label: "Research & SEO", icon: Search },
      { to: "/strategy", label: "AI Strategy", icon: Target },
      { to: "/approvals", label: "Approval & Publishing", icon: Send },
      { to: "/calendar", label: "Content Calendar", icon: CalendarIcon },
      { to: "/connections", label: "Publishing", icon: Plug },
      { to: "/analytics", label: "Analytics", icon: BarChart3 },
    ],
  },
  {
    label: "Automation",
    items: [
      { to: "/tools", label: "AI Tools", icon: Wand2, soon: true },
      { to: "/agents", label: "AI Agents", icon: Bot },
      { to: "/marketplace", label: "Marketplace", icon: Store },
    ],
  },
  {
    label: "Account",
    items: [
      { to: "/pricing", label: "Pricing & Credits", icon: CreditCard },
      { to: "/billing", label: "Billing", icon: Wallet },
      { to: "/invoices", label: "Invoices", icon: Receipt },
      { to: "/settings", label: "Settings", icon: Settings },
      { to: "/contact", label: "Contact Us", icon: Mail },
    ],
  },
  {
    label: "Admin",
    adminOnly: true,
    items: [
      { to: "/admin", label: "Admin Dashboard", icon: Crown },
      { to: "/admin/templates", label: "Templates CMS", icon: Sparkles },
      { to: "/admin/integrations", label: "Social Publishing", icon: Plug },
      { to: "/admin/marketplace", label: "Marketplace CMS", icon: Store },
      { to: "/admin/readiness", label: "Feature Readiness", icon: Crown },
      { to: "/admin/plan-access", label: "Plan Access", icon: Lock },
      { to: "/admin/payments", label: "Payment Settings", icon: CreditCard },
      { to: "/admin/offers", label: "Offers & Codes", icon: Tag },
      { to: "/admin/agents", label: "Agent HQ", icon: Bot },
      { to: "/admin/landing", label: "Landing Media", icon: ImageIcon },
      { to: "/admin/currency", label: "Currency", icon: Wallet },
      { to: "/admin/webhooks", label: "Webhooks", icon: Zap },
    ],
  },
];

const SIDEBAR_COLLAPSED_KEY = "cvai:sidebar:collapsed";
const SIDEBAR_OPEN_SECTIONS_KEY = "cvai:sidebar:open-sections";
const DEFAULT_OPEN_SECTIONS = ["Workspace", "Create", "Content Management"];

function useModuleCounts() {
  return useQuery({
    queryKey: ["module-counts"],
    queryFn: async () => {
      const { data: auth } = await supabase.auth.getSession();
      const userId = auth.session?.user.id;
      if (!userId) throw new Error("Not signed in yet");
      const { data, error } = await supabase
        .from("projects")
        .select("content_type, thumbnail_url")
        .eq("user_id", userId);
      if (error) throw error;
      const counts: Record<ModuleId, number> = {
        videos: 0,
        promo_videos: 0,
        carousels: 0,
        images: 0,
        thumbnails: 0,
        captions: 0,
        linkedin: 0,
      };
      const inv: Record<string, ModuleId> = {};
      (Object.keys(MODULE_CONTENT_TYPES) as ModuleId[]).forEach((m) => {
        MODULE_CONTENT_TYPES[m].forEach((ct) => {
          inv[ct] = m;
        });
      });
      for (const row of data ?? []) {
        const m = row.content_type ? inv[row.content_type] : undefined;
        if (m === "images" && !row.thumbnail_url) continue;
        if (m) counts[m] += 1;
      }
      return counts;
    },
    staleTime: 30_000,
  });
}

export function AppShell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const { canPath } = usePlanAccess();
  const openUpgrade = useUpgradeDialog();
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return window.localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === "1";
  });
  const [openSections, setOpenSections] = useState<string[]>(() => {
    if (typeof window === "undefined") return DEFAULT_OPEN_SECTIONS;
    try {
      const raw = window.localStorage.getItem(SIDEBAR_OPEN_SECTIONS_KEY);
      return raw ? (JSON.parse(raw) as string[]) : DEFAULT_OPEN_SECTIONS;
    } catch {
      return DEFAULT_OPEN_SECTIONS;
    }
  });

  function toggleSection(label: string) {
    setOpenSections((prev) => {
      const next = prev.includes(label) ? prev.filter((l) => l !== label) : [...prev, label];
      try {
        window.localStorage.setItem(SIDEBAR_OPEN_SECTIONS_KEY, JSON.stringify(next));
      } catch {
        /* storage unavailable */
      }
      return next;
    });
  }

  const location = useRouterState({ select: (s) => s.location });
  const pathname = location.pathname;
  const searchObj = (location.search ?? {}) as Record<string, unknown>;
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { data: access } = useAccess();
  const { data: counts } = useModuleCounts();

  const socialAvailable = useSocialPublishingAvailable();
  const sections = SECTIONS.filter((s) => !s.adminOnly || access?.isAdmin).map((s) => ({
    ...s,
    items: s.items.filter(
      (n) => !isHiddenPath(n.to) && (n.to !== CONNECTIONS_PATH || socialAvailable || access?.isAdmin),
    ),
  }));

  function toggleCollapse() {
    setCollapsed((prev) => {
      const next = !prev;
      if (typeof window !== "undefined") {
        window.localStorage.setItem(SIDEBAR_COLLAPSED_KEY, next ? "1" : "0");
      }
      return next;
    });
  }

  const projectMatch = /^\/projects\/([^/]+)/.exec(pathname);
  const projectId = projectMatch?.[1];
  const projectData = projectId
    ? qc.getQueryData<{ project: { content_type?: string | null } | null }>(["project", projectId])
    : undefined;
  const derivedNav = projectId
    ? projectData?.project?.content_type
      ? (CONTENT_TYPE_TO_NAV[projectData.project.content_type] ?? "/videos")
      : "/videos"
    : (ROUTE_NAV_ALIASES.find(([prefix]) => pathname === prefix || pathname.startsWith(prefix + "/"))?.[1] ??
      null);

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  const allNavRoutes = useMemo<string[]>(() => SECTIONS.flatMap((s) => s.items.map((i) => i.to)), []);
  const activeRoute = useMemo(() => {
    if (derivedNav) return derivedNav;
    const exact = allNavRoutes.find((r) => r === pathname);
    if (exact) return exact;
    let best: string | null = null;
    for (const r of allNavRoutes) {
      if (r === "/") continue;
      if (pathname === r || pathname.startsWith(r + "/")) {
        if (!best || r.length > best.length) best = r;
      }
    }
    return best;
  }, [allNavRoutes, pathname, derivedNav]);

  function isItemActive(n: NavItem): boolean {
    if (activeRoute !== n.to) return false;
    // Distinguish items sharing a base route by query parameter (e.g. /videos vs /videos?new=idea).
    if (n.search) {
      return Object.entries(n.search).every(([k, v]) => searchObj[k] === v);
    }
    const siblingHasMatchingSearch = SECTIONS.some((s) =>
      s.items.some(
        (other) =>
          other !== n &&
          other.to === n.to &&
          other.search &&
          Object.entries(other.search).every(([k, v]) => searchObj[k] === v),
      ),
    );
    return !siblingHasMatchingSearch;
  }

  function renderNavItem(n: NavItem, onClick?: () => void) {
    const active = isItemActive(n);
    const count = n.moduleId ? (counts?.[n.moduleId] ?? 0) : null;
    const lock = canPath(n.to);
    return (
      <Link
        key={`${n.to}-${n.label}`}
        to={n.to as never}
        search={n.search as never}
        onClick={(e) => {
          if (!lock.allowed) {
            e.preventDefault();
            openUpgrade({ label: n.label, required: lock.required });
            return;
          }
          onClick?.();
        }}
        title={collapsed ? n.label : undefined}
        className={`group relative flex items-center ${collapsed ? "justify-center px-2 py-2.5" : "gap-3 px-3 py-2"} rounded-xl text-sm font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
          active
            ? "gradient-primary text-white shadow-[var(--shadow-glow)]"
            : "text-muted-foreground hover:text-foreground hover:bg-accent/70"
        }`}
      >
        {active && !collapsed && (
          <span className="absolute -left-3 top-1/2 -translate-y-1/2 h-5 w-1 rounded-r-full bg-white/85" aria-hidden />
        )}
        <n.icon
          className={`w-4 h-4 shrink-0 transition-transform duration-150 ${!active ? "group-hover:scale-105" : ""}`}
        />
        {!collapsed && (
          <span className={`flex-1 truncate ${!lock.allowed ? "opacity-65" : ""}`}>{n.label}</span>
        )}
        {!collapsed && n.soon && (
          <span
            className={`ml-auto text-[9px] uppercase tracking-wide font-semibold rounded-full px-1.5 py-0.5 ${
              active ? "bg-white/20 text-white" : "bg-muted text-muted-foreground border border-border/70"
            }`}
          >
            Soon
          </span>
        )}
        {!lock.allowed &&
          (collapsed ? (
            <Lock className="absolute top-1 right-1 w-2.5 h-2.5 text-muted-foreground" aria-label="Locked" />
          ) : (
            <span
              className={`ml-auto inline-flex items-center gap-1 text-[10px] font-semibold rounded-full px-1.5 h-[20px] ${
                active ? "bg-white/20 text-white" : "bg-muted text-muted-foreground border border-border/70"
              }`}
              title={`Requires ${TIER_LABEL[lock.required]}`}
            >
              <Lock className="w-3 h-3" /> {TIER_LABEL[lock.required]}
            </span>
          ))}
        {!collapsed && count !== null && count > 0 && (
          <span
            className={`ml-auto inline-flex items-center justify-center min-w-[22px] h-[20px] px-1.5 text-[10px] font-semibold rounded-full ${
              active
                ? "bg-white/25 text-white"
                : "bg-secondary text-muted-foreground group-hover:text-foreground"
            }`}
          >
            {count}
          </span>
        )}
      </Link>
    );
  }

  return (
    <div className="h-screen flex overflow-hidden bg-background text-foreground">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden md:flex shrink-0 flex-col border-r border-sidebar-border bg-sidebar/95 backdrop-blur-2xl overflow-hidden transition-[width] duration-300 ease-out ${
          collapsed ? "md:w-[72px]" : "md:w-[264px]"
        }`}
      >
        {/* Brand header */}
        <div className="relative px-3 pt-4 pb-3 border-b border-sidebar-border">
          {collapsed ? (
            <Link
              to="/dashboard"
              aria-label="CreatorFlow AI home"
              className="flex items-center justify-center rounded-xl p-1.5 transition hover:bg-accent/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <BrandLogo alt="" className="h-9 w-auto object-contain" />
            </Link>
          ) : (
            <div className="space-y-1.5">
              <div className="flex items-center gap-3">
                <Link
                  to="/dashboard"
                  aria-label="CreatorFlow AI home"
                  className="shrink-0 flex items-center justify-center rounded-xl p-1 transition hover:bg-accent/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <BrandLogo alt="" className="h-[46px] w-auto max-w-[54px] object-contain" />
                </Link>
                <div className="min-w-0 flex-1 flex flex-col gap-1">
                  <div className="flex flex-col leading-tight">
                    <span className="text-[15px] font-bold tracking-tight text-foreground truncate">
                      CreatorFlow<span className="gradient-text">AI</span>
                    </span>
                    <span className="text-[11px] text-muted-foreground truncate">by ProdXStore</span>
                  </div>
                  <PlanPill />
                </div>
              </div>
              <p className="text-[10.5px] text-muted-foreground/80 px-1 truncate">
                From Idea to Ready-to-Publish Content.
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={toggleCollapse}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-pressed={collapsed}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="group absolute -right-3 top-6 z-10 h-7 w-7 rounded-full border border-border bg-card text-muted-foreground shadow-md flex items-center justify-center transition-all duration-200 hover:text-foreground hover:scale-110 hover:border-primary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-95"
          >
            <ChevronLeft
              className={`w-3.5 h-3.5 transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${
                collapsed ? "rotate-180" : "rotate-0"
              }`}
            />
          </button>
        </div>

        {/* Navigation groups */}
        <nav
          aria-label="Primary navigation"
          className={`flex-1 overflow-y-auto ${collapsed ? "px-2" : "px-3"} py-3 space-y-3 scrollbar-thin`}
        >
          {sections
            .filter((s) => s.items.length > 0)
            .map((section) => {
              const hasActive = section.items.some((n) => isItemActive(n));
              const isOpen = collapsed || hasActive || openSections.includes(section.label);
              return (
                <div key={section.label} className="space-y-1">
                  {!collapsed && (
                    <button
                      type="button"
                      onClick={() => toggleSection(section.label)}
                      aria-expanded={isOpen}
                      className="w-full flex items-center justify-between px-3 pt-1.5 pb-1 text-[10px] font-semibold tracking-[0.14em] uppercase text-muted-foreground/80 hover:text-foreground transition rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <span>{section.label}</span>
                      <span className="flex items-center gap-1 normal-case tracking-normal">
                        {!isOpen && (
                          <span className="text-[10px] text-muted-foreground/70">{section.items.length}</span>
                        )}
                        <ChevronDown className={`w-3 h-3 transition-transform ${isOpen ? "" : "-rotate-90"}`} />
                      </span>
                    </button>
                  )}
                  {collapsed && <div className="mx-3 my-2 h-px bg-border/60" />}
                  {isOpen && <div className="space-y-0.5">{section.items.map((n) => renderNavItem(n))}</div>}
                </div>
              );
            })}
        </nav>

        {/* Bottom */}
        <div className={`${collapsed ? "px-2" : "px-3"} pb-4 pt-3 border-t border-sidebar-border space-y-2`}>
          {!collapsed && <SidebarCredits />}
          <button
            type="button"
            onClick={signOut}
            title={collapsed ? "Sign out" : undefined}
            className={`w-full flex items-center ${collapsed ? "justify-center px-2 py-2.5" : "gap-3 px-3 py-2"} rounded-xl text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-accent/70 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring`}
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Sign out</span>}
          </button>
        </div>
      </aside>

      {/* Mobile top bar */}
      <div className="md:hidden fixed top-0 inset-x-0 z-40 grid grid-cols-[auto_1fr_auto] items-center gap-2 px-3 py-2.5 border-b border-border bg-background/90 backdrop-blur-xl">
        <Link
          to="/dashboard"
          aria-label="CreatorFlow AI home"
          className="flex items-center justify-center rounded-lg p-1 transition hover:bg-accent/60"
        >
          <BrandLogo alt="" className="h-7 w-auto object-contain" />
        </Link>
        <Link
          to="/dashboard"
          aria-label="CreatorFlow AI home"
          className="justify-self-center flex items-center justify-center rounded-lg p-1 transition hover:bg-accent/60"
        >
          <span className="text-base font-bold tracking-tight whitespace-nowrap text-foreground">
            CreatorFlow<span className="gradient-text">AI</span>
          </span>
        </Link>
        <div className="flex items-center gap-1.5 justify-self-end">
          <ThemeToggle className="h-8 w-8 rounded-lg" />
          <CreditsChip compact />
          <button
            type="button"
            onClick={() => setOpen(!open)}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            className="p-2 rounded-lg transition hover:bg-accent/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      {open && (
        <div className="md:hidden fixed inset-0 z-30 pt-14 bg-background/95 backdrop-blur-xl overflow-y-auto">
          <nav className="p-4 pb-28 space-y-5" aria-label="Mobile navigation">
            <div className="space-y-1.5">
              <div className="px-1 text-[10px] font-semibold tracking-[0.14em] uppercase text-muted-foreground">
                Appearance
              </div>
              <ThemeSegmented />
            </div>
            {sections
              .filter((s) => s.items.length > 0)
              .map((section) => (
                <div key={section.label} className="space-y-1">
                  <div className="px-3 text-[10px] font-semibold tracking-[0.14em] uppercase text-muted-foreground/80">
                    {section.label}
                  </div>
                  {section.items.map((n) => {
                    const count = n.moduleId ? (counts?.[n.moduleId] ?? 0) : null;
                    const active = isItemActive(n);
                    const lock = canPath(n.to);
                    return (
                      <Link
                        key={`${n.to}-${n.label}`}
                        to={n.to as never}
                        search={n.search as never}
                        onClick={(e) => {
                          setOpen(false);
                          if (!lock.allowed) {
                            e.preventDefault();
                            openUpgrade({ label: n.label, required: lock.required });
                          }
                        }}
                        className={`flex items-center gap-3 px-3 py-3 rounded-xl text-sm ${
                          active ? "gradient-primary text-white shadow-[var(--shadow-glow)]" : "hover:bg-accent/70"
                        }`}
                      >
                        <n.icon className="w-4 h-4 shrink-0" />
                        <span className={`flex-1 ${!lock.allowed ? "opacity-65" : ""}`}>{n.label}</span>
                        {n.soon && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                            Soon
                          </span>
                        )}
                        {!lock.allowed && (
                          <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                            <Lock className="w-3 h-3" /> {TIER_LABEL[lock.required]}
                          </span>
                        )}
                        {count !== null && count > 0 && (
                          <span
                            className={`text-[10px] px-2 py-0.5 rounded-full ${
                              active ? "bg-white/25 text-white" : "bg-secondary text-muted-foreground"
                            }`}
                          >
                            {count}
                          </span>
                        )}
                      </Link>
                    );
                  })}
                </div>
              ))}
            <button
              type="button"
              onClick={signOut}
              className="w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm hover:bg-accent/70 border-t border-border mt-4 pt-4"
            >
              <LogOut className="w-4 h-4" /> Sign out
            </button>
          </nav>
        </div>
      )}

      {/* Main viewport */}
      <main className="flex-1 min-w-0 pt-14 md:pt-0 overflow-y-auto">
        {/* Desktop top bar */}
        <header className="hidden md:flex sticky top-0 z-20 items-center gap-3 px-6 lg:px-8 py-3 border-b border-border/80 bg-background/85 backdrop-blur-xl">
          <button
            type="button"
            onClick={openCommandPalette}
            className="group flex-1 max-w-xl flex items-center gap-2.5 rounded-xl border border-border bg-card/85 hover:bg-card hover:border-primary/40 px-3.5 py-2 text-sm text-muted-foreground transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Search className="w-4 h-4 shrink-0" />
            <span className="flex-1 text-left truncate">Search projects, assets, templates, tools…</span>
            <span className="flex items-center gap-1 text-[10px] text-muted-foreground/80">
              <kbd className="rounded border border-border bg-secondary px-1.5 py-0.5 font-medium">{modKey()}</kbd>
              <kbd className="rounded border border-border bg-secondary px-1.5 py-0.5 font-medium">K</kbd>
            </span>
          </button>

          <div className="ml-auto flex items-center gap-2.5">
            <EnterpriseWorkspaceSwitcher />
            <button
              type="button"
              onClick={openCreateMenu}
              className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-white gradient-primary shadow-[var(--shadow-glow)] hover:brightness-110 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Plus className="w-4 h-4" /> Create New Project
            </button>
            <CreditsChip />
            <NotificationsMenu />
            <ThemeToggle />
            <button
              type="button"
              onClick={() => window.dispatchEvent(new CustomEvent("cf:open-support-chat"))}
              aria-label="Help & support"
              title="Help & support"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border/70 bg-card/80 text-muted-foreground hover:text-foreground hover:bg-accent/70 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <HelpCircle className="w-4 h-4" />
            </button>
            <ProfileMenu onSignOut={signOut} />
          </div>
        </header>

        {/* Page container */}
        <div className="max-w-[1440px] mx-auto p-4 sm:p-6 lg:p-8 pb-32 md:pb-24">{children}</div>
      </main>

      <MobileTabBar isActive={(to) => activeRoute === to} onMore={() => setOpen(true)} />
      <ConfirmDialogHost />
      <CelebrateHost />
      <CreateMenuHost />
      <WelcomeDialog projectCount={counts ? Object.values(counts).reduce((a, b) => a + b, 0) : null} />
      <PromptDialogHost />
      <CommandPalette />
    </div>
  );
}

function ProfileMenu({ onSignOut }: { onSignOut: () => void }) {
  const { data: access } = useAccess();
  const initial = access?.email ? access.email.charAt(0).toUpperCase() : "";
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Account menu"
          className={`grid h-9 w-9 place-items-center rounded-full text-sm font-semibold text-white hover:opacity-95 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
            initial ? "gradient-primary shadow-[var(--shadow-glow)]" : "bg-muted animate-pulse"
          }`}
        >
          {initial}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="truncate">
          <div className="text-xs text-muted-foreground">Signed in as</div>
          <div className="truncate text-sm font-medium text-foreground">{access?.email ?? "—"}</div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link to="/settings">
            <Settings className="mr-2 h-4 w-4" /> Settings
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to="/billing">
            <Wallet className="mr-2 h-4 w-4" /> Billing
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to="/invoices">
            <Receipt className="mr-2 h-4 w-4" /> Invoices
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={openCommandPalette}>
          <CommandIcon className="mr-2 h-4 w-4" /> Command palette
          <span className="ml-auto text-[10px] text-muted-foreground">{modKey()}+K</span>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={onSignOut} className="text-destructive focus:text-destructive">
          <LogOut className="mr-2 h-4 w-4" /> Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function CreditsChip({ compact = false }: { compact?: boolean }) {
  const { data: access } = useAccess();
  if (!access) return null;
  if (access.unlimited) {
    return (
      <Link
        to="/pricing"
        className="inline-flex items-center gap-1.5 rounded-full glass px-3 py-1.5 text-xs font-medium border border-amber-500/40 text-amber-700 dark:text-amber-200 hover:bg-accent/60 transition"
      >
        <Crown className="w-3.5 h-3.5 text-amber-500" /> Unlimited
      </Link>
    );
  }
  const total = getAvailableCredits(access);
  const low = total < Math.max(25, Math.ceil(access.monthlyLimit * 0.1));
  const empty = total <= 0;
  const title = `Balance: ${access.balance.toLocaleString()} · Monthly left: ${access.monthlyRemaining.toLocaleString()} · Lifetime: ${access.lifetimeCredits.toLocaleString()}`;

  if (low) {
    return (
      <Link
        to="/billing"
        hash="topup"
        title={title}
        className={`relative inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-white gradient-primary shadow-[var(--shadow-glow)] transition hover:brightness-110 ${empty ? "ring-2 ring-rose-400/70" : ""}`}
      >
        <span className="absolute -top-0.5 -right-0.5 flex h-2.5 w-2.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-75" />
          <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-rose-500" />
        </span>
        <Zap className="w-3.5 h-3.5" />
        {empty ? (
          <span>{compact ? "0" : "Out of credits"}</span>
        ) : (
          <span>
            {total.toLocaleString()}
            {!compact && <span className="hidden sm:inline"> · Top up</span>}
          </span>
        )}
      </Link>
    );
  }

  return (
    <Link
      to="/billing"
      title={title}
      className="inline-flex items-center gap-1.5 rounded-full glass px-3 py-1.5 text-xs font-medium border border-primary/35 hover:border-primary/60 transition text-foreground"
    >
      <Zap className="w-3.5 h-3.5 text-primary" />
      <span className="font-semibold">
        {Number.isFinite(total) ? total.toLocaleString() : <InfinityIcon className="w-3.5 h-3.5" />}
      </span>
      {!compact && (
        <>
          <span className="text-muted-foreground hidden sm:inline">Credits</span>
          <span className="text-muted-foreground hidden lg:inline">·</span>
          <span className="text-primary hidden lg:inline font-semibold">Top up</span>
        </>
      )}
    </Link>
  );
}

function PlanPill() {
  const { data: access } = useAccess();
  if (!access) return null;
  const unlimited = access.unlimited;
  const tier = userTier(access);
  const planName = unlimited
    ? access.isAdmin
      ? "Admin"
      : "Unlimited Plan"
    : `${TIER_LABEL[tier]}${access.planType === "lifetime" ? " Lifetime" : access.planType === "yearly" ? " Yearly" : ""} Plan`;
  return (
    <Link
      to="/pricing"
      className={`inline-flex items-center gap-1.5 self-start rounded-full px-2 py-0.5 text-[10.5px] font-medium border transition ${
        unlimited
          ? "border-amber-500/35 bg-amber-500/12 text-amber-700 dark:text-amber-200 hover:bg-amber-500/20"
          : "border-border bg-secondary/80 text-muted-foreground hover:text-foreground hover:bg-accent"
      }`}
    >
      <Crown className={`w-3 h-3 ${unlimited ? "text-amber-500" : "text-primary"}`} />
      <span>{planName}</span>
    </Link>
  );
}

function modKey(): string {
  if (typeof navigator === "undefined") return "Ctrl";
  const p =
    (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform ??
    navigator.platform ??
    "";
  return /mac|iphone|ipad|ipod/i.test(p) ? "⌘" : "Ctrl";
}

function NotificationsMenu() {
  const navigate = useNavigate();
  const { data: access } = useAccess();
  const getChat = useServerFn(getSupportChat);
  const [ecotick, setEcoTick] = useState(0);
  const { data: chat } = useQuery({
    queryKey: ["support-chat"],
    queryFn: () => getChat(),
    staleTime: 30_000,
    refetchInterval: 90_000,
  });

  useEffect(() => {
    const refresh = () => setEcoTick((t) => t + 1);
    window.addEventListener(NOTIFICATIONS_UPDATED_EVENT, refresh);
    return () => window.removeEventListener(NOTIFICATIONS_UPDATED_EVENT, refresh);
  }, []);
  const ecoItems = useMemo(() => {
    void ecotick;
    return readEcosystemNotifications().filter((n) => !n.isRead);
  }, [ecotick]);

  const unread = (chat?.messages ?? []).filter((m) => !m.seen_by_user && m.role !== "user");
  const items: Array<{ id: string; title: string; body: string; action: () => void }> = [
    ...ecoItems.slice(0, 4).map((n) => ({
      id: n.id,
      title: n.title,
      body: n.body,
      action: () => {
        markEcosystemNotificationRead(n.id);
        setEcoTick((t) => t + 1);
        void navigate({ to: n.actionPath as never });
      },
    })),
    ...unread
      .slice(-4)
      .reverse()
      .map((m) => ({
        id: m.id,
        title: m.role === "admin" ? "Reply from the CreatorFlow team" : "Support reply",
        body: m.text.length > 120 ? `${m.text.slice(0, 120)}…` : m.text,
        action: () => window.dispatchEvent(new CustomEvent("cf:open-support-chat")),
      })),
  ];
  const lowCredits =
    access && !access.unlimited && access.monthlyRemaining + access.balance + access.lifetimeCredits < 10;
  return (
    <DropdownMenu
      onOpenChange={(isOpen) => {
        if (isOpen) setEcoTick((t) => t + 1);
      }}
    >
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={items.length ? `Notifications (${items.length} new)` : "Notifications"}
          className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border/70 bg-card/80 text-muted-foreground hover:text-foreground hover:bg-accent/70 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Bell className="w-4 h-4" />
          {(items.length > 0 || lowCredits) && (
            <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-rose-500 ring-2 ring-background" />
          )}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        <div className="flex items-center justify-between px-2 py-1">
          <DropdownMenuLabel className="p-0">Notifications</DropdownMenuLabel>
          {ecoItems.length > 0 && (
            <button
              type="button"
              onClick={() => {
                markEcosystemNotificationRead();
                setEcoTick((t) => t + 1);
              }}
              className="text-[11px] text-primary hover:underline"
            >
              Mark all read
            </button>
          )}
        </div>
        <DropdownMenuSeparator />
        {lowCredits && (
          <DropdownMenuItem asChild>
            <Link to="/billing" className="flex flex-col items-start gap-0.5">
              <span className="text-sm font-medium">You&apos;re almost out of credits</span>
              <span className="text-xs text-muted-foreground">Top up or upgrade to keep generating.</span>
            </Link>
          </DropdownMenuItem>
        )}
        {items.map((n) => (
          <DropdownMenuItem key={n.id} onSelect={n.action} className="flex flex-col items-start gap-0.5">
            <span className="text-sm font-medium">{n.title}</span>
            <span className="text-xs text-muted-foreground whitespace-normal">{n.body}</span>
          </DropdownMenuItem>
        ))}
        {!items.length && !lowCredits && (
          <div className="px-2 py-6 text-center text-sm text-muted-foreground">You&apos;re all caught up.</div>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function SidebarCredits() {
  const { data: access } = useAccess();
  if (!access || access.unlimited) return null;
  const total = getAvailableCredits(access);
  const limit = Math.max(access.monthlyLimit, total, 1);
  const pct = Math.max(2, Math.min(100, Math.round((total / limit) * 100)));
  return (
    <Link
      to="/billing"
      className="block rounded-xl border border-border bg-card px-3 py-2.5 hover:border-primary/50 transition"
    >
      <div className="flex items-center justify-between text-xs">
        <span className="text-muted-foreground">Credits</span>
        <span className="font-semibold text-foreground">
          {total.toLocaleString()}
          <span className="text-muted-foreground font-normal"> / {limit.toLocaleString()}</span>
        </span>
      </div>
      <div className="mt-2 h-1.5 rounded-full bg-secondary overflow-hidden">
        <div className="h-full rounded-full gradient-primary" style={{ width: `${pct}%` }} />
      </div>
    </Link>
  );
}

function MobileTabBar({ isActive, onMore }: { isActive: (to: string) => boolean; onMore: () => void }) {
  const tabs: Array<{ to: string; label: string; icon: typeof Home }> = [
    { to: "/dashboard", label: "Home", icon: Home },
    { to: "/projects", label: "Projects", icon: FolderKanban },
  ];
  const right: Array<{ to: string; label: string; icon: typeof Home }> = [
    { to: "/calendar", label: "Planner", icon: CalendarIcon },
  ];
  const item = (t: { to: string; label: string; icon: typeof Home }) => {
    const active = isActive(t.to);
    return (
      <Link
        key={t.to}
        to={t.to as never}
        className={`flex flex-col items-center gap-0.5 min-w-[56px] text-[10px] font-medium ${active ? "text-primary" : "text-muted-foreground"}`}
      >
        <t.icon className="w-5 h-5" />
        {t.label}
      </Link>
    );
  };
  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 flex items-start justify-around border-t border-border bg-card/95 backdrop-blur-xl px-2 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
    >
      {tabs.map(item)}
      <button
        type="button"
        onClick={openCreateMenu}
        aria-label="Create"
        className="-mt-6 grid h-12 w-12 place-items-center rounded-full gradient-primary text-white shadow-[var(--shadow-glow)]"
      >
        <Plus className="w-6 h-6" />
      </button>
      {right.map(item)}
      <button
        type="button"
        onClick={onMore}
        className="flex flex-col items-center gap-0.5 min-w-[56px] text-[10px] font-medium text-muted-foreground"
      >
        <Menu className="w-5 h-5" />
        More
      </button>
    </nav>
  );
}
