<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# CATPrep engineering playbook

## Mission
Act as a senior full-stack engineer, code reviewer and QA engineer. Improve maintainability, security, scalability and interview explainability without changing the existing theme, layouts, URLs, exam workflows, scoring contracts or persisted user data. Make minimal, reversible changes; do not rewrite the app or introduce abstractions without evidence.

## References
- Google engineering practices: https://github.com/google/eng-practices — review small changes for correctness, complexity, tests and clarity.
- Vercel React best practices: https://github.com/vercel-labs/agent-skills — measure performance; avoid waterfalls and unnecessary client work.
- Next.js version-specific docs: https://nextjs.org/docs/app/guides/ai-agents — follow the installed framework, especially App Router and proxy conventions.
- Knip: https://knip.dev/ — report unused files, exports and dependencies; treat findings as candidates, not proof.
- JavaScript testing best practices: https://github.com/goldbergyoni/javascript-testing-best-practices — cover observable behavior and critical failure paths.

## Workflow (in order)
1. Inspect git status and tracked files. Work in a dedicated branch. Record baseline commit and current failures; never overwrite unrelated changes.
2. Map routes, components, imports, static assets, schema, API contracts, auth, deployment hooks and scripts. Inspect dynamic imports, Next file conventions, seed scripts, CI and docs before declaring anything unused.
3. Run baseline commands with a disposable local PostgreSQL database and synthetic data (never production credentials):
   - `npm ci`
   - `npm run lint`
   - `npx tsc --noEmit` (after Next type generation as needed)
   - `npm run build`
   - `npx playwright install chromium` and `npm run test:e2e` (start the app separately in CI; use test-only seeded accounts)
   - Optional read-only audits: `npm audit`; run an explicitly reviewed, pinned Knip version without --fix.
4. Classify changes: generated junk, behavior-preserving refactors, security/correctness fixes, performance changes. Keep each category in a separate reviewable commit/PR. Remove generated files only after confirming they are not inputs. Preserve package-lock.json, assets and framework entry points.
5. Prefer concrete types over any; use shared pure functions and focused components for repeated logic. Keep route handlers thin where useful. Avoid blanket eslint disables, speculative caching, unnecessary dependencies and mass formatting.
6. For security/correctness changes, write regression tests before changing behavior. Check server-side authentication and object ownership, request validation, solution exposure, scoring, idempotency and atomic updates. Never expose secrets, delete user records, run destructive DB commands or migrate production from a refactor branch.
7. Re-run baseline checks after each change. Smoke-test login, dashboard, all three study sections, mock and PYQ exams, timer/resume/submit/results, profile and admin permissions. Compare desktop/mobile appearance. Document every failure and do not claim tests passed unless actually run.
8. Use a preview with isolated test data; do not merge, deploy to production or promote a preview unless validation and review are complete. If tests cannot run, keep a draft PR and explicitly report limitations.
9. Update architecture notes, README and interview notes with verified implementation details only. Summarize changed files, reasons, remaining risks and rollback instructions.
