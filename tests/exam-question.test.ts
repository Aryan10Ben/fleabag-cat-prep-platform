import assert from "node:assert/strict";
import { test } from "node:test";
import { toExamQuestion } from "../src/lib/exam-question";
const q = { id: "q", type: "MCQ", content: "Question", solution: "Solution", options: [{ id: "a", content: "12", isCorrect: true }, { id: "b", content: "13", isCorrect: false }] };
test("exam MCQ exposes options but not the solution or correctness", () => {
  assert.deepEqual(toExamQuestion(q), { id: "q", type: "MCQ", content: "Question", options: [{ id: "a", content: "12" }, { id: "b", content: "13" }] });
});
test("exam TITA does not expose answer text through options", () => {
  assert.deepEqual(toExamQuestion({ ...q, type: "TITA" }).options, []);
});
