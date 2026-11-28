import assert from "node:assert/strict";
import { test } from "node:test";
import { evaluateAnswer, scoreSection, type AnswerInput } from "../src/lib/pyq/scoring";

const tita = (submitted: string | null, expected: string | null) =>
  evaluateAnswer({
    questionId: "q1",
    section: "QA",
    type: "TITA",
    titaAnswer: submitted,
    correctTita: expected,
  });

test("TITA accepts exact answers, including zero and negative numbers", () => {
  assert.equal(tita("123", "123"), true);
  assert.equal(tita("0", "0"), true);
  assert.equal(tita("-12", "-12"), true);
});

test("TITA trims outer whitespace and ignores case", () => {
  assert.equal(tita("  123  ", "123"), true);
  assert.equal(tita("ABC", "abc"), true);
});

test("TITA rejects partial and expanded answers", () => {
  assert.equal(tita("12", "123"), false);
  assert.equal(tita("1234", "123"), false);
  assert.equal(tita("12 3", "123"), false);
  assert.equal(tita("12", "-12"), false);
});

test("TITA rejects empty, missing or whitespace-only answer keys and submissions", () => {
  for (const empty of ["", "  ", null]) {
    assert.equal(tita(empty, "123"), false);
    assert.equal(tita("123", empty), false);
    assert.equal(tita(empty, empty), false);
  }
});

test("MCQ requires the correct option ID", () => {
  const base: AnswerInput = { questionId: "q2", section: "VARC", type: "MCQ", correctOptionId: "a" };
  assert.equal(evaluateAnswer({ ...base, selectedOptionId: "a" }), true);
  assert.equal(evaluateAnswer({ ...base, selectedOptionId: "b" }), false);
  assert.equal(evaluateAnswer({ ...base, selectedOptionId: null }), false);
});

test("CAT section marking preserves +3 correct, -1 wrong MCQ, zero wrong TITA and skipped", () => {
  assert.deepEqual(scoreSection([
    { type: "MCQ", attempted: true, isCorrect: true },
    { type: "MCQ", attempted: true, isCorrect: false },
    { type: "TITA", attempted: true, isCorrect: false },
    { type: "TITA", attempted: false, isCorrect: false },
    { type: "TITA", attempted: true, isCorrect: true },
  ]), { score: 5, correct: 2, incorrect: 2, unattempted: 1, attempted: 4, accuracy: 50 });
});
