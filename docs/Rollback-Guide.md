# Release and rollback safety

## Before release
- Record exact main commit and last verified Vercel production deployment ID/URL.
- Verify all latest required checks, dependency security gate, preview with isolated database, desktop/mobile visual checks and user authorization.
- Confirm database backups and perform restoration rehearsal into a different isolated database. Do not use real production data in public CI artifacts.
- Review schema diff. For schema changes, use a backward-compatible migration and plan forward recovery before applying it.
- Do not automatically merge or promote. Obtain explicit approval.

## Code rollback
Leave an unverified draft unmerged. For a released code regression, revert the affected commit or PR and run CI. Preserve unrelated changes. Revert package.json and package-lock.json together for dependency rollback; a vulnerable old version requires separate risk review.

## Deployment rollback
Use the verified last-good Vercel deployment only after checking compatibility with current database schema and environment configuration. Confirm login, dashboard, a synthetic exam and result retrieval. Do not blindly promote an older release if a non-backward-compatible schema has been applied. Document the incident and corrected release.

## Database rollback
Never run db:seed, db reset or db push against an existing production database as a repair. Seed scripts can delete records. For incompatible schema changes, prefer a reviewed forward repair or restore into a separate instance, reconcile data, and obtain explicit approval before any production switch. No migration or production data change has been executed by the CATPrep 2.0 review branches.

## Optional Redis
Rollback unapproved or unavailable Redis by reverting code or removing all three optional shared-limiter settings together after review; local mode is not a distributed guarantee.

## Incident escalation
For a failed submission, preserve logs without answer bodies or auth secrets, identify the current release and whether an attempt was saved, and avoid manually rewriting scores. Do not report successful recovery until checked.
