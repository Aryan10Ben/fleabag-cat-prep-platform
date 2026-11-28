# Security audit

P0 dependency findings: original audit 21, candidate npm-generated audit zero; upgraded dependency branch completed CI. See DEPENDENCY-AUDIT.md. App-level security is separate: result authorization and exam response projection were added in PRs #2/#5; atomic writes, runtime exam validation and key-based retries in #6; current-role checks and progress field allowlist in #8; question HTML escaping and validated bulk uploads in #10; optional shared rate limiting in #11. Later changes require latest branch CI verification.

Open: shared question-bank lookup, draft paper visibility, remaining admin request validation and historic question versioning, server-authoritative deadlines, cross-tab and refresh retry semantics, analytics concurrency, real Redis integration, trusted proxy IP policy, monitoring and production preview verification. No secret or production record was accessed or changed. Audit count is a snapshot, not a guarantee of security.
