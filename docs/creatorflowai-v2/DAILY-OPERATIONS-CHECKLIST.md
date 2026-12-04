# CreatorFlowAI V2 — Daily Operations Checklist

1. **Open Screen 25 (`/admin`) -> Infrastructure & Cost Tabs:** Verify zero unacknowledged `critical` alerts in Alert Deduplicator / `ops_alert_events`.
2. **Check Provider Circuit Breakers:** Confirm OpenRouter, fal.ai (`FAL_KEY`), and Razorpay webhooks show healthy `2xx` status without `401` / `404` / `429` spikes.
3. **Check Render Worker Queue Health:** Confirm `oldestQueuedAgeSec < 90s` and zero `offline` or `degraded` worker nodes holding stale active leases.
4. **Verify Wallet Reconciliation:** Confirm `unreconciled` `usage_metering_records` = `0` older than 24h and zero negative wallet anomalies.
5. **Review Pending Approval Queues:** Check customer support tickets (`/help`) and any human-in-the-loop marketing/publish approvals awaiting owner sign-off.
