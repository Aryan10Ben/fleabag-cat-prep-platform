import assert from "node:assert/strict";
import { test } from "node:test";
import { parseLocalCheckpoint,restoreLocalCheckpoint,sessionSubmissionKey } from "../src/lib/pyq/checkpoint";
const server={id:"fixture",userId:"u",startedAt:"2026-01-01T00:00:00.000Z",updatedAt:"2026-01-01T00:00:01.000Z"};
const raw={sessionId:server.id,userId:server.userId,startedAt:server.startedAt,version:server.updatedAt,currentIndex:2,savedAt:1000,active:true,checkpoint:{currentSection:"QA",sectionIndex:2,sectionTimers:{VARC:0,DILR:0,QA:1200},answers:{},questionTimes:{}}};
test("restore only matching user, generation and server version, deduct elapsed time",()=>{
  const local=parseLocalCheckpoint(JSON.stringify(raw));assert.ok(local);
  assert.equal(restoreLocalCheckpoint(local,server,6000)?.checkpoint.sectionTimers.QA,1195);
  assert.equal(restoreLocalCheckpoint(local,{...server,userId:"other"}),null);
  assert.equal(restoreLocalCheckpoint(local,{...server,updatedAt:"2026-01-01T00:00:02.000Z"}),null);
  assert.equal(restoreLocalCheckpoint(local,server,999999999)?.checkpoint.sectionTimers.QA,0);
  assert.equal(parseLocalCheckpoint("invalid"),null);
});
test("submission identity is stable for a generation and changes on a retake",()=>{
  assert.equal(sessionSubmissionKey(server.id,server.startedAt),sessionSubmissionKey(server.id,server.startedAt));
  assert.notEqual(sessionSubmissionKey(server.id,server.startedAt),sessionSubmissionKey(server.id,server.updatedAt));
});
