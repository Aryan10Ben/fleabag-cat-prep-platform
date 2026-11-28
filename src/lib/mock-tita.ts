import { evaluateAnswer } from "./pyq/scoring";

/** Explicit numeric keys must never match substrings. Legacy descriptive keys
 * require a reviewed migration; retain their nonempty compatibility path. */
export function evaluateMockTita(submitted: string | null | undefined, key: string | null | undefined, legacySolution: string): boolean {
  const answer = submitted?.trim().toLowerCase() ?? "";
  const explicit = key?.trim().toLowerCase() ?? "";
  if (!answer) return false;
  if (/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(explicit)) {
    return evaluateAnswer({ questionId: "", section: "QA", type: "TITA", titaAnswer: answer, correctTita: explicit });
  }
  const expected = explicit || legacySolution.trim().toLowerCase();
  return expected.length > 0 && (expected.includes(answer) || answer.includes(expected));
}
