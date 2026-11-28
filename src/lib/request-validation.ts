export function objectBody(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value) ? value as Record<string, unknown> : null;
}
export function validId(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0 && value.length <= 256;
}
export function parseQuestionLimit(value: string | null): number | null {
  if (value === null) return 100;
  if (!/^\d+$/.test(value)) return null;
  const limit = Number(value);
  return Number.isSafeInteger(limit) && limit >= 1 && limit <= 100 ? limit : null;
}
const fields = ["formulaSheetRead", "practiceQuestionsCompleted", "topicTestCompleted", "revisionDone"] as const;
export function parseProgressUpdate(value: unknown) {
  const body = objectBody(value);
  if (!body || !validId(body.subtopicId) || typeof body.value !== "boolean") return null;
  const field = fields.find(field => field === body.field);
  if (!field) return null;
  const questionsAnswered = body.questionsAnswered;
  if (questionsAnswered !== undefined && (typeof questionsAnswered !== "number" || !Number.isSafeInteger(questionsAnswered) || questionsAnswered < 0 || questionsAnswered > 1000)) return null;
  return { subtopicId: body.subtopicId, field, value: body.value, questionsAnswered };
}
export function parseProfileName(value: unknown): string | null {
  const body = objectBody(value);
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  return name.length > 0 && name.length <= 120 ? name : null;
}
export function parseDailyGoals(value: unknown) {
  const body = objectBody(value);
  if (!body) return null;
  const result: { quantGoal?: number; varcGoal?: number; lrdiGoal?: number } = {};
  for (const [key, step] of [["quantGoal",5],["varcGoal",2],["lrdiGoal",1]] as const) {
    const raw = body[key];
    if (raw === undefined) continue;
    if (typeof raw !== "number" || !Number.isFinite(raw)) return null;
    result[key] = Math.max(step, Math.min(100, Math.round(raw / step) * step));
  }
  return result;
}
