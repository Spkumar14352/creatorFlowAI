import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  Send,
  ShieldCheck,
  Calendar as CalendarIcon,
  Plug,
  Check,
  X,
  RefreshCw,
  AlertTriangle,
  Globe,
  Clock,
  Lock,
} from "lucide-react";
import { toast } from "sonner";
import {
  readPhase08Workspace,
  savePhase08Workspace,
  createFlowPublishEngine,
  SOCIAL_PLATFORM_CAPABILITY_MATRIX,
  evaluatePublishingQaChecklist,
  convertLocalSlotToUtcIso,
  pushEcosystemNotification,
  createEngagementInboxStore,
  type SocialPlatformId,
  type EngagementInboxItem,
} from "@/lib/production";

export const Route = createFileRoute("/_authenticated/approvals")({
  head: () => ({
    meta: [
      { title: "Approval Center & Publishing Studio — CreatorFlow AI" },
      { name: "description", content: "Inspect exact-version exports, enforce human approval locks, manage mock social accounts, and schedule posts safely." },
    ],
  }),
  component: ApprovalAndPublishingPage,
});

type Tab = "approval" | "studio" | "calendar" | "accounts" | "matrix" | "inbox";

const inboxStore = createEngagementInboxStore();

function ApprovalAndPublishingPage() {
  const [ws, setWs] = useState(() => readPhase08Workspace());
  const [tab, setTab] = useState<Tab>("approval");
  const [calView, setCalView] = useState<"month" | "list">("list");
  const [inboxItems, setInboxItems] = useState<EngagementInboxItem[]>([]);
  const [simComment, setSimComment] = useState("Loved this! Commenting TOOLS for the resource pack.");

  // Schedule edit state for active draft
  const activePost = ws.publishingPosts[0];
  const [selectedPlatform, setSelectedPlatform] = useState<SocialPlatformId>(activePost?.platform ?? "youtube");
  const [selectedTz, setSelectedTz] = useState(activePost?.timezone ?? "Asia/Kolkata");
  const [scheduleDate, setScheduleDate] = useState("2026-12-06");
  const [scheduleTime, setScheduleTime] = useState("10:00");
  const [newAccHandle, setNewAccHandle] = useState("@prodxstore_demo");

  const persist = (updater: (prev: typeof ws) => typeof ws) => {
    const next = updater(ws);
    savePhase08Workspace(next);
    setWs(next);
  };

  function approveExact(postId: string) {
    try {
      const eng = createFlowPublishEngine(ws.connections, ws.publishingPosts);
      const updated = eng.approveDraftExactVersion({
        postId,
        approverId: "human-reviewer",
        approverIsHuman: true,
        notes: "Reviewed final video, captions & AI disclosure cleanly.",
      });
      persist((prev) => ({
        ...prev,
        publishingPosts: prev.publishingPosts.map((p) => (p.postId === postId ? updated : p)),
      }));
      pushEcosystemNotification({
        category: "approval",
        title: "Publishing version approved",
        body: `${updated.title} locked to hash ${updated.approvalSnapshot?.exactApprovalHash}`,
        actionPath: "/approvals",
      });
      toast.success("Approved exact publishing version!");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Approval failed");
    }
  }

  function editDraftAndInvalidate(postId: string) {
    const eng = createFlowPublishEngine(ws.connections, ws.publishingPosts);
    const updated = eng.updateDraftMetadataOrMedia(postId, {
      title: `${ws.publishingPosts.find((p) => p.postId === postId)?.title ?? ""} (Edited)`,
      scheduledAtUtcIso: convertLocalSlotToUtcIso(scheduleDate, scheduleTime, selectedTz),
      scheduledLocalDisplay: `${scheduleDate} ${scheduleTime} (${selectedTz})`,
    });
    persist((prev) => ({
      ...prev,
      publishingPosts: prev.publishingPosts.map((p) => (p.postId === postId ? updated : p)),
    }));
    toast.warning("Metadata updated — previous approval invalidated (reapproval_required).");
  }

  function runSimulatedPublish(postId: string) {
    const eng = createFlowPublishEngine(ws.connections, ws.publishingPosts);
    const res = eng.executeMockPublishJob(postId);
    persist((prev) => ({
      ...prev,
      publishingPosts: prev.publishingPosts.map((p) => (p.postId === postId ? res.post : p)),
    }));
    if (res.ok) {
      toast.success(res.message);
    } else {
      toast.error(res.message);
    }
  }

  function handleConnectMockAccount() {
    const eng = createFlowPublishEngine(ws.connections, ws.publishingPosts);
    const added = eng.connectMockAccount({
      userId: "local-owner",
      platform: selectedPlatform,
      accountLabel: `${SOCIAL_PLATFORM_CAPABILITY_MATRIX[selectedPlatform].displayName} (${newAccHandle})`,
      handle: newAccHandle,
    });
    persist((prev) => ({ ...prev, connections: [added, ...prev.connections] }));
    toast.success(`Added mock ${added.platform} account`);
  }

  function handleToggleTokenState(connectionId: string) {
    const cur = ws.connections.find((c) => c.connectionId === connectionId);
    if (!cur) return;
    const nextStatus = cur.status === "connected" ? "expired" : "connected";
    persist((prev) => ({
      ...prev,
      connections: prev.connections.map((c) => (c.connectionId === connectionId ? { ...c, status: nextStatus } : c)),
    }));
    toast.info(`Account state set to "${nextStatus}"`);
  }

  const qaList = useMemo(() => {
    if (!activePost) return [];
    const conn = ws.connections.find((c) => c.connectionId === activePost.connectionId);
    return evaluatePublishingQaChecklist({
      finalRenderAssetId: activePost.finalRenderAssetId,
      finalRenderHash: activePost.finalRenderHash,
      thumbnailHash: activePost.thumbnailHash,
      title: activePost.title,
      description: activePost.description,
      platform: activePost.platform,
      aiDisclosureIncluded: activePost.aiDisclosureIncluded,
      rightsConfirmedByHuman: activePost.rightsConfirmedByHuman,
      connectionStatus: conn?.status ?? "missing",
      hasExactApproval: activePost.approvalState === "approved",
    });
  }, [activePost, ws.connections]);

  return (
    <div className="max-w-7xl space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold flex items-center gap-2">
            <Send className="w-7 h-7 text-primary" /> Approval Center & Publishing Studio
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Review exact export hashes, schedule across platforms & timezones, and test FlowPublish safely in mock mode (0 live external posts sent).
          </p>
        </div>
        <div className="flex gap-2">
          <Link to="/calendar" className="rounded-xl border border-border px-3 py-2 text-xs font-medium hover:bg-accent">Legacy Calendar</Link>
          <Link to="/connections" search={{ ok: undefined, err: undefined }} className="rounded-xl border border-border px-3 py-2 text-xs font-medium hover:bg-accent">OAuth Connections</Link>
        </div>
      </header>

      <nav className="flex flex-wrap gap-2 border-b border-border pb-3">
        {[
          { id: "approval", label: "Approval Center" },
          { id: "studio", label: "Publishing Studio" },
          { id: "calendar", label: "Publishing Calendar" },
          { id: "accounts", label: `Mock Accounts (${ws.connections.length})` },
          { id: "matrix", label: "Platform Capability Matrix" },
          { id: "inbox", label: `Engagement Inbox (${inboxItems.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as Tab)}
            className={`px-3.5 py-2 rounded-xl text-xs font-medium border transition ${
              tab === t.id ? "gradient-primary text-white border-transparent" : "border-border bg-card/60 text-muted-foreground hover:text-foreground"
            }`}
          >
            {t.label}
          </button>
        ))}
      </nav>

      {/* Tab 1: Exact-Version Approval Center */}
      {tab === "approval" && activePost && (
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 glass rounded-2xl p-5 border border-border space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-semibold text-base">{activePost.title}</h2>
                <p className="text-xs text-muted-foreground">Target: {activePost.platform.toUpperCase()} • {activePost.scheduledLocalDisplay} • Language: {activePost.language.toUpperCase()}</p>
              </div>
              <span className={`text-xs px-2.5 py-1 rounded-full ${
                activePost.approvalState === "approved"
                  ? "bg-emerald-500/15 text-emerald-400"
                  : activePost.approvalState === "reapproval_required"
                    ? "bg-rose-500/15 text-rose-400"
                    : "bg-amber-500/15 text-amber-300"
              }`}>
                {activePost.approvalState}
              </span>
            </div>

            <div className="rounded-xl border border-border bg-background/40 p-4 text-xs space-y-2">
              <div className="font-mono text-[11px] text-muted-foreground">
                Final Render Hash: {activePost.finalRenderHash} • Thumbnail Hash: {activePost.thumbnailHash}
              </div>
              <p>{activePost.description}</p>
              {activePost.reviewNotes && <div className="text-amber-300 text-[11px]">Reviewer note: {activePost.reviewNotes}</div>}
            </div>

            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => approveExact(activePost.postId)} className="rounded-xl bg-emerald-600 text-white px-4 py-2 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-emerald-500">
                <Check className="w-3.5 h-3.5" /> Approve Exact Version
              </button>
              <button type="button" onClick={() => editDraftAndInvalidate(activePost.postId)} className="rounded-xl border border-border px-4 py-2 text-xs font-medium hover:bg-accent inline-flex items-center gap-1.5">
                <RefreshCw className="w-3.5 h-3.5" /> Edit Metadata (Invalidates Approval)
              </button>
              <button
                type="button"
                disabled={activePost.approvalState !== "approved"}
                onClick={() => runSimulatedPublish(activePost.postId)}
                className="rounded-xl gradient-primary text-white px-4 py-2 text-xs font-semibold disabled:opacity-40 inline-flex items-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" /> Execute Simulated Publish
              </button>
            </div>
            {activePost.externalMockPostId && (
              <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-3 text-xs text-emerald-300">
                Simulated Publish Confirmation: <strong>{activePost.externalMockPostId}</strong> (0 external social posts sent).
              </div>
            )}
          </div>

          <aside className="glass rounded-2xl p-5 border border-border space-y-3">
            <h3 className="font-semibold text-sm flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-primary" /> QA & Compliance Checklist</h3>
            <p className="text-[11px] text-muted-foreground">Technical integrity checks never certify third-party copyright ownership; human attestation remains mandatory.</p>
            <ul className="space-y-2 text-xs">
              {qaList.map((item) => (
                <li key={item.key} className="flex items-start gap-2">
                  {item.passed ? <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" /> : <X className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />}
                  <div>
                    <div className="font-medium">{item.label}</div>
                    <div className="text-[10px] text-muted-foreground">{item.kind.replace(/_/g, " ")} • {item.detail}</div>
                  </div>
                </li>
              ))}
            </ul>
          </aside>
        </div>
      )}

      {/* Tab 2: Publishing Studio */}
      {tab === "studio" && (
        <div className="glass rounded-2xl p-5 border border-border space-y-4">
          <h2 className="font-semibold text-base">Schedule Configuration & Timezone Controls</h2>
          <div className="grid sm:grid-cols-4 gap-3 text-xs">
            <select value={selectedPlatform} onChange={(e) => setSelectedPlatform(e.target.value as SocialPlatformId)} className="input-base">
              {Object.values(SOCIAL_PLATFORM_CAPABILITY_MATRIX).map((p) => (
                <option key={p.platform} value={p.platform}>{p.displayName}</option>
              ))}
            </select>
            <select value={selectedTz} onChange={(e) => setSelectedTz(e.target.value)} className="input-base">
              <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
              <option value="UTC">UTC</option>
              <option value="America/New_York">America/New_York</option>
            </select>
            <input type="date" value={scheduleDate} onChange={(e) => setScheduleDate(e.target.value)} className="input-base" />
            <input type="time" value={scheduleTime} onChange={(e) => setScheduleTime(e.target.value)} className="input-base" />
          </div>
          <div className="rounded-xl bg-muted/40 border border-border p-3 text-xs text-muted-foreground">
            Canonical UTC Equivalent: <strong className="font-mono text-foreground">{convertLocalSlotToUtcIso(scheduleDate, scheduleTime, selectedTz)}</strong> • Mode: <strong>{SOCIAL_PLATFORM_CAPABILITY_MATRIX[selectedPlatform].schedulingMode.replace("_", " ")}</strong>
          </div>
        </div>
      )}

      {/* Tab 3: Calendar */}
      {tab === "calendar" && (
        <div className="glass rounded-2xl p-5 border border-border space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-base flex items-center gap-2"><CalendarIcon className="w-4 h-4 text-primary" /> Publishing Schedule</h2>
            <div className="inline-flex rounded-xl border border-border p-0.5 text-xs">
              <button type="button" onClick={() => setCalView("list")} className={`px-3 py-1 rounded-lg ${calView === "list" ? "bg-primary text-white" : ""}`}>List</button>
              <button type="button" onClick={() => setCalView("month")} className={`px-3 py-1 rounded-lg ${calView === "month" ? "bg-primary text-white" : ""}`}>Calendar Grid</button>
            </div>
          </div>
          <div className={calView === "month" ? "grid sm:grid-cols-2 lg:grid-cols-3 gap-3" : "space-y-2.5"}>
            {ws.publishingPosts.map((p) => (
              <div key={p.postId} className="rounded-xl border border-border bg-card/50 p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <div className="font-semibold">{p.title}</div>
                  <div className="text-[11px] text-muted-foreground flex items-center gap-2 mt-0.5">
                    <Globe className="w-3 h-3" /> {p.platform.toUpperCase()} • <Clock className="w-3 h-3" /> {p.scheduledLocalDisplay}
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-primary/15 text-primary">{p.publishState}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 4: Mock Connected Accounts */}
      {tab === "accounts" && (
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-3">
            {ws.connections.map((c) => (
              <div key={c.connectionId} className="glass rounded-2xl p-4 border border-border flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <div className="font-semibold text-sm flex items-center gap-2">
                    <Plug className="w-4 h-4 text-primary" /> {c.accountLabel}
                    <span className={`px-2 py-0.5 rounded-full text-[10px] ${c.status === "connected" ? "bg-emerald-500/15 text-emerald-400" : "bg-rose-500/15 text-rose-400"}`}>
                      {c.status}
                    </span>
                  </div>
                  <div className="text-[11px] text-muted-foreground mt-1">Scopes: {c.scopes.join(", ")} • Mock OAuth fixture</div>
                </div>
                <button type="button" onClick={() => handleToggleTokenState(c.connectionId)} className="rounded-lg border border-border px-3 py-1.5 hover:bg-accent">
                  {c.status === "connected" ? "Simulate Token Expiry" : "Reconnect Account"}
                </button>
              </div>
            ))}
          </div>
          <aside className="glass rounded-2xl p-5 border border-border space-y-3 h-fit">
            <h3 className="font-semibold text-sm flex items-center gap-2"><Lock className="w-4 h-4 text-primary" /> Connect Mock Account</h3>
            <select value={selectedPlatform} onChange={(e) => setSelectedPlatform(e.target.value as SocialPlatformId)} className="input-base w-full text-xs">
              {Object.values(SOCIAL_PLATFORM_CAPABILITY_MATRIX).map((p) => (
                <option key={p.platform} value={p.platform}>{p.displayName}</option>
              ))}
            </select>
            <input value={newAccHandle} onChange={(e) => setNewAccHandle(e.target.value)} className="input-base w-full text-xs" placeholder="@handle" />
            <button type="button" onClick={handleConnectMockAccount} className="w-full rounded-xl gradient-primary text-white py-2 text-xs font-semibold">
              Add Mock Connection
            </button>
          </aside>
        </div>
      )}

      {/* Tab 5: Platform Capability Matrix */}
      {tab === "matrix" && (
        <div className="glass rounded-2xl p-5 border border-border overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border text-left text-muted-foreground">
                <th className="py-2 pr-3">Platform</th>
                <th className="py-2 pr-3">Account Required</th>
                <th className="py-2 pr-3">Scheduling</th>
                <th className="py-2 pr-3">Comment-&gt;DM</th>
                <th className="py-2 pr-3">Analytics API</th>
                <th className="py-2">Phase 08 Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {Object.values(SOCIAL_PLATFORM_CAPABILITY_MATRIX).map((p) => (
                <tr key={p.platform}>
                  <td className="py-3 pr-3 font-semibold">{p.displayName}</td>
                  <td className="py-3 pr-3 text-muted-foreground">{p.requiredAccountType}</td>
                  <td className="py-3 pr-3">{p.schedulingMode.replace("_", " ")}</td>
                  <td className="py-3 pr-3">{p.supportsCommentToDm ? "Supported (Review)" : "No / Restricted"}</td>
                  <td className="py-3 pr-3">{p.supportsAnalyticsApi ? "Available" : "Unavailable / Restricted"}</td>
                  <td className="py-3">
                    <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 inline-flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3" /> {p.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab 6: Phase 15 Engagement Management Inbox (Human-Approved Replies Only) */}
      {tab === "inbox" && (
        <div className="glass rounded-2xl p-5 border border-border space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-semibold text-sm">Audience Engagement Inbox (Sandbox Mock Events)</h3>
              <p className="text-muted-foreground">
                Comments pass prompt-injection sanitization and deterministic keyword checks cleanly; AI never auto-publishes replies.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <input
                value={simComment}
                onChange={(e) => setSimComment(e.target.value)}
                className="input-base text-xs w-64"
                placeholder="Simulate comment with keyword..."
              />
              <button
                type="button"
                onClick={() => {
                  const res = inboxStore.ingestWebhookComment({
                    workspaceId: "ws_local",
                    eventIdempotencyKey: `evt_${Date.now()}`,
                    eventTimestampSec: Math.floor(Date.now() / 1000),
                    signatureValid: true,
                    platform: selectedPlatform,
                    commenterHandle: "@creator_viewer",
                    rawCommentText: simComment,
                    keywords: ["TOOLS", "PROMPT", "GUIDE", "PDF", "AI"],
                    approvedResourceUrl: "https://creatorflowai.prodxstore.com/use-cases",
                  });
                  if (res.accepted) {
                    setInboxItems(inboxStore.listWorkspaceInbox("ws_local"));
                    toast.success("Simulated event ingested (0 external messages sent).");
                  }
                }}
                className="rounded-xl gradient-primary text-white px-3 py-2 font-semibold"
              >
                Simulate Event
              </button>
            </div>
          </div>

          {inboxItems.length === 0 ? (
            <div className="rounded-xl border border-border/60 p-4 text-muted-foreground">
              No real customer comments recorded. Use <strong>Simulate Event</strong> above to test keyword matching and approval gates locally.
            </div>
          ) : (
            <div className="space-y-2">
              {inboxItems.map((item) => (
                <div key={item.inboxId} className="rounded-xl border border-border p-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-1 max-w-2xl">
                    <div className="font-semibold">
                      {item.platform.toUpperCase()} · {item.commenterHandle} · Keyword: {item.matchedKeyword ?? "none"} · {item.status}
                    </div>
                    <div className="text-muted-foreground">Comment: &ldquo;{item.sanitizedCommentText}&rdquo;</div>
                    <div className="text-emerald-300">Draft Reply ({item.deliveryChannel}): {item.draftReply}</div>
                  </div>
                  {item.status === "pending_review" && (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          inboxStore.reviewInboxItem({ workspaceId: "ws_local", inboxId: item.inboxId, decision: "approve" });
                          setInboxItems(inboxStore.listWorkspaceInbox("ws_local"));
                        }}
                        className="rounded-lg bg-emerald-600 text-white px-2.5 py-1 font-medium"
                      >
                        Approve Draft
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          inboxStore.reviewInboxItem({ workspaceId: "ws_local", inboxId: item.inboxId, decision: "reject" });
                          setInboxItems(inboxStore.listWorkspaceInbox("ws_local"));
                        }}
                        className="rounded-lg border border-border px-2.5 py-1 font-medium"
                      >
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
