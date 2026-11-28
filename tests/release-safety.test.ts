import assert from "node:assert/strict";
import { test } from "node:test";
import { assertLocalSeedDatabase } from "../prisma/seed-safety";
import { apiEvent } from "../src/lib/telemetry";
const local="postgresql://test:test@localhost:5432/catprep";
test("destructive seed allows only local PostgreSQL and blocks deployment environments",()=>{
  assert.doesNotThrow(()=>assertLocalSeedDatabase({DATABASE_URL:local,DIRECT_URL:local}));
  for(const env of [{DATABASE_URL:"postgresql://x:y@prod.example.test/db"},{DATABASE_URL:local,DIRECT_URL:"postgresql://x:y@prod.example.test/db"},{DATABASE_URL:local,NODE_ENV:"production"},{DATABASE_URL:local,VERCEL:"1"},{DATABASE_URL:local+"?host=remote.example.test"},{}])assert.throws(()=>assertLocalSeedDatabase(env));
});
test("telemetry records only bounded route metadata, classification and timing",()=>{
  assert.deepEqual(apiEvent("/api/tests/[testId]/submit","POST",500,10.8),{event:"api_request",route:"/api/tests/[testId]/submit",method:"POST",status:500,durationMs:11,severity:"error"});
  assert.equal(apiEvent("/api/user/progress","GET",200,1000).severity,"warn");
  assert.equal(apiEvent("/api/user/progress","GET",200,10).severity,"info");
});
