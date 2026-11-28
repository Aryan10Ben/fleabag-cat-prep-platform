import { test, expect, type APIRequestContext, type APIRequest } from "@playwright/test";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { randomUUID } from "node:crypto";

// This test creates records only in the dedicated ephemeral CI database.
// It is skipped unless explicitly enabled with the expected local database and URL.
const isolated =
  process.env.CATPREP_ISOLATED_TEST_DB === "true" &&
  process.env.DATABASE_URL === "postgresql://catprep:catprep@localhost:5432/catprep?schema=public" &&
  (process.env.DIRECT_URL === undefined || process.env.DIRECT_URL === process.env.DATABASE_URL) &&
  (!process.env.PLAYWRIGHT_BASE_URL || process.env.PLAYWRIGHT_BASE_URL === "http://localhost:3000");

async function signIn(request: APIRequest, email: string, password: string) {
  const context = await request.newContext({ baseURL: "http://localhost:3000" });
  try {
    const csrf = await context.get("/api/auth/csrf");
    expect(csrf.ok()).toBe(true);
    const { csrfToken } = await csrf.json();
    const response = await context.post("/api/auth/callback/credentials", {
      form: { csrfToken, email, password, callbackUrl: "http://localhost:3000/dashboard", json: "true" },
    });
    expect(response.ok()).toBe(true);
    const session = await context.get("/api/auth/session");
    expect(session.ok()).toBe(true);
    expect((await session.json()).user.email).toBe(email);
    return context;
  } catch (error) {
    await context.dispose();
    throw error;
  }
}

test("mock and PYQ results enforce attempt ownership", async ({ playwright }) => {
  test.skip(!isolated, "Requires explicitly enabled disposable localhost test database");
  const prisma = new PrismaClient();
  const unique = randomUUID();
  const password = randomUUID();
  const ownerEmail = `owner-${unique}@example.test`;
  const otherEmail = `other-${unique}@example.test`;
  const testId = `ownership-test-${unique}`;
  const paperId = `ownership-paper-${unique}`;
  const mockId = `ownership-mock-${unique}`;
  const pyqId = `ownership-pyq-${unique}`;
  const contexts: APIRequestContext[] = [];

  try {
    const hash = await bcrypt.hash(password, 10);
    const owner = await prisma.user.create({ data: { email: ownerEmail, password: hash, name: "Owner" } });
    await prisma.user.create({ data: { email: otherEmail, password: hash, name: "Other user" } });
    await prisma.test.create({ data: { id: testId, name: "Ownership fixture", type: "MOCK", category: "FULL", duration: 1 } });
    await prisma.catPyqPaper.create({ data: { id: paperId, year: 9999, slot: 1, title: "Ownership fixture" } });
    const fields = { userId: owner.id, score: 0, percentile: 0, accuracy: 0, timeSpent: 0, correctCount: 0, incorrectCount: 0, unattemptedCount: 0 };
    await prisma.attempt.create({ data: { ...fields, id: mockId, testId } });
    await prisma.attempt.create({ data: { ...fields, id: pyqId, catPyqPaperId: paperId } });

    const anonymous = await playwright.request.newContext({ baseURL: "http://localhost:3000" });
    contexts.push(anonymous);
    const ownerContext = await signIn(playwright.request, ownerEmail, password);
    contexts.push(ownerContext);
    const otherContext = await signIn(playwright.request, otherEmail, password);
    contexts.push(otherContext);

    for (const [path, id] of [[`/api/attempts/${mockId}`, mockId], [`/api/pyq/analysis/${pyqId}`, pyqId]]) {
      expect((await anonymous.get(path)).status()).toBe(401);
      expect((await otherContext.get(path)).status()).toBe(404);
      const response = await ownerContext.get(path);
      expect(response.status()).toBe(200);
      expect((await response.json()).attempt.id).toBe(id);
    }
  } finally {
    try {
      await prisma.attempt.deleteMany({ where: { id: { in: [mockId, pyqId] } } });
      await prisma.catPyqPaper.deleteMany({ where: { id: paperId } });
      await prisma.test.deleteMany({ where: { id: testId } });
      await prisma.user.deleteMany({ where: { email: { in: [ownerEmail, otherEmail] } } });
    } finally {
      await Promise.all(contexts.map(context => context.dispose()));
      await prisma.$disconnect();
    }
  }
});

