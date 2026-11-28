# CATPrep 2.0 — baseline and implementation tracker

## Baseline
Based on integrated PR #5 commit 3afb785fb0047ae7459e60d8a05fdd88b75b113d. GitHub Actions run 46178507760 passed lint, unit tests, build, disposable database seeding and Playwright browser/API tests. PRs #1–4 also have successful CI runs. Main is not changed; the integrated PR remains the release prerequisite. The new review branch targets the integrated branch rather than deploying or merging it.

## This batch
- Bounded arithmetic parser shared by mock and PYQ calculators; no dynamic JavaScript evaluation.
- Runtime submission validation, safe handling of malformed JSON and scoped PYQ session validation.
- Atomic attempt creation and dependent updates through Prisma interactive transactions.
- Optional Idempotency-Key header, namespaced hashed attempt ID backed by existing primary key; UI retries reuse their key and synchronous submission guard. No schema change.
- Unit tests and disposable-database integration test of concurrent duplicate requests, correct score, malformed input and legitimate retakes.
- Existing UI markup preserved. New branch CI must be verified.

## Security baseline (from PR #5 dependency audit)
The report counted 21 dependency vulnerabilities (2 low, 9 moderate, 8 high, 2 critical). This is a dependency-tree count, not 21 confirmed exploitable application flaws. Report-only audit job success is not a security sign-off. Priority: Next.js (critical, audit suggests 16.4.6), NextAuth (critical, audit suggests compatible fix), KaTeX (high, audit suggests 0.19.1 outside declared range). Review postcss, sharp, uuid, nanoid and build-tool transitives including brace-expansion, browserslist, js-yaml, minimatch, esbuild. Verify registry advisories and regenerate lockfile in a network-enabled disposable environment; do not manually fabricate lockfile integrity or run a forced audit fix. Evaluate each upgrade with full CI and real workflows before release.
Knip identified @types/bcryptjs and several unused exports. Treat findings as candidates; check references and tool conventions before removing. No package removal yet.

## Remaining risks and dependencies
- Retry protection is scoped to clients sending the same key. Legacy clients and reloads with a new key are not fully covered. Persist per-attempt keys and design server session identity/versioning before claiming complete idempotency.
- Transactions provide atomicity, not all possible concurrency guarantees: analytics read/modify/write across distinct submissions needs concurrency tests and a safe isolation/locking strategy.
- Distributed limiter requires shared infrastructure/configuration approval; current process-local limiter remains.
- Server-authoritative deadlines, autosave recovery/version conflicts, full navigation and scoring audit remain.
- Question authenticity and content rights require independently verified source material. Existing synthetic questions must not be presented as authentic CAT questions.
- Lighthouse, query timing and bundle measurements require a runnable isolated environment; no invented benchmark.
- Dashboard/admin refactor, further input validation, role review, observability, migration and rollback exercises, API/ER diagrams and expanded interview guide remain.

## Acceptance and rollback
Run full CI on the new head; inspect unit/API/browser results, review changed files and preview with isolated data. Do not merge if tests fail. No production writes or migration are required in this batch. Roll back by reverting this batch or leaving the draft unmerged; existing application and data schema are unchanged. Do not deploy without explicit approval.
