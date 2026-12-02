# CreatorFlowAI V2 — Virtual Vault Architecture

**Status:** Implemented & Unit/E2E Verified (`tests/phase07/phase07-ecosystem.test.ts`)  
**Engine:** `src/lib/production/virtual-vault.ts` + `supabase/migrations/20261202000200_phase07_vault_series_automation.sql` (`vault_collections`, `vault_resources`)

## Supported Resource Types
- `web_url`, `ai_tool`, `github_repo`, `pdf_document`, `note`, `prompt_template`, `research_brief`, `script_snippet`, `brand_reference`, `media_reference`.

## Security Controls
1. **SSRF Validation:** Every saved URL passes `assertSafeExternalMediaUrl`, blocking loopback (`127.0.0.1`, `localhost`), link-local metadata endpoints (`169.254.169.254`), non-HTTPS schemes, and RFC1918 IPv4/IPv6 ranges.
2. **Safe GitHub Repository Handling:** `parseSafeGitHubRepoUrl` parses owner/repo metadata only (`clonedLocally: false`, `executedLocally: false`). CreatorFlowAI NEVER runs `git clone` or executes untrusted repository code from saved Vault items.
3. **Prompt-Injection Filtering:** `sanitizeExternalVaultText` strips embedded instruction-override patterns and HTML `<script>` blocks before external descriptions enter downstream script generators.
4. **Content-Hash Deduplication:** `computeVaultContentHash` prevents duplicate entries for the same normalized URL/content within a user workspace.
5. **10-Resource → 10-Episode Series Workflow:** `planSeriesFromCollection` transforms any curated Vault collection into an ordered multilingual Content Series outline.
