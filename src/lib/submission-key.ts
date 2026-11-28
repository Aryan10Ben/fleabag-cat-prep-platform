import { createHash } from "node:crypto";

/** Namespace a client-generated retry token by authenticated user and exam. */
export function attemptIdForSubmission(userId: string, examKind: "mock" | "pyq", examId: string, key: string): string {
  return "retry_" + createHash("sha256").update(JSON.stringify([userId, examKind, examId, key])).digest("hex");
}

export function isSubmissionKey(value: string): boolean {
  return /^[a-zA-Z0-9_-]{16,128}$/.test(value);
}
