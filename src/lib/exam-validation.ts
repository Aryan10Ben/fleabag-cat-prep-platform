import type { SubmitAnswerInput } from "../types/api";
import type { CatSection } from "./pyq/constants";

type PyqAnswer = {
  selectedOptionId: string | null;
  titaAnswer: string;
  isMarkedReview: boolean;
  visited: boolean;
  section: CatSection;
};
type MockSubmission = { answers: SubmitAnswerInput[]; timeSpent: number };
type PyqSubmission = { answers: Record<string, PyqAnswer>; questionTimes: Record<string, number>; timeSpent: number; sessionId?: string };

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function id(value: unknown): value is string {
  return typeof value === "string" && value.length > 0 && value.length <= 256;
}
function seconds(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0 && value <= 2147483647;
}
function optionalId(value: unknown): boolean {
  return value === undefined || value === null || id(value);
}
function optionalAnswer(value: unknown): boolean {
  return value === undefined || value === null || (typeof value === "string" && value.length <= 2048);
}
function optionalFlag(value: unknown): boolean {
  return value === undefined || typeof value === "boolean";
}
export function parseMockSubmission(value: unknown): MockSubmission | null {
  if (!record(value) || !Array.isArray(value.answers) || value.answers.length > 1000 || !seconds(value.timeSpent)) return null;
  const seen = new Set<string>();
  const answers: SubmitAnswerInput[] = [];
  for (const row of value.answers) {
    if (!record(row) || !id(row.questionId) || seen.has(row.questionId) || !optionalId(row.selectedOptionId) || !optionalAnswer(row.titaAnswer) || !optionalFlag(row.isMarkedReview)) return null;
    seen.add(row.questionId);
    answers.push({ questionId: row.questionId, selectedOptionId: typeof row.selectedOptionId === "string" ? row.selectedOptionId : null, titaAnswer: typeof row.titaAnswer === "string" ? row.titaAnswer : null, isMarkedReview: row.isMarkedReview === true });
  }
  return { answers, timeSpent: value.timeSpent };
}
export function parsePyqSubmission(value: unknown): PyqSubmission | null {
  if (!record(value) || !record(value.answers) || Object.keys(value.answers).length > 1000 || (value.timeSpent != null && !seconds(value.timeSpent)) || !optionalId(value.sessionId)) return null;
  const answers: Record<string, PyqAnswer> = Object.create(null);
  for (const [key, row] of Object.entries(value.answers)) {
    if (!id(key) || !record(row) || !optionalId(row.selectedOptionId) || !optionalAnswer(row.titaAnswer) || !optionalFlag(row.isMarkedReview) || !optionalFlag(row.visited) || (row.section !== "VARC" && row.section !== "DILR" && row.section !== "QA")) return null;
    answers[key] = { selectedOptionId: typeof row.selectedOptionId === "string" ? row.selectedOptionId : null, titaAnswer: typeof row.titaAnswer === "string" ? row.titaAnswer : "", isMarkedReview: row.isMarkedReview === true, visited: row.visited === true, section: row.section };
  }
  const questionTimes: Record<string, number> = Object.create(null);
  if (value.questionTimes != null) {
    if (!record(value.questionTimes) || Object.keys(value.questionTimes).length > 1000) return null;
    for (const [key, time] of Object.entries(value.questionTimes)) {
      if (!id(key) || !seconds(time)) return null;
      questionTimes[key] = time;
    }
  }
  return { answers, questionTimes, timeSpent: typeof value.timeSpent === "number" ? value.timeSpent : 0, sessionId: typeof value.sessionId === "string" ? value.sessionId : undefined };
}

export function parsePyqSessionPatch(value: unknown) {
  if (!record(value)) return null;
  const sections = ["VARC", "DILR", "QA"] as const;
  if (typeof value.sectionIndex !== "number" || !Number.isInteger(value.sectionIndex) || value.sectionIndex < 0 || value.sectionIndex >= sections.length || sections[value.sectionIndex] !== value.currentSection) return null;
  if (!record(value.sectionTimers)) return null;
  const timers = {} as Record<CatSection, number>;
  for (const section of sections) {
    const time = value.sectionTimers[section];
    if (!seconds(time) || time > 2400) return null;
    timers[section] = time;
  }
  const parsed = parsePyqSubmission({ answers: value.answers, questionTimes: value.questionTimes });
  if (!parsed) return null;
  return { currentSection: sections[value.sectionIndex], sectionIndex: value.sectionIndex, sectionTimers: timers, answers: parsed.answers, questionTimes: parsed.questionTimes };
}
