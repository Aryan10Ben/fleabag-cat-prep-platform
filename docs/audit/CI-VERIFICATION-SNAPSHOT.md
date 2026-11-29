# CI verification snapshot — 2026-11-29

Verified PR #22 head: `5e693aee1485d2bedcd270873c81e25856a03247`. This is an immutable evidence snapshot for the earlier head; later commits require independent verification.

## Release checks

- [PR CI run 46242267369](https://github.com/Aryan10Ben/fleabag-cat-prep-platform/actions/runs/46242267369): success. 45 unit tests passed, 0 failed; 14 browser/API tests passed; explicit TypeScript, lint, build and mandatory security gate succeeded.
- [Push CI run 46242262725](https://github.com/Aryan10Ben/fleabag-cat-prep-platform/actions/runs/46242262725): success.
- [Vercel verifier run 46242267377](https://github.com/Aryan10Ben/fleabag-cat-prep-platform/actions/runs/46242267377): exact PR SHA and project status verified success.
- [History audit run 46242267374](https://github.com/Aryan10Ben/fleabag-cat-prep-platform/actions/runs/46242267374): success, artifact 15302382691 (retention-limited; rerun workflow for fresh metadata). All seven check runs and native Vercel status subsequently succeeded.

## Historical audit (not a certification of old code)

Main head `631a0fbce96f9a2ee57f4cce46099b78f36f0ba6`: 110 commits; 117 recorded Actions runs at audit time. Check-runs plus commit-status classification: 81 commits reported a failure, 24 all reported checks successful, 5 no recorded checks. This differs from the earlier Actions-only count because external statuses and check contexts are included. All PR #1–21 heads were reported successful. PR #22 was still in flight during the snapshot and subsequently passed. Branch listing returned 23 branches; main and all listed branches were marked protected=false. Detailed protection endpoint was denied (403); settings enforcement not verified.

Historical red indicators are retained intentionally. The current main's failed redundant Vercel CLI job (run 46185945091) had an invalid token; native Git deployment succeeded. The replacement verifies real deployment status instead of initiating a duplicate deployment. Old failures remain evidence and are not individually rerun or overwritten. This change extends the automated audit to all reachable branch and closed-PR histories and records individual check conclusions, workflow outcomes and branch heads.

No production database changes, credential changes or merge made for this PR. No new production deployment initiated. Remaining: verify latest head, explicitly approve merge, verify production status after merge; configure branch protection and deployment gates through authorized settings if desired.
