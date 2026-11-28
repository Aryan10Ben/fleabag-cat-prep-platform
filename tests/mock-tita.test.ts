import assert from "node:assert/strict";
import { test } from "node:test";
import { evaluateMockTita } from "../src/lib/mock-tita";
test("numeric mock keys reject partial, expanded and blank responses",()=>{
  assert.equal(evaluateMockTita(" 123 ","123",""),true);
  assert.equal(evaluateMockTita("12","123",""),false);
  assert.equal(evaluateMockTita("1234","123",""),false);
  assert.equal(evaluateMockTita("0","0",""),true);
  assert.equal(evaluateMockTita(" ","123",""),false);
  assert.equal(evaluateMockTita("12","-12",""),false);
});
test("legacy descriptive compatibility remains explicit and nonempty",()=>{
  assert.equal(evaluateMockTita("4","Value = 4 (or Option A)",""),true);
  assert.equal(evaluateMockTita("","Value = 4 (or Option A)",""),false);
  assert.equal(evaluateMockTita("anything",null,""),false);
});
