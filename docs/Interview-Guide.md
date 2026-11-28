# CATPrep — 50 technical interview questions

This guide describes the reviewed CATPrep 2.0 branch chain. Some changes are still under CI review and none are assumed to be deployed. Explain only what you can demonstrate. The seeded papers are synthetic; percentile estimates are heuristic.

## Frontend and React (8)

### 1. How do you manage state?

**Spoken answer:** Local React state handles view and exam state; NextAuth provides authentication context.

**Technical explanation:** The simulators hold answer maps, section timers and navigation state. PYQ also saves checkpoints through a server route; there is no Redux dependency.

**Code:** `src/components/TestSimulator.tsx`, `src/components/pyq/CatPyqExam.tsx`

**Follow-up:** When would global state be justified?

### 2. Why use custom hooks?

**Spoken answer:** I centralize shared study progress logic in useStudyProgress.

**Technical explanation:** The hook fetches topics, computes checkbox completion and handles optimistic updates; each page retains its own presentation.

**Code:** `src/hooks/useStudyProgress.ts`

**Follow-up:** How would you test simultaneous checkbox changes?

### 3. How do optimistic updates work?

**Spoken answer:** Update the UI immediately, then reconcile with the API.

**Technical explanation:** A failed request restores previous progress; concurrent updates still need additional testing.

**Code:** `src/hooks/useStudyProgress.ts`

**Follow-up:** How could request sequence numbers prevent stale rollback?

### 4. Why extract question components?

**Spoken answer:** Separate rendering from exam orchestration.

**Technical explanation:** QuestionPanel and QuestionBody preserve markup and expose typed props while parent simulators manage state and submission.

**Code:** `src/components/exam/QuestionPanel.tsx`, `src/components/pyq/QuestionBody.tsx`

**Follow-up:** What makes a component boundary useful?

### 5. What causes the PYQ timer bug?

**Spoken answer:** A timer effect that depends on changing render data can repeatedly reset.

**Technical explanation:** The new branch uses monotonic elapsed time and stable section dependencies; it avoids counting callbacks as actual seconds. Refresh/server deadlines remain limitations.

**Code:** `src/components/pyq/CatPyqExam.tsx`

**Follow-up:** How would you handle background tabs and reloads?

### 6. How does autosave work?

**Spoken answer:** Save the latest answer and timer checkpoint periodically.

**Technical explanation:** A stable interval reads the latest checkpoint, prevents overlapping same-tab requests and retries on future ticks. The database stores the checkpoint JSON.

**Code:** `src/components/pyq/CatPyqExam.tsx`, `src/app/api/pyq/session/[sessionId]/route.ts`

**Follow-up:** How would cross-tab versioning improve it?

### 7. How do you render mathematical questions safely?

**Spoken answer:** Escape normal text and send only math fragments to KaTeX.

**Technical explanation:** The question-safety branch renders with trust disabled and bounded expansion; plain authored HTML is escaped. Full browser validation is required.

**Code:** `src/lib/math-content.ts`, `src/components/pyq/MathRenderer.tsx`

**Follow-up:** Why is raw dangerouslySetInnerHTML risky?

### 8. How does the question palette work?

**Spoken answer:** Status derives from visited, selected answer and review flags.

**Technical explanation:** The simulator uses answer state and current question index to choose visual state, rather than separately persisting CSS labels.

**Code:** `src/components/pyq/CatPyqExam.tsx`, `src/components/TestSimulator.tsx`

**Follow-up:** How would you test the state transitions?

## Next.js architecture (7)

### 9. Why Next.js instead of a standalone React SPA?

**Spoken answer:** It combines routing, UI and server-side API handlers in one deployable application.

**Technical explanation:** App Router provides file-based routes; keeping APIs in the same repository avoids an unnecessary separate server for this scale.

**Code:** `src/app`, `package.json`

**Follow-up:** When might a separate backend make sense?

### 10. What is the App Router?

**Spoken answer:** Routes are defined by folders and special files such as page.tsx and route.ts.

**Technical explanation:** Dynamic segments such as [testId] map to route parameters. API handlers return NextResponse JSON.

