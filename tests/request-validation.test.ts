import assert from "node:assert/strict";
import { test } from "node:test";
import { parseQuestionLimit, parseProgressUpdate, parseDailyGoals, parseProfileName } from "../src/lib/request-validation";
test("question pagination is bounded and rejects non-integers", () => {
  assert.equal(parseQuestionLimit(null),100);
  assert.equal(parseQuestionLimit("10"),10);
  for (const n of ["-1","1.5","NaN","0","101","10abc",""]) assert.equal(parseQuestionLimit(n),null);
});
test("progress accepts only the four checklist fields, not foreign keys", () => {
  assert.ok(parseProgressUpdate({subtopicId:"s",field:"revisionDone",value:true}));
  for (const field of ["userId","id","subtopicId","__proto__","constructor"]) assert.equal(parseProgressUpdate({subtopicId:"s",field,value:true}),null);
  assert.equal(parseProgressUpdate({subtopicId:"s",field:"practiceQuestionsCompleted",value:true,questionsAnswered:-1}),null);
  assert.equal(parseProgressUpdate({subtopicId:"s",field:"revisionDone",value:"true"}),null);
});
test("profile and goals reject malformed types and keep valid normalization", () => {
  assert.equal(parseProfileName({name:"  Test  "}),"Test");
  assert.equal(parseProfileName(null),null);
  assert.equal(parseProfileName({name:" ".repeat(10)}),null);
  assert.deepEqual(parseDailyGoals({quantGoal:12,varcGoal:7,lrdiGoal:0}),{quantGoal:10,varcGoal:8,lrdiGoal:1});
  assert.equal(parseDailyGoals({quantGoal:"not-a-number"}),null);
  assert.equal(parseDailyGoals({quantGoal:Infinity}),null);
});
