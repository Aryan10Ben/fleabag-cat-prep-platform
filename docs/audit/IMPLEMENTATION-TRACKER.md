# CATPrep 2.0 — cumulative release review

This draft aggregates PR #5 and stacked PRs #6–20; PRs #1–4 were incorporated into #5. Main baseline: e5b38cb03feb22f60dd5eb62dc69992b52eceb8d. No production deployment, database migration, seed or record edit has been made. The aggregate release review does not authorize merge.

## Verified completed batches
- PR #5: repository cleanup, scoped result ownership, PYQ grading, typed study progress, exam answer projection.
- PR #6: safe arithmetic, input validation, atomic submission writes, retry keys.
- PR #7: elapsed PYQ timing, stable autosave and checkpoint shape validation.
- PR #8: role recheck and bounded API inputs.
- PR #9: registry-generated dependency upgrade, audit from 21 findings to zero, mandatory high/critical gate.
- PR #10: safe math rendering, validated atomic bulk upload, structural question audit.
- PR #11: optional shared limiter; still unconfigured.
- PR #12: architecture/ER/API/rollback/testing docs and 50 interview questions.
- PR #13: corrected Quant fixture formulas and numeric keys.
- PR #14: typed dashboard, database aggregation, concurrent progress initialization.
- PR #15: desktop/mobile catalog regression tests and successful isolated performance workflow.
- PR #16: import CSV parser, read-only preview, atomic PYQ import and history safeguards.
- PR #17: tab-local PYQ checkpoint, expected revision, session generation retry identity.
- PR #18: answerable verbal/reasoning fixtures. CI audit reports 5,088 questions, zero structural answer-key flags (previously 390), 1,146 duplicate-text candidates (previously 4,698), 361 duplicate groups (previously 354). The number of groups increased while the number of candidate records declined. No production database audit.

## Implemented but release verification pending
- PR #19: local-only seed guard, privacy-safe selected route telemetry, expanded API recovery and admin import integration tests, benchmark report.
- PR #20: ordinary mock local checkpoints, elapsed-time recovery, protected exam/historical question edits, PYQ concurrent retry edge case.
- Aggregate review: desktop/mobile real browser mock and PYQ answer recovery and scoring test. Verify exact latest commit and all checks, including new browser coverage. No automatic merge.

## Actual measurements
See ../Performance-Benchmark.md and CI 46181927033. Progress API median desktop 187→78ms and mobile 165→64ms. Desktop dashboard readiness 1983→1927ms; mobile 1939→2012ms. Public mobile login Lighthouse 97→94; no universal speedup claim. Compare with controlled repeat samples and authenticated Lighthouse if needed.

## Release blockers and explicitly outstanding acceptance criteria
- No authentic CAT source corpus or reproduction-rights confirmation. Existing production question data needs reviewed non-destructive, versioned migration; do not reseed. Synthetic fixtures remain repetitive, elementary and not fully topic/difficulty-specific. Structural audit does not establish mathematical or pedagogical correctness for all questions. Legacy descriptive mock answer scoring remains imperfect.
- Shared Redis requires approved provider, secrets and real integration/load test; no infrastructure provisioned. Production monitoring external alerting requires approval. Local structured logging alone is not a deployed monitoring service.
- Full offline-first loading, cross-device resume, robust conflict resolution, server-authoritative deadlines, mock active-session identity and distinct concurrent analytics updates remain unresolved. New local checkpoints are tab-local.
- Additional API/admin validation, fine-grained question editing/versioning, rollback fault-injection and full UI/visual regression coverage remain. Protected linked questions cannot be edited or deleted through existing admin endpoint; replacement/versioning is necessary.
- Full admin page refactor, verified dead dependency cleanup, comprehensive performance profiling (query plans, high volume, authenticated Lighthouse, cold/warm repeats, field INP) and final screenshots/visual signoff remain.
- Backups/restore rehearsal, production and preview environment isolation, actual production monitoring, and deployment gate approval are required before release. Do not merge before current CI and preview verification, user approval, and security/content risk review.

## Rollback
Leave draft unmerged; revert focused commit(s) if necessary. No database schema changes in these batches. Never use destructive seed as production recovery. Preserve existing deployment and data. See ../Rollback-Guide.md.