test("exam submissions validate input and return the same attempt for repeated keys", async ({ playwright }) => {
  test.skip(!isolated, "Requires disposable localhost database");
  const prisma = new PrismaClient();
  const unique = randomUUID();
  const email = `submit-${unique}@example.test`;
  const password = randomUUID();
  const testId = `submit-test-${unique}`;
  const paperId = `submit-paper-${unique}`;
  const questionId = `submit-question-${unique}`;
  const optionId = `submit-option-${unique}`;
  let userId: string | undefined;
  let context: APIRequestContext | undefined;
  try {
    const owner = await prisma.user.create({ data: { email, password: await bcrypt.hash(password, 10) } });
    userId = owner.id;
    await prisma.question.create({ data: { id: questionId, content: "2 + 2?", type: "MCQ", difficulty: "EASY", solution: "4", options: { create: { id: optionId, content: "4", isCorrect: true } } } });
    await prisma.test.create({ data: { id: testId, name: "Submission fixture", type: "SECTION", category: "QUANT", duration: 1, questions: { create: { questionId, order: 1 } } } });
    await prisma.catPyqPaper.create({ data: { id: paperId, year: 9998, slot: 1, title: "Submission fixture", sections: { create: { section: "QA", duration: 40, orderIndex: 2, questions: { create: { questionId, order: 1 } } } } } });
    context = await signIn(playwright.request, email, password);
    const mockPath = `/api/tests/${testId}/submit`;
    const pyqPath = `/api/pyq/papers/${paperId}/submit`;
    const payloads = [
      { path: mockPath, data: { answers: [{questionId, selectedOptionId:optionId}], timeSpent:5 } },
      { path: pyqPath, data: { answers: {[questionId]:{section:"QA",selectedOptionId:optionId,titaAnswer:"",visited:true}}, questionTimes:{[questionId]:5}, timeSpent:5 } }
    ];
    for (const {path, data} of payloads) {
      expect((await context.post(path, {data:{...data,timeSpent:-1}})).status()).toBe(400);
      const headers = {"Idempotency-Key":randomUUID()};
      const responses = await Promise.all([context.post(path,{data,headers}),context.post(path,{data,headers})]);
      for (const response of responses) expect(response.status()).toBe(200);
      const first = await responses[0].json();
      expect((await responses[1].json()).attemptId).toBe(first.attemptId);
      expect((await prisma.attempt.findUnique({where:{id:first.attemptId}}))?.score).toBe(3);
      const retake = await context.post(path,{data,headers:{"Idempotency-Key":randomUUID()}});
      expect(retake.status()).toBe(200);
      expect((await retake.json()).attemptId).not.toBe(first.attemptId);
    }
    expect(await prisma.attempt.count({where:{userId}})).toBe(4);
    expect((await prisma.userAnalytics.findUnique({where:{userId}}))?.pyqMocksTaken).toBe(2);
  } finally {
    try {
      if (userId) {
        await prisma.attempt.deleteMany({where:{userId}});
        await prisma.achievement.deleteMany({where:{userId}});
        await prisma.dailyGoalProgress.deleteMany({where:{userId}});
        await prisma.user.delete({where:{id:userId}});
      }
      await prisma.catPyqPaper.deleteMany({where:{id:paperId}});
      await prisma.test.deleteMany({where:{id:testId}});
      await prisma.question.deleteMany({where:{id:questionId}});
    } finally {
      await context?.dispose();
      await prisma.$disconnect();
    }
  }
});

test("progress counts distinct correct questions and excludes missing question IDs", async ({ playwright }) => {
  test.skip(!isolated, "Requires explicitly enabled disposable localhost test database");
  const prisma = new PrismaClient();
  const unique = randomUUID(), email = `progress-${unique}@example.test`, password = randomUUID();
  let userId: string | undefined;
  let context: APIRequestContext | undefined;
  try {
    const owner = await prisma.user.create({data:{email,password:await bcrypt.hash(password,10)}});
    userId=owner.id;
    const bank = await prisma.question.findMany({where:{subtopic:{topic:{category:"QUANT"}}},select:{id:true},take:80,orderBy:{id:"asc"}});
    expect(bank.length).toBe(80);
    const attempt = await prisma.attempt.create({data:{userId,score:240,percentile:50,accuracy:100,timeSpent:10,correctCount:80,incorrectCount:0,unattemptedCount:0}});
    await prisma.attemptAnswer.createMany({data:[
      ...bank.map(q=>({attemptId:attempt.id,questionId:q.id,isCorrect:true})),
      ...bank.map(q=>({attemptId:attempt.id,questionId:q.id,isCorrect:true})),
      {attemptId:attempt.id,questionId:`missing-${unique}`,isCorrect:true},
    ]});
    const totals = await Promise.all(["QUANT","VARC","LRDI"].map(category=>prisma.question.count({where:{subtopic:{topic:{category}}}})));
    context=await signIn(playwright.request,email,password);
    const response=await context.get("/api/user/progress");
    expect(response.status()).toBe(200);
    const body=await response.json();
    expect(body.quantProgress).toBe(Math.round(80/totals[0]*100));
    expect(body.varcProgress).toBe(0);
    expect(body.lrdiProgress).toBe(0);
    expect(body.overallProgress).toBe(Math.round(80/totals.reduce((sum,n)=>sum+n,0)*100));
  } finally {
    try {
      if(userId){
        await prisma.attempt.deleteMany({where:{userId}});
        await prisma.userProgress.deleteMany({where:{userId}});
        await prisma.dailyGoalProgress.deleteMany({where:{userId}});
        await prisma.user.delete({where:{id:userId}});
      }
    } finally { await context?.dispose(); await prisma.$disconnect(); }
  }
});