**Code:** `src/app/api/tests/[testId]/submit/route.ts`

**Follow-up:** How do dynamic route params work in this version?

### 11. Where does code execute?

**Spoken answer:** Client components manage interactivity; route handlers execute server-side.

**Technical explanation:** Components marked use client can use hooks. Prisma and credential verification belong on the server and must not be bundled into the client.

**Code:** `src/components/TestSimulator.tsx`, `src/lib/prisma.ts`

**Follow-up:** Why are server-only environment variables important?

### 12. How is navigation handled?

**Spoken answer:** Next.js route navigation connects the exam to its result page.

**Technical explanation:** After a successful submission, router.push navigates using the server-created attempt ID. The result API separately verifies ownership.

**Code:** `src/components/TestSimulator.tsx`, `src/app/api/attempts/[attemptId]/route.ts`

**Follow-up:** Why must result URLs not act as authorization?

### 13. What does the proxy do?

**Spoken answer:** It protects admin paths using authentication tokens.

**Technical explanation:** The proxy offers an early access barrier; route-level requireAdmin verifies current database role on the API safeguard branch. It is not sufficient to trust the proxy alone.

**Code:** `src/proxy.ts`, `src/lib/auth-utils.ts`

**Follow-up:** What happens after an admin role is revoked?

### 14. How do you avoid leaking secrets?

**Spoken answer:** Keep database and auth credentials on the server.

**Technical explanation:** Prisma is accessed only by server code; never prefix secrets with NEXT_PUBLIC_. Environment variables are documented without values.

**Code:** `src/lib/prisma.ts`, `.env.example`

**Follow-up:** How should preview and production environments differ?

### 15. How do you handle framework updates?

**Spoken answer:** Pin compatible versions and verify a real generated lockfile with CI.

**Technical explanation:** The dependency branch upgrades Next.js and eslint-config-next together and uses npm audit and full regression checks rather than a forced blind upgrade.

**Code:** `package.json`, `package-lock.json`, `docs/audit/DEPENDENCY-AUDIT.md`

**Follow-up:** Why must the framework lint configuration track the framework version?

## Backend and APIs (8)

### 16. Describe the exam submission request.

**Spoken answer:** The browser sends answers; the server determines the score.

**Technical explanation:** Handlers authenticate, validate shape, load authoritative question options, score answers, then persist the attempt. The client does not supply the final score.

**Code:** `src/app/api/tests/[testId]/submit/route.ts`, `src/app/api/pyq/papers/[paperId]/submit/route.ts`

**Follow-up:** How do you reject an answer for a different question?

### 17. Why runtime validation if TypeScript exists?

**Spoken answer:** Types are erased at runtime, so incoming JSON remains untrusted.

**Technical explanation:** The exam parsers validate shapes, duplicate IDs, flags and numerical bounds before scoring; progress validators whitelist mutable fields.

**Code:** `src/lib/exam-validation.ts`, `src/lib/request-validation.ts`

**Follow-up:** Would a schema library improve this?

### 18. What is the purpose of HTTP 400, 401, 403 and 404?

**Spoken answer:** They distinguish malformed input, missing authentication, insufficient permissions and unavailable resources.

**Technical explanation:** Result handlers return 404 for a missing or foreign attempt to avoid unnecessary object-existence disclosure.

**Code:** `src/lib/auth-utils.ts`, `src/app/api/attempts/[attemptId]/route.ts`

**Follow-up:** When should a server return 409?

### 19. How are exam payloads different from practice payloads?

**Spoken answer:** Exam responses hide answer keys; practice responses include feedback.

**Technical explanation:** toExamQuestion removes solution and isCorrect flags, and removes TITA answer options. Shared question banks still permit lookup elsewhere.

**Code:** `src/lib/exam-question.ts`, `src/app/api/questions/route.ts`

**Follow-up:** How would you isolate a high-stakes question bank?

### 20. How does idempotency work?

**Spoken answer:** Retries reuse a submission key to return the same attempt.

**Technical explanation:** A server hash namespaces the client key by user and exam; the existing Attempt primary key provides uniqueness. New keys permit retakes; refresh persistence remains incomplete.

