import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { AlertTriangle, RefreshCw, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export function SectionHeader({
  title,
  subtitle,
  action,
  className,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-end justify-between gap-3", className)}>
      <div className="min-w-0">
        <h2 className="text-base sm:text-lg font-semibold tracking-tight text-foreground">{title}</h2>
        {subtitle && <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function StatCard({
  icon: Icon,
  label,
  value,
  sublabel,
  tone = "primary",
  to,
  className,
}: {
  icon: LucideIcon;
  label: string;
  value: string | number;
  sublabel?: string;
  tone?: "primary" | "teal" | "success" | "warning" | "neutral";
  to?: string;
  className?: string;
}) {
  const toneCls: Record<NonNullable<typeof tone>, string> = {
    primary: "bg-primary/15 text-primary border-primary/25",
    teal: "bg-teal-500/15 text-teal-600 dark:text-teal-300 border-teal-500/25",
    success: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/25",
    warning: "bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/25",
    neutral: "bg-secondary text-muted-foreground border-border",
  };

  const inner = (
    <div
      className={cn(
        "rounded-xl border border-border/80 bg-card/85 px-3.5 py-2.5 flex items-center gap-3 transition",
        to && "hover:border-primary/50 hover:bg-card",
        className,
      )}
    >
      <span className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-lg border", toneCls[tone])}>
        <Icon className="h-4 w-4" />
      </span>
      <div className="min-w-0">
        <div className="text-lg font-bold leading-none text-foreground [font-family:'Space_Grotesk',Inter,sans-serif]">
          {value}
        </div>
        <div className="mt-1 text-[11px] font-medium text-muted-foreground truncate">{label}</div>
        {sublabel && <div className="text-[10px] text-muted-foreground/80 truncate">{sublabel}</div>}
      </div>
    </div>
  );

  return to ? (
    <Link to={to as never} className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-xl">
      {inner}
    </Link>
  ) : (
    inner
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  compact = false,
  className,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
  compact?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-dashed border-border bg-card/50 text-center flex flex-col items-center justify-center",
        compact ? "px-4 py-6" : "px-6 py-10",
        className,
      )}
    >
      <div className="grid h-11 w-11 place-items-center rounded-full bg-primary/12 text-primary">
        <Icon className="h-5 w-5" />
      </div>
      <div className="mt-3 text-sm font-semibold text-foreground">{title}</div>
      <p className="mt-1 max-w-sm text-xs text-muted-foreground leading-relaxed">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorRetryState({
  title = "Unable to load data",
  message,
  onRetry,
  className,
}: {
  title?: string;
  message?: string;
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <div
      role="alert"
      className={cn(
        "rounded-2xl border border-destructive/30 bg-destructive/10 p-4 flex items-start justify-between gap-3",
        className,
      )}
    >
      <div className="flex items-start gap-2.5 min-w-0">
        <AlertTriangle className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
        <div className="min-w-0">
          <div className="text-sm font-semibold text-foreground">{title}</div>
          {message && <p className="text-xs text-muted-foreground mt-0.5 break-words">{message}</p>}
        </div>
      </div>
      {onRetry && (
        <Button type="button" size="sm" variant="outline" onClick={onRetry} className="shrink-0">
          <RefreshCw className="h-3.5 w-3.5" /> Retry
        </Button>
      )}
    </div>
  );
}

export function MockDataBadge({ label = "Sample / Preview" }: { label?: string }) {
  return (
    <span className="inline-flex items-center rounded-full border border-amber-500/35 bg-amber-500/12 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
      {label}
    </span>
  );
}
