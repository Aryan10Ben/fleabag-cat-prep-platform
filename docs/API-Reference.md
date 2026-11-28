# API reference — reviewed branch

Routes live in `src/app/api`. Authenticated requests use the NextAuth session cookie. Examples are synthetic; never use actual user credentials in docs. Public routes are deliberately identified, not claimed secure merely because the UI is gated. Standard JSON error shape is `{ "error": "message" }`. Common codes: 400 invalid input, 401 no session, 403 insufficient role, 404 missing/not-owned, 409 checkpoint conflict, 429 rate limit, 503 configured limiter unavailable, 500 generic server error. Validation depth varies; not all routes implement every status.

| Method and route | Access | Input and success shape |
|---|---|---|
| GET/POST /api/auth/[...nextauth] | NextAuth protocol | CSRF/session/credentials actions managed by NextAuth |
| GET /api/topics | User | category; topics, userProgress |
| GET /api/questions | Public | subtopicId, testId, difficulty, limit 1–100; questions, optional total; exam projection strips keys |
| GET /api/tests | Public | type, category, subtopicId, domain; tests |
| GET /api/tests/[testId] | Public | test ID; test |
| POST /api/tests/[testId]/submit | User | answers array, integer timeSpent; optional Idempotency-Key header; success, attemptId |
| GET /api/attempts/[attemptId] | Attempt owner | attempt ID; result data |
| GET /api/pyq/papers | Public; own attempt metadata if signed in | year, slot, search, completed, status; papers; public status filtering needs review |
| GET /api/pyq/papers/[paperId] | Public | paper ID; paper with exam-mode questions |
| POST /api/pyq/papers/[paperId]/submit | User | answers map, questionTimes map, timeSpent, optional sessionId and retry key; success, attemptId |
| POST /api/pyq/session | User | paperId; session create/resume |
| PATCH /api/pyq/session/[sessionId] | Session owner | currentSection, sectionIndex, sectionTimers, answers, questionTimes; session or conflict |
| GET /api/pyq/analysis/[attemptId] | Attempt owner | attempt ID; attempt/analysis data |
| GET /api/user/progress | User | dashboard progress and review data |
| POST /api/user/progress | User | subtopicId, allowed field, boolean value, optional questionsAnswered; success, progress |
| GET /api/user/analytics | User | analytics, streak, mocksAttempted |
| GET /api/user/daily-goal | User | today's goal row |
| POST /api/user/daily-goal | User | optional numeric quantGoal, varcGoal, lrdiGoal; success, dailyProgress |
| POST /api/user/profile | User | name; success, userName |
| POST /api/user/log-day | User | no required body; success, newStreak |
| GET /api/admin/questions | Admin | category, difficulty, search; questions |
| PUT /api/admin/questions/[id] | Admin | content, type, difficulty, subtopicId, solution, options; success, question |
| DELETE /api/admin/questions/[id] | Admin | ID; success |
| GET /api/admin/tests | Admin | tests |
| POST /api/admin/tests | Admin | name, type, category, duration; test |
| GET /api/admin/tests/[id] | Admin | test ID; test and ordered questions |
| POST /api/admin/tests/[id]/questions | Admin | questionId; success, testQuestion |
| DELETE /api/admin/tests/[id]/questions | Admin | query questionId; success |
| POST /api/admin/upload | Admin | single question or {bulk:true, questions:[...]}; success, question or count |
| POST /api/admin/generate | Admin | rawText, difficulty; success, detectedTopic, detectedSubtopic, questions |
| GET /api/admin/pyq | Admin | papers |
| POST /api/admin/pyq/import | Admin | year, slot, title/status, sections; success, paperId, imported; separate import schema |

Example mock submit payload:
```json
{"answers":[{"questionId":"fixture-q1","selectedOptionId":"fixture-o1","isMarkedReview":false}],"timeSpent":30}
```
Example progress payload:
```json
{"subtopicId":"fixture-sub","field":"revisionDone","value":true}
```
The retry header is optional for legacy clients; it must be 16–128 URL-safe characters. New UI reuses a key for retries in the same mounted attempt. This is a route-level reference, not a validated complete OpenAPI schema. Additional fields on detailed result and progress responses are defined in the source handlers. Known issues: public practice and exam question reuse, incomplete historic question versioning and incomplete validation of legacy admin paths.