**Code:** `src/lib/submission-key.ts`, `src/app/api/tests/[testId]/submit/route.ts`

**Follow-up:** What if the same key carries different answers?

### 21. Why validate question-query limits?

**Spoken answer:** To bound the amount of database and response work per request.

**Technical explanation:** The safeguard branch rejects non-integer or out-of-range limits, retaining the 100-question practice request.

**Code:** `src/lib/request-validation.ts`, `src/app/api/questions/route.ts`

**Follow-up:** When should you use cursor pagination?

### 22. How does administrative bulk upload work?

**Spoken answer:** Validate all rows before writing them in a transaction.

**Technical explanation:** The question-safety branch checks MCQ shape and answer-key cardinality, bounds batch size and wraps writes atomically. Legacy TITA keys still require review.

**Code:** `src/lib/question-import-validation.ts`, `src/app/api/admin/upload/route.ts`

**Follow-up:** How do you handle duplicate questions safely?

### 23. Is the similar-question generator an LLM?

**Spoken answer:** No, the current implementation is rule-based.

**Technical explanation:** It detects topic keywords and selects hard-coded question templates, then stores generated questions. It is not a trained generative model.

**Code:** `src/app/api/admin/generate/route.ts`

**Follow-up:** How could a validated LLM workflow improve it?

## PostgreSQL and Prisma (8)

### 24. Why PostgreSQL?

**Spoken answer:** The application has relational data and needs integrity and transactions.

**Technical explanation:** Users, questions, test mappings and attempts have structured relationships. PostgreSQL supports atomic writes and constraints.

**Code:** `prisma/schema.prisma`

**Follow-up:** Why not a document database?

### 25. How does Prisma help?

**Spoken answer:** It provides a generated typed client and relationship-aware queries.

**Technical explanation:** The schema defines models and relations. It reduces manual SQL for common operations but does not replace query profiling.

**Code:** `src/lib/prisma.ts`, `prisma/schema.prisma`

**Follow-up:** When would raw SQL be appropriate?

### 26. How are many-to-many tests and questions represented?

**Spoken answer:** Through explicit TestQuestion and CatPyqQuestion link models.

**Technical explanation:** Link rows store question order and, for PYQ, optional set grouping. A question can belong to multiple tests.

**Code:** `prisma/schema.prisma`

**Follow-up:** Why use an explicit join table?

### 27. What unique constraints exist?

**Spoken answer:** Several constraints enforce business identity.

**Technical explanation:** User email, paper year/slot, paper section, section/question, user/paper session, user/subtopic progress and user/date goals are unique. Attempt IDs are primary keys.

**Code:** `prisma/schema.prisma`

**Follow-up:** Why is an application check alone insufficient for uniqueness?

### 28. How do transactions protect submissions?

**Spoken answer:** The attempt and related progress or analytics writes succeed or fail together.

**Technical explanation:** The reliability branch uses an interactive Prisma transaction. This addresses partial writes, but distinct concurrent analytics updates need further isolation tests.

**Code:** `src/app/api/tests/[testId]/submit/route.ts`, `src/app/api/pyq/papers/[paperId]/submit/route.ts`

**Follow-up:** What is transaction isolation?

### 29. What is the database design limitation for history?

**Spoken answer:** AttemptAnswer stores question and selected option IDs as strings rather than direct foreign-key relations.

**Technical explanation:** Historical grading is stored, but deleting or editing source questions can change displayed explanations or option lookup. Versioned snapshots would address this.

**Code:** `prisma/schema.prisma`

**Follow-up:** How would you preserve immutable answer keys?

### 30. How do you manage serverless database connections?

**Spoken answer:** Use a shared Prisma client per process and a managed pooled connection.

**Technical explanation:** The client singleton avoids repeated instances in development. A pooled DATABASE_URL is appropriate for serverless; migration/direct connections are separate.

**Code:** `src/lib/prisma.ts`, `scripts/prepare-prisma.js`

**Follow-up:** How would you diagnose pool exhaustion?

### 31. How do you migrate safely?

