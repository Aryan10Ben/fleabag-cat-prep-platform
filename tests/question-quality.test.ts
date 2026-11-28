import assert from "node:assert/strict";
import { test } from "node:test";
import { auditQuestion, normalizedQuestionText } from "../src/lib/question-quality";
const q = {id:"q",content:"2 + 2?",solution:"4",type:"MCQ",difficulty:"EASY",options:[{content:"4",isCorrect:true},{content:"5",isCorrect:false}]};
test("valid MCQ has no structural warnings",()=>assert.deepEqual(auditQuestion(q),[]));
test("ambiguous options and missing TITA keys are flagged",()=>{
  assert.ok(auditQuestion({...q,options:[{content:"4",isCorrect:true},{content:"4",isCorrect:true}]}).includes("invalid-mcq-options"));
  assert.ok(auditQuestion({...q,type:"TITA",options:[]}).includes("missing-or-ambiguous-tita-key"));
  assert.equal(normalizedQuestionText("  A   B  "),"a b");
});
