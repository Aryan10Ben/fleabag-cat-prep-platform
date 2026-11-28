import assert from "node:assert/strict";
import { test } from "node:test";
import { restoreMockCheckpoint } from "../src/lib/mock-checkpoint";
const fixture={key:"fixture-unique-key-123",savedAt:1000,secondsLeft:600,sectionTimers:{VARC:2400,LRDI:2400,QUANT:2400},sectionIndex:0,currentIndex:0,answers:{q:{selectedOptionId:null,titaAnswer:"12",isMarkedReview:true,visited:true}},warning:null};
test("local mock checkpoint restores answer and key with elapsed time",()=>{
  const r=restoreMockCheckpoint(JSON.stringify(fixture),["q"],600,false,6000);
  assert.equal(r?.secondsLeft,595);assert.equal(r?.answers.q.titaAnswer,"12");assert.equal(r?.key,fixture.key);
  assert.equal(restoreMockCheckpoint(JSON.stringify(fixture),["q"],600,true,6000)?.sectionTimers.VARC,2395);
  assert.equal(restoreMockCheckpoint(JSON.stringify(fixture),["other"],600,false),null);
});
