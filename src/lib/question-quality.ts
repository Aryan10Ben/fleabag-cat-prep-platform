export type AuditQuestion = {
  id: string; content: string; solution: string; type: string; difficulty: string;
  options: {content: string; isCorrect: boolean}[];
};
export function normalizedQuestionText(text: string) {
  return text.normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase();
}
export function auditQuestion(q: AuditQuestion): string[] {
  const flags: string[] = [];
  if (!q.content.trim()) flags.push("empty-content");
  if (!q.solution.trim()) flags.push("empty-solution");
  if (!["EASY","MEDIUM","HARD"].includes(q.difficulty)) flags.push("invalid-difficulty");
  if (!["MCQ","TITA"].includes(q.type)) flags.push("invalid-type");
  const correct = q.options.filter(o => o.isCorrect && o.content.trim());
  if (q.type === "MCQ" && (q.options.length < 2 || q.options.some(o=>!o.content.trim()) || correct.length !== 1 || q.options.filter(o=>o.isCorrect).length !== 1)) flags.push("invalid-mcq-options");
  if (q.type === "TITA" && (correct.length !== 1 || q.options.filter(o=>o.isCorrect).length !== 1)) flags.push("missing-or-ambiguous-tita-key");
  const normalized = q.options.map(o=>normalizedQuestionText(o.content)).filter(Boolean);
  if (new Set(normalized).size !== normalized.length) flags.push("duplicate-options");
  return flags;
}