test("session revision, concurrent generation submission and lost-response recovery", async ({playwright})=>{
  test.skip(!isolated,"Requires disposable localhost database");
  const prisma=new PrismaClient(),unique=randomUUID(),email=`session-${unique}@example.test`,password=randomUUID();
  const paperId=`session-paper-${unique}`,questionId=`session-question-${unique}`,optionId=`session-option-${unique}`;
  let userId:string|undefined,context:APIRequestContext|undefined;
  try{
    const owner=await prisma.user.create({data:{email,password:await bcrypt.hash(password,10)}});userId=owner.id;
    await prisma.question.create({data:{id:questionId,content:"2+2?",type:"MCQ",difficulty:"EASY",solution:"4",options:{create:{id:optionId,content:"4",isCorrect:true}}}});
    await prisma.catPyqPaper.create({data:{id:paperId,year:9997,slot:1,title:"Session fixture",sections:{create:{section:"VARC",duration:40,orderIndex:0,questions:{create:{questionId,order:1}}}}}});
    context=await signIn(playwright.request,email,password);
    const opened=await context.post("/api/pyq/session",{data:{paperId}});expect(opened.status()).toBe(200);
    const {session}=await opened.json();
    const checkpoint={version:session.updatedAt,currentSection:"VARC",sectionIndex:0,sectionTimers:{VARC:2390,DILR:2400,QA:2400},answers:{[questionId]:{section:"VARC",selectedOptionId:optionId,visited:true}},questionTimes:{[questionId]:10}};
    const saved=await context.patch(`/api/pyq/session/${session.id}`,{data:checkpoint});expect(saved.status()).toBe(200);
    expect((await context.patch(`/api/pyq/session/${session.id}`,{data:checkpoint})).status()).toBe(409);
    const payload={answers:checkpoint.answers,questionTimes:checkpoint.questionTimes,timeSpent:10,sessionId:session.id,sessionStartedAt:session.startedAt};
    const responses=await Promise.all([context.post(`/api/pyq/papers/${paperId}/submit`,{data:payload}),context.post(`/api/pyq/papers/${paperId}/submit`,{data:payload})]);
    for(const response of responses)expect(response.status()).toBe(200);
    const first=await responses[0].json();expect((await responses[1].json()).attemptId).toBe(first.attemptId);
    const recovered=await context.post("/api/pyq/session",{data:{paperId,resumeStartedAt:session.startedAt}});expect(recovered.status()).toBe(200);expect((await recovered.json()).attemptId).toBe(first.attemptId);
    const retake=await context.post("/api/pyq/session",{data:{paperId}});expect(retake.status()).toBe(200);
    expect((await retake.json()).session.startedAt).not.toBe(session.startedAt);
    expect(await prisma.attempt.count({where:{userId}})).toBe(1);
  }finally{
    try{if(userId){await prisma.attempt.deleteMany({where:{userId}});await prisma.achievement.deleteMany({where:{userId}});await prisma.dailyGoalProgress.deleteMany({where:{userId}});await prisma.userProgress.deleteMany({where:{userId}});await prisma.bookmark.deleteMany({where:{userId}});await prisma.user.delete({where:{id:userId}});}
      await prisma.catPyqPaper.deleteMany({where:{id:paperId}});await prisma.question.deleteMany({where:{id:questionId}});
    }finally{await context?.dispose();await prisma.$disconnect();}
  }
});
test("admin import preview does not write, conflicting imports preserve existing questions",async({playwright})=>{
  test.skip(!isolated,"Requires disposable localhost database");
  const prisma=new PrismaClient(),unique=randomUUID(),email=`admin-${unique}@example.test`,password=randomUUID();
  const paperId="pyq-2030-slot3",questionId="import-q-2030-s3-QA-1";
  let userId:string|undefined,context:APIRequestContext|undefined;
  try{
    const user=await prisma.user.create({data:{email,password:await bcrypt.hash(password,10),role:"ADMIN"}});userId=user.id;
    context=await signIn(playwright.request,email,password);
    const body={year:2030,slot:3,title:"Original test fixture",sections:[{section:"QA",questions:[{order:1,content:"2+2?",solution:"4",type:"MCQ",difficulty:"EASY",options:[{content:"4",isCorrect:true},{content:"5",isCorrect:false}]}]}]};
    const preview=await context.post("/api/admin/pyq/import",{data:{...body,preview:true}});expect(preview.status()).toBe(200);
    expect(await prisma.catPyqPaper.findUnique({where:{id:paperId}})).toBeNull();
    expect((await context.post("/api/admin/pyq/import",{data:body})).status()).toBe(200);
    expect((await context.post("/api/admin/pyq/import",{data:body})).status()).toBe(409);
    expect((await prisma.question.findUnique({where:{id:questionId}}))?.content).toBe("2+2?");
    await prisma.user.update({where:{id:userId},data:{role:"USER"}});
    expect((await context.post("/api/admin/pyq/import",{data:{...body,preview:true}})).status()).toBe(403);
  }finally{
    try{await prisma.catPyqPaper.deleteMany({where:{id:paperId}});await prisma.question.deleteMany({where:{id:questionId}});if(userId)await prisma.user.delete({where:{id:userId}});}
    finally{await context?.dispose();await prisma.$disconnect();}
  }
});
