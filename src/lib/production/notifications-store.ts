/**
 * Phase 07 — Persistent Ecosystem Notifications Store (§21).
 *
 * Bridges Virtual Vault, Content Series, Approvals, Budget Guards & Agent Control Center
 * directly into the AppShell header bell menu (`NotificationsMenu`) via localStorage + window events.
 */

export type EcosystemNotificationCategory =
  | "approval"
  | "workflow"
  | "series"
  | "budget"
  | "agent"
  | "system";

export type EcosystemNotification = {
  id: string;
  category: EcosystemNotificationCategory;
  title: string;
  body: string;
  actionPath: string;
  isRead: boolean;
  createdAt: string;
};

const STORAGE_KEY = "cfv2:ecosystem-notifications";
export const NOTIFICATIONS_UPDATED_EVENT = "cfv2:notifications-updated";

const SEED_NOTIFICATIONS: EcosystemNotification[] = [
  {
    id: "ntf_phase07_approval_ready",
    category: "approval",
    title: "Human approval checkpoint ready",
    body: "Review pending script/render versions in Content Series before scheduling.",
    actionPath: "/series",
    isRead: false,
    createdAt: new Date().toISOString(),
  },
  {
    id: "ntf_phase07_agents_ready",
    category: "agent",
    title: "25-Agent Control Center configured",
    body: "Inspect agent capabilities, least-privilege scopes & native engine bindings.",
    actionPath: "/agents",
    isRead: false,
    createdAt: new Date().toISOString(),
  },
];

export function readEcosystemNotifications(): EcosystemNotification[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED_NOTIFICATIONS));
      return SEED_NOTIFICATIONS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as EcosystemNotification[]) : [];
  } catch {
    return [];
  }
}

export function pushEcosystemNotification(
  input: Omit<EcosystemNotification, "id" | "isRead" | "createdAt">,
): EcosystemNotification {
  const item: EcosystemNotification = {
    ...input,
    id: `ntf_${Math.random().toString(36).slice(2, 10)}`,
    isRead: false,
    createdAt: new Date().toISOString(),
  };
  if (typeof window !== "undefined") {
    const current = readEcosystemNotifications();
    const next = [item, ...current].slice(0, 30);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(NOTIFICATIONS_UPDATED_EVENT));
  }
  return item;
}

export function markEcosystemNotificationRead(id?: string) {
  if (typeof window === "undefined") return;
  const current = readEcosystemNotifications();
  const next = current.map((n) => (!id || n.id === id ? { ...n, isRead: true } : n));
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  window.dispatchEvent(new CustomEvent(NOTIFICATIONS_UPDATED_EVENT));
}
