import assert from "node:assert/strict";
import { test } from "node:test";
import { parseMockSubmission, parsePyqSubmission, parsePyqSessionPatch } from "../src/lib/exam-validation";
test("mock validation accepts existing client payload", () => {
  assert.ok(parseMockSubmission({ answers: [{ questionId: "q", selectedOptionId: null, titaAnswer: "0", isMarkedReview: true }], timeSpent: 3 }));
});
test("mock validation rejects malformed, duplicate and negative inputs", () => {
  for (const body of [null, {answers: [], timeSpent: -1}, {answers:[null],timeSpent:0}, {answers:[{questionId:"q",titaAnswer:7}],timeSpent:0}, {answers:[{questionId:"q"},{questionId:"q"}],timeSpent:0}]) assert.equal(parseMockSubmission(body), null);
});
test("PYQ validates response fields, section and question time", () => {
  const body = {answers:{q:{section:"QA",titaAnswer:"0",visited:true}},questionTimes:{q:10},timeSpent:10,sessionId:"s"};
  assert.equal(parsePyqSubmission(body)?.questionTimes.q, 10);
  assert.equal(parsePyqSubmission({...body,questionTimes:{q:-1}}), null);
  assert.equal(parsePyqSubmission({...body,answers:{q:{section:"INVALID"}}}), null);
  assert.equal(parsePyqSubmission({...body,answers:{q:{section:"QA",visited:"true"}}}), null);
});

test("session checkpoints require consistent sections and bounded timers", () => {
  const valid = {currentSection:"QA", sectionIndex:2, sectionTimers:{VARC:0,DILR:0,QA:1200},answers:{},questionTimes:{}};
  assert.equal(parsePyqSessionPatch(valid)?.currentSection,"QA");
  for (const value of [{...valid,sectionIndex:3,currentSection:undefined},{...valid,currentSection:"VARC"},{...valid,sectionTimers:{...valid.sectionTimers,QA:2401}},{...valid,sectionTimers:{...valid.sectionTimers,QA:-1}}]) assert.equal(parsePyqSessionPatch(value),null);
});