**Spoken answer:** Use backward-compatible migrations tested against disposable data before release.

**Technical explanation:** Current schema setup uses db push locally; production needs reviewed migrations, backup and recovery. Destructive seed scripts are never a production update strategy.

**Code:** `prisma/schema.prisma`, `docs/Rollback-Guide.md`

**Follow-up:** What is expand-and-contract migration?

## Authentication and security (6)

### 32. How does login work?

**Spoken answer:** NextAuth verifies email/password against bcrypt hashes and creates a JWT session.

**Technical explanation:** The credentials provider reads the user and compares the password; callbacks populate identity and role.

**Code:** `src/lib/auth.ts`

**Follow-up:** Why hash passwords rather than encrypt them?

### 33. Authentication vs authorization?

**Spoken answer:** Authentication establishes identity; authorization establishes allowed actions.

**Technical explanation:** requireAuth returns the authenticated user ID. requireAdmin checks role, and attempt queries include owner ID.

**Code:** `src/lib/auth-utils.ts`, `src/app/api/attempts/[attemptId]/route.ts`

**Follow-up:** What is broken object-level authorization?

### 34. Why recheck the admin role in the database?

**Spoken answer:** JWT claims can remain valid after the underlying role changes.

**Technical explanation:** API safeguards verify the current role in addition to token role, so an outdated admin claim does not authorize a sensitive operation.

**Code:** `src/lib/auth-utils.ts`

**Follow-up:** What performance trade-off does this introduce?

### 35. How does distributed rate limiting work?

**Spoken answer:** A configured shared Redis adapter atomically increments a key and sets its expiry.

**Technical explanation:** The branch supports HTTPS REST EVAL, hashed identifiers and explicit outage behavior. Without configuration it is still local; real service verification remains pending.

**Code:** `src/lib/rate-limit.ts`, `docs/decisions/0001-shared-rate-limiting.md`

**Follow-up:** What happens if Redis is unavailable?

### 36. How did you handle dependency vulnerabilities?

**Spoken answer:** Generate a compatible lockfile, audit it and test the application.

**Technical explanation:** The registry candidate went from 21 findings to zero; the upgrade branch passed CI. A clean audit is not proof of absence of app-level bugs.

**Code:** `docs/audit/DEPENDENCY-AUDIT.md`, `package-lock.json`

**Follow-up:** What distinguishes a transitive advisory from an exploitable app flaw?

### 37. How do you prevent stored XSS in question content?

**Spoken answer:** Treat ordinary question text as untrusted and escape it.

**Technical explanation:** The math-content helper emits escaped text and uses KaTeX for explicit formula fragments. It avoids raw imported HTML and limits formula expansion.

**Code:** `src/lib/math-content.ts`

**Follow-up:** How would you handle legitimate rich text?

## Performance and scalability (5)

### 38. What query optimization was implemented?

**Spoken answer:** Fetch only needed category metadata and index it in a Map.

**Technical explanation:** The progress API avoids repeated scans of all questions for each correct ID. Expected lookup work changes from O(N*K) to O(N+K); real latency requires measurement.

**Code:** `src/app/api/user/progress/route.ts`

**Follow-up:** What is the difference between algorithmic complexity and database latency?

### 39. How would you find slow database queries?

**Spoken answer:** Measure query duration and use EXPLAIN ANALYZE in an isolated database.

**Technical explanation:** Check actual row counts, joins, index use, payload sizes and query frequency; add indexes only with evidence.

**Code:** `prisma/schema.prisma`, `src/app/api/user/progress/route.ts`

**Follow-up:** How can an index increase write cost?

### 40. What frontend metrics matter?

**Spoken answer:** LCP, CLS and TBT in lab tests; INP in field data.

**Technical explanation:** Measure representative routes, device/network settings and multiple runs before optimizing. No benchmark numbers are claimed until measured.

**Code:** `docs/audit/PERFORMANCE-BASELINE.md`

**Follow-up:** Why is a single Lighthouse run insufficient?

### 41. How can React re-renders be reduced?

**Spoken answer:** Profile first and stabilize expensive derived data and effects where useful.

