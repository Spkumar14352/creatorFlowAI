# CreatorFlowAI V2 — Cost & Risk Register (Phase 07 Update)

**Actual Spend Across Phases 01–07:** **`INR 0 / $0`**

| ID | Category | Severity | Phase 07 Status | Description & Mitigation |
|---|---|---|---|---|
| R-08 | Host Storage / Memory | **Local Blocker (Open)** | **Mitigated via sequential builds** | `C:` has `0–0.25 GiB` free; avoid parallel builds and write test artifacts only to `D:`. |
| R-11 | Supabase Env | **Key Needed Locally** | **Additive Draft Ready** | `SUPABASE_SERVICE_ROLE_KEY` remains absent locally; Phase 07 migration (`20261202000200_phase07_vault_series_automation.sql`) is RLS-enforced draft only. |
| R-12 | Virtual Vault SSRF / Repo Exec | **Mitigated in Code** | **Enforced & Tested** | `assertSafeExternalMediaUrl` blocks internal/metadata IPs; GitHub URLs inspect metadata only (`clonedLocally: false`, `executedLocally: false`); `sanitizeExternalVaultText` strips prompt injection. |
| R-13 | Series Automation Overspend / Stale Publish | **Mitigated in Code** | **Enforced & Tested** | Server-style credit ceilings auto-pause series (`paused_budget`); Human Approval Center invalidates stale approvals (`invalidated_by_edit`) whenever scripts/renders change. |
| R-14 | Comment DM Policy / Spam | **Mitigated in Code** | **Mock Sandbox (`0` external calls)** | Idempotency keys, hourly rate limits, cooldowns, opt-outs, and YouTube `public_reply_only` capability guard strictly enforced. |
| R-15 | AI Agent Privilege Escalation | **Mitigated in Code** | **Enforced & Tested** | `FORBIDDEN_AGENT_PRIVILEGES` blocks `service_role`, `self_approve_publish`, `bypass_plan_gate`, `direct_billing_write`, `arbitrary_shell_exec`. |
