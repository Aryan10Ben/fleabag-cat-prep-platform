# CATPrep interview guide

## Project explanation (60 seconds)
CATPrep is a full-stack CAT preparation and exam simulation platform. It combines a practice question bank, section and mock tests, CAT-style paper simulations, daily goals, performance analysis and an administrative content workflow. Next.js App Router provides both React pages and server API handlers; TypeScript defines contracts; Prisma communicates with PostgreSQL; NextAuth uses credentials, bcrypt and JWT sessions. The application is deployed on Vercel. The seeded PYQ papers contain synthetic placeholder questions, not independently verified historical CAT questions.

## Request flow
Browser → Next.js route handler → authentication and authorization → domain logic (scoring/progress) → Prisma → PostgreSQL → JSON response → React state and UI. Exam answers are graded server-side. The integrated branch introduces an exam-mode question projection to omit solution text and correctness flags, and verifies result ownership. Practice responses still contain explanations by design; question reuse across modes is a known remaining limitation for high-stakes exams.

## Interview questions and answers
1. Why Next.js rather than React alone? App Router combines routing, server endpoints, rendering and deployment in one application. A modular monolith reduces operational overhead for a small project.
2. Why TypeScript? Shared structural types describe question payloads and progress fields; compiler checks catch invalid properties and reduce unsafe any usage. Runtime request validation is separate.
3. Why PostgreSQL? Users, questions, test mappings, attempts and section scores have relational associations and benefit from foreign keys and transactions.
4. What does Prisma do? It generates a typed client from the schema and simplifies queries. It does not automatically optimize every query or replace authorization.
5. How does authentication work? Credentials are verified using bcrypt and NextAuth issues a JWT-backed session; sensitive API routes must still check identity and ownership.
6. Authentication vs authorization? Authentication identifies the user; authorization determines whether the user can access a specific object or action. Result lookup is scoped to the session user ID in the integrated branch.
7. How are tests scored? The server reads question answer keys, awards +3 for correct, subtracts 1 for wrong MCQ and gives zero for wrong TITA or skipped answers. The PYQ exact-normalized grading fix rejects partial matches. Percentiles are heuristic estimates, not official percentile calculations.
8. How do mock and PYQ sessions differ? Mock simulator manages client state and sends answers on submit. PYQ stores session state, timers and answers in an ExamSession record and has dedicated section results.
9. How do timers work? React intervals update remaining time and control section transitions. For high-stakes timing, use server-validated deadlines and test tab suspension/resume; current client timing is not tamper-proof.
10. Why extract components? Question panels render exam content; parent components orchestrate session state. Extraction reduces coupling and improves readability without changing markup.
11. Why use a custom hook? Quant, VARC and LRDI shared nearly identical fetching, progress calculations and optimistic updates. useStudyProgress centralizes these operations and retains section-specific UI.
12. How do optimistic updates work? Update local state first, send the server change, refresh after success, and restore the previous row on failure. Concurrent toggles need further testing.
13. How did you optimize progress queries? Select only ID/category metadata and build a Map by question ID. Instead of repeatedly scanning N questions for K correct IDs (O(N*K)), use O(N+K) expected work. Actual latency requires measurement.
14. How do you protect answers? Exam-mode payloads omit solutions, MCQ correctness flags and TITA answer options. Practice feedback is separate. A separate restricted question bank is necessary for strong exam integrity.
15. How do you prevent unauthorized result access? Return 401 without authentication and scope result queries to owner; return 404 for an absent or foreign attempt.
16. How would you scale rate limits? Use a shared atomic Redis-backed limiter with expiry across serverless instances. The current Map is process-local, so it is not a global production guarantee.
17. How would you prevent duplicate submissions? Add an idempotency key with a unique constraint and make dependent writes atomic. This is a design improvement, not a completed guarantee.
18. How would you optimize database performance further? Measure p95 latency, query counts and EXPLAIN plans; add indexes only after evidence, paginate heavy histories, avoid redundant reads.
19. What is CI/CD? GitHub Actions runs lint, unit tests, build and isolated browser/API checks; Vercel handles deployment. Do not deploy until the combined branch is verified.
20. How do you prevent regressions? Unit-test pure scoring/projection functions, integration-test ownership, run Playwright against disposable PostgreSQL, inspect a preview, review small diffs and keep rollback paths.
21. What are the trade-offs? One app is simpler to operate, but long components and coupled handlers become maintenance costs. Extract at actual boundaries rather than splitting into microservices prematurely.
22. What would you improve next? Audit actual content authenticity and answer keys, robust runtime validation, server-side deadlines, atomic/idempotent submissions, shared rate limits, database query measurement and better exam coverage.

## Demo checklist
Show landing/login, dashboard, a practice topic and progress checklist, a mock or synthetic CAT-style paper, submit and review results, and admin content management if authorized. Do not present synthetic questions as official past-paper content. Explain only changes that have passed validation and are deployed; distinguish draft branch improvements from production behavior.
