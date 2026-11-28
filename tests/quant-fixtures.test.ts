import assert from "node:assert/strict";
import { test } from "node:test";
import { quantFixture } from "../prisma/quant-fixtures";
test("all generated arithmetic fixtures have numeric keys and distinct choices",()=>{
  for(let sub=0;sub<39;sub++) for(let q=1;q<=100;q++){
    const f=quantFixture(sub,q);
    assert.ok(Number.isFinite(Number(f.answer)));
    assert.equal(f.options.filter(o=>o===f.answer).length,1);
    assert.equal(new Set(f.options).size,4);
  }
});
test("population question keys satisfy both stated equations",()=>{
  for(let sub=0;sub<39;sub++) for(let q=3;q<=100;q+=3){
    const f=quantFixture(sub,q);
    const match=f.content.match(/population of (\d+)\. The male population increases by (\d+)% and the female population increases by (\d+)%\. The new total is (\d+)/);
    assert.ok(match);
    const [total,mr,fr,newTotal]=match.slice(1).map(Number);
    const males=Number(f.answer),females=total-males;
    assert.ok(males>=0&&females>=0);
    assert.equal(total*100+males*mr+females*fr,newTotal*100);
  }
});
test("distance keys satisfy the specified time difference within rounding tolerance",()=>{
  for(let sub=0;sub<39;sub++) for(let q=1;q<=100;q+=3){
    const f=quantFixture(sub,q);
    const match=f.content.match(/at (\d+) km\/h and at (\d+) km\/h\. The faster journey takes (\d+) minutes less/);
    assert.ok(match);
    const [slow,fast,minutes]=match.slice(1).map(Number);
    assert.ok(Math.abs(Number(f.answer)-minutes/(60*(1/slow-1/fast)))<=0.005000001);
  }
});
test("series keys agree with independent summation",()=>{
  for(let sub=0;sub<39;sub++) for(let q=2;q<=100;q+=3){
    const f=quantFixture(sub,q);
    const n=Number(f.content.match(/first (\d+) natural numbers/)?.[1]);
    let sum=0;for(let i=1;i<=n;i++)sum+=i;
    assert.equal(Number(f.answer),sum);
  }
});
