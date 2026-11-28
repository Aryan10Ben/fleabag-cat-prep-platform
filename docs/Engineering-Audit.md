# Engineering audit and interview notes

## Scope
Baseline: e5b38cb03feb22f60dd5eb62dc69992b52eceb8d. Inventory: 137 tracked files, including 87 under src and 27 API route handlers. This is a static inventory and targeted source review, not a complete line-by-line audit. Local checkout/build was blocked by unavailable GitHub DNS; no build or tests were executed in the review environment.

## Phase 1 — housekeeping
Remove lint_output.txt (generated historical ESLint output containing local filesystem paths) and test-results/.last-run.json (generated Playwright metadata). Ignore their regenerated output. Retain screenshots, public assets, framework convention files, deployment scripts, seed data, package-lock.json, documentation and CLAUDE.md (points to AGENTS.md). No runtime code is changed in this phase.

## Prioritized follow-up
| Priority | Evidence | Suggested change and gate |
| --- | --- | --- |
| P0 | src/app/api/attempts/[attemptId]/route.ts and src/app/api/pyq/analysis/[attemptId]/route.ts use attempt ID without checking session/ownership; PYQ includes name and email | Require auth, scope lookup to user ID, avoid unnecessary personal data. Test anonymous, owner and other user against both routes. |
| P0 | src/lib/pyq/scoring.ts uses substring matching for TITA, including empty expected values | Define exact normalized accepted answers; test partial, empty and valid inputs. Keep scoring fix separate from refactoring. |
| P0/P1 | src/app/api/questions/route.ts and src/app/api/pyq/papers/[paperId]/route.ts return complete questions and options, including correctness | Separate exam DTO from practice/review DTO; protect exam integrity without breaking practice feedback or results. Test all consumers. |
| P1 | .github/workflows/ci.yml runs lint and build but not E2E; tests require a demo account; playwright.config.ts expects a server in CI | Provision isolated test database, seed test fixtures, start server, run Playwright and scoring tests. Never use production data. |
| P1 | Production deployment workflow independently triggers on main pushes | Gate production rollout on green checks and branch protection; verify Git integration and preview environment first. |
| P1 | src/lib/rate-limit.ts uses a process-local Map | Use shared atomic rate limiting when scale requires it; test across instances and avoid changing infrastructure in housekeeping PR. |
| P1 | src/app/api/user/progress/route.ts (480 lines) performs many reads and also initializes data in GET | Measure query counts/latency; split read and initialization responsibilities; select needed fields; test existing progress and daily goals. |
| P1 | Submission route handlers (286 and 267 lines) | Review transactions, duplicate submits and analytics consistency; characterize behavior first, then extract shared pure logic. |
| P2 | TestSimulator.tsx (723 lines), CatPyqExam.tsx (595), dashboard/page.tsx (561), admin/upload/page.tsx (609) | Extract focused components/hooks incrementally. Keep timer, answer state, routes, classes and appearance identical. |
| P2 | Quant, LRDI, VARC pages repeat fetch/progress structure and use any | Share typed data loading/progress logic, preserve section-specific UI. Extend src/types/api.ts based on actual response shapes. |
| P2 | scripts/prepare-prisma.js rewrites schema provider on install; README links and metadata use different hostnames | Verify intended deployment and DB configuration before changing; do not mutate production database. |
| P2 | Historical lint warnings and downgraded rules in eslint.config.mjs | Run fresh lint; fix unused imports and types in small batches. Run framework-aware Knip in report-only mode; no bulk deletions. |

## Interview architecture
Next.js App Router serves pages and route handlers in one project. React client components manage interactive exam state. NextAuth credentials authentication uses bcrypt password verification and JWT sessions. API handlers use Prisma to communicate with PostgreSQL. Exam answers are evaluated on the server, attempts and analytics are persisted, and result pages retrieve them. PYQ supports a persisted exam session and section timing. Admin routes have role checks via proxy and handler helpers; do not claim all object-level authorization is complete until the follow-up is fixed. CI runs lint/build; Playwright browser tests exist but are not yet wired into CI.

Explain why the modular monolith is appropriate: simple deployment, shared types, and fewer services to operate. Scale the actual bottlenecks (query payloads, indexing, shared rate limiting, background work if needed) instead of introducing microservices prematurely. Percentiles are estimates, not official CAT percentile predictions.

## Verification and rollout
Review the diff. On an isolated local database, run npm ci, lint, TypeScript checks, build, and Playwright against a seeded test server. Smoke-test login, dashboard, practice, section tests, mock/PYQ start-resume-submit-results, progress, profile, admin permissions, and mobile layouts. Check preview before merge. No deployment or production data changes are authorized by this audit. Revert individual commits if needed; main remains unchanged.
