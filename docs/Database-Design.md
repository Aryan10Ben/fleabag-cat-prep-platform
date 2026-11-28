# PostgreSQL data model

Source: `prisma/schema.prisma` on the reviewed CATPrep branch. All models have string ID primary keys, normally generated with cuid(). Retry-protected Attempt IDs can be derived from a namespaced submission key. This is a logical ER diagram, not a proposed migration.

```mermaid
erDiagram
  User ||--o{ Attempt : takes
  User ||--o{ UserProgress : tracks
  User ||--o| UserAnalytics : aggregates
  User ||--o{ ExamSession : owns
  User ||--o{ DailyGoalProgress : sets
  User ||--o{ Achievement : earns
  User ||--o{ Bookmark : saves
  Topic ||--o{ Subtopic : contains
  Subtopic |o--o{ Question : classifies
  Subtopic ||--o{ FormulaSheet : has
  Subtopic ||--o{ UserProgress : tracked
  RCPassage |o--o{ Question : provides
  LRDISet |o--o{ Question : provides
  Question ||--o{ Option : offers
  Question ||--o{ TestQuestion : maps
  Question ||--o{ CatPyqQuestion : maps
  Question ||--o{ Bookmark : saved
  Test ||--o{ TestQuestion : orders
  Test |o--o{ Attempt : generates
  CatPyqPaper ||--o{ CatPyqSection : contains
  CatPyqSection ||--o{ CatPyqQuestion : orders
  CatPyqPaper |o--o{ Attempt : generates
  CatPyqPaper ||--o{ ExamSession : persists
  Attempt ||--o{ AttemptAnswer : records
  Attempt ||--o{ AttemptSectionScore : summarizes
```

| Constraint | Purpose |
|---|---|
| User.email unique | Login identity |
| CatPyqPaper(year, slot) | One record per year and slot |
| CatPyqSection(paperId, section) | One section of each type per paper |
| CatPyqQuestion(sectionId, questionId) | One mapping per section/question |
| ExamSession(userId, paperId) | One active or completed session row per user/paper |
| UserAnalytics.userId | One analytics row per user |
| UserProgress(userId, subtopicId) | One checklist per subtopic/user |
| DailyGoalProgress(userId, date) | One daily target row per user/date |
| Attempt, Bookmark, Achievement userId index | User-scoped lookup |

AttemptAnswer.questionId and selectedOptionId are scalar IDs without foreign-key relations to Question/Option; deleting or editing a question can affect historic review. Attempt's testId and catPyqPaperId are nullable. The application must enforce valid attempt kind; no exclusive-or database check is declared. TestQuestion does not have a declared pair uniqueness constraint. Do not add constraints to existing data without audit, cleanup and a tested migration plan. JSON checkpoint and analytics columns are strings, so runtime validation is essential.
