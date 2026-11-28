import assert from "node:assert/strict";
import { test } from "node:test";
import { parseQuestion, parseBulkQuestions } from "../src/lib/question-import-validation";
const good={content:"2+2?",solution:"4",type:"MCQ",difficulty:"EASY",options:[{content:"4",isCorrect:true},{content:"5",isCorrect:false}]};
test("upload validates the entire batch before persistence",()=>{
  assert.equal(parseBulkQuestions([good])?.length,1);
  assert.equal(parseBulkQuestions([good,{...good,options:[]}]),null);
  assert.equal(parseQuestion({...good,options:[{content:"4",isCorrect:true},{content:"5",isCorrect:true}]}),null);
  assert.equal(parseQuestion({...good,solution:" "}),null);
});
test("legacy TITA uploads remain accepted for manual review",()=>{
  assert.ok(parseQuestion({...good,type:"TITA",options:[]}));
});
