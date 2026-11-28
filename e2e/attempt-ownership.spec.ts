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