**Technical explanation:** The PYQ branch memoizes section questions and stabilizes save/timer effects; this fixes effect lifecycle problems, not a claimed percentage speed gain.

**Code:** `src/components/pyq/CatPyqExam.tsx`

**Follow-up:** When can memoization make things worse?

### 42. How would you scale this architecture?

**Spoken answer:** Start with measured database and serverless bottlenecks rather than microservices.

**Technical explanation:** Use pooled connections, pagination, shared rate limiting and safe caching of public metadata. Never cache private results across users.

**Code:** `src/lib/prisma.ts`, `src/lib/rate-limit.ts`

**Follow-up:** When would queue workers be justified?

## Testing and CI/CD (5)

### 43. What is your testing strategy?

**Spoken answer:** Unit tests for pure logic, isolated database integration and browser tests.

**Technical explanation:** Node test via tsx covers scoring, parser and validation; Playwright covers user workflows and API ownership/duplicate submissions.

**Code:** `tests`, `e2e/attempt-ownership.spec.ts`, `.github/workflows/ci.yml`

**Follow-up:** What would you add for transaction rollback?

### 44. How do you test idempotency?

**Spoken answer:** Send simultaneous requests with identical keys, then verify a genuine retake.

**Technical explanation:** The API fixture test checks both responses refer to one attempt, score is correct, and a different key creates another attempt.

**Code:** `e2e/attempt-ownership.spec.ts`

**Follow-up:** How do you test partial failure after an attempt insert?

### 45. How do you isolate test data?

**Spoken answer:** Use a dedicated PostgreSQL CI service and test-only fixtures.

**Technical explanation:** The workflow seeds only a disposable database; integration tests guard against running with arbitrary URLs. No production data or credentials are required.

**Code:** `.github/workflows/ci.yml`, `e2e/attempt-ownership.spec.ts`

**Follow-up:** Why should seed scripts never run on existing production databases?

### 46. What does CI verify?

**Spoken answer:** Install, lint, unit tests, production build, seeded browser/API tests and dependency checks.

**Technical explanation:** The security branch turns the high/critical audit into a mandatory gate. Green CI is not a full production or visual validation guarantee.

**Code:** `.github/workflows/ci.yml`

**Follow-up:** What is the difference between CI and deployment?

### 47. What is your rollback strategy?

**Spoken answer:** Keep review branches and a known-good deployment; revert small commits.

**Technical explanation:** Database compatibility matters when restoring application code. No schema migrations or production writes were made by these branches.

**Code:** `docs/Rollback-Guide.md`, `docs/Deployment.md`

**Follow-up:** How would you handle an irreversible data migration?

## Project decisions and trade-offs (3)

### 48. Why a modular monolith?

**Spoken answer:** It keeps development and deployment simple while allowing clear internal boundaries.

**Technical explanation:** Next.js hosts UI and APIs; shared helpers and focused components isolate business logic. Separate services are only worthwhile for demonstrated scaling or organizational needs.

**Code:** `docs/Architecture.md`, `src/lib`, `src/components`

**Follow-up:** What signals indicate a service boundary is needed?

### 49. What limitations would you disclose?

**Spoken answer:** Synthetic PYQ content, heuristic percentiles, incomplete refresh guarantees and unconfigured shared rate limiting.

**Technical explanation:** The source seed explicitly generates placeholders; current exam timing is not server authoritative. Distinguish branch changes, tests and production behavior.

**Code:** `prisma/seed-pyq.ts`, `src/lib/pyq/scoring.ts`, `docs/audit/IMPLEMENTATION-TRACKER.md`

**Follow-up:** How would you verify official question provenance?

### 50. What was the most significant engineering improvement?

**Spoken answer:** I prioritized correctness and safety before cosmetic refactoring.

**Technical explanation:** Result ownership, exact PYQ grading, validated atomic submissions, retry keys, dependency remediation and safer rendering reduce concrete failure modes. Explain verified changes separately from planned work.

**Code:** `docs/Engineering-Audit.md`, `docs/audit/DEPENDENCY-AUDIT.md`, `tests`

**Follow-up:** How would you choose the next priority from production evidence?
