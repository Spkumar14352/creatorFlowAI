# CreatorFlowAI V2 — Weekly Maintenance Checklist

1. **Dry-Run Storage Lifecycle Review:** Run cleanup analyzer in Screen 25 -> `Storage Lifecycle` tab to inspect orphaned `failed_temp` (`>2d`) and unreferenced `intermediate_render` (`>7d`) bytes before authorizing any manual storage prune. Verify zero `customer_upload` or `final_output` assets appear in cleanup candidates.
2. **Provider Pricing & Slug Audit:** Verify OpenRouter model slugs (replacing any retired slugs like `google/gemini-2.5-flash`) and fal.ai pricing rates inside `PROVIDER_PRICING_DISCREPANCY_REGISTER`.
3. **Database Backup & Index Health:** Verify automated Supabase PITR / `pg_dump` backups completed cleanly; check slow query stats across `generation_jobs` and `credit_ledger`.
4. **Dependency Security Audit:** Run `npm audit --omit=dev` and review Renovate/Dependabot alerts without auto-upgrading breaking major versions blindly.
5. **Staging End-to-End Smoke:** Re-run `node scripts/run-phase18-tests.mjs` and Playwright verification on preview build before promoting any branch release.
