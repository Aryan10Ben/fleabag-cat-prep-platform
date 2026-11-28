import assert from "node:assert/strict";
import { test } from "node:test";
import { createMemoryLimiter, checkSharedLimit } from "../src/lib/rate-limit";
const config={id:"auth",limit:2,windowMs:1000};
const settings={url:"https://redis.example.test",token:"fixture",namespace:"test"};
test("local limiter denies the third request and resets on expiry",()=>{
  let now=0;const limit=createMemoryLimiter(()=>now);
  assert.equal(limit("a",config).ok,true);assert.equal(limit("a",config).ok,true);
  assert.deepEqual(limit("a",config),{ok:false,retryAfterSeconds:1});
  assert.equal(limit("b",config).ok,true);now=1000;assert.equal(limit("a",config).ok,true);
});
test("local limiter bounds active keys",()=>{
  let now=0;const limit=createMemoryLimiter(()=>now,1);
  assert.equal(limit("a",config).ok,true);assert.equal(limit("b",config).ok,false);
  now=1000;assert.equal(limit("b",config).ok,true);
});
test("shared limiter hashes identifiers and respects remote count and expiry",async()=>{
  const mock:typeof fetch=async(_url,init)=>{
    const body=JSON.parse(String(init?.body));
    assert.equal(body[0],"EVAL");assert.ok(body[3].startsWith("test:auth:"));assert.ok(!body[3].includes("person@example.test"));
    return new Response(JSON.stringify({result:[3,1500]}));
  };
  assert.deepEqual(await checkSharedLimit("person@example.test",config,settings,mock),{ok:false,retryAfterSeconds:2});
});
test("configured shared limiter fails closed on network error or malformed response",async()=>{
  const fail:typeof fetch=async()=>{throw new Error("offline")};
  assert.deepEqual(await checkSharedLimit("a",config,settings,fail),{ok:false,retryAfterSeconds:3,unavailable:true});
  const bad:typeof fetch=async()=>new Response(JSON.stringify({result:[1,-1]}));
  assert.equal((await checkSharedLimit("a",config,settings,bad)).ok,false);
});
