import assert from "node:assert/strict";
import { test } from "node:test";
import { readingPassage,readingFixture,reasoningSet,reasoningFixture,verbalFixture } from "../prisma/reasoning-fixtures";
test("reasoning keys match independent enumeration of disjoint respondent groups",()=>{
  for(let i=1;i<=30;i++){
    const {a,b,c,d}=reasoningSet("fixture",i);
    const respondents=[...Array.from({length:a-c},()=>[true,false]),...Array.from({length:b-c},()=>[false,true]),...Array.from({length:c},()=>[true,true]),...Array.from({length:d},()=>[false,false])];
    const expected=[respondents.filter(([x,y])=>x&&!y).length,respondents.filter(([x,y])=>!x&&y).length,respondents.filter(([x,y])=>x||y).length,respondents.length,respondents.filter(([x,y])=>x!==y).length,respondents.filter(([x])=>!x).length,respondents.filter(([,y])=>!y).length,respondents.filter(([x,y])=>x===y).length,Math.abs(a-b),respondents.filter(([x,y])=>!(x&&y)).length];
    for(let j=1;j<=10;j++){const f=reasoningFixture("fixture",i,j);assert.equal(Number(f.answer),expected[j-1]);assert.equal(new Set(f.options).size,4);}
  }
});
test("reading questions refer to the stated fictional passage",()=>{
  for(let i=1;i<=30;i++){
    const p=readingPassage("Economics RC",i);
    assert.equal(readingFixture("Economics RC",i,2).answer,String(p.first));
    assert.equal(readingFixture("Economics RC",i,10).answer,String(p.third));
    for(let j=1;j<=10;j++){const f=readingFixture("Economics RC",i,j);assert.equal(f.options.filter(o=>o===f.answer).length,1);}
  }
});
test("verbal tasks provide complete context and explicit answer",()=>{
  assert.equal(verbalFixture("Para Jumbles",1).answer,"1234");
  assert.equal(verbalFixture("Odd One Out",1).answer,"3");
  assert.ok(verbalFixture("Para Summary",1).content.includes("Which summary"));
});
