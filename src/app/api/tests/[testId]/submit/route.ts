import { observeApi } from "@/lib/telemetry";
import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-utils";
import { checkRateLimit, getClientIp, RATE_LIMITS } from "@/lib/rate-limit";
import { prisma } from "@/lib/prisma";
import { attemptIdForSubmission, isSubmissionKey } from "@/lib/submission-key";
import { parseMockSubmission } from "@/lib/exam-validation";
import { evaluateMockTita } from "@/lib/mock-tita";

type AttemptAnswerCreate = {
  questionId: string;
  selectedOptionId: string | null;
  titaAnswer: string | null;
  isCorrect: boolean;
  isMarkedReview: boolean;
};

function getLocalDateString() {
  const d = new Date();
  const utc = d.getTime() + d.getTimezoneOffset() * 60 * 1000;
  const istTime = new Date(utc + 3600000 * 5.5);
  return istTime.toISOString().split("T")[0];
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ testId: string }> }
) {
  return observeApi("/api/tests/[testId]/submit", "POST", () => handlePOST(req, context));
}

async function handlePOST(
  req: NextRequest,
  { params }: { params: Promise<{ testId: string }> }
) {
  try {
    const { testId } = await params;
    const auth = await requireAuth();
    if (!auth.ok) return auth.response;

    const rateCheck = await checkRateLimit(
      `${getClientIp(req)}:${auth.userId}`,
      RATE_LIMITS.submit
    );
    if (!rateCheck.ok) {
      return NextResponse.json(
        { error: rateCheck.unavailable ? "Submission temporarily unavailable. Please retry." : `Rate limit exceeded. Retry in ${rateCheck.retryAfterSeconds}s.` },
        { status: rateCheck.unavailable ? 503 : 429, headers: { "Retry-After": String(rateCheck.retryAfterSeconds) } }
      );
    }

    const userId = auth.userId;
    const parsed = parseMockSubmission(await req.json().catch(() => null));
    if (!parsed) return NextResponse.json({ error: "Invalid submission format" }, { status: 400 });
    const { answers, timeSpent } = parsed;
    const key = req.headers.get("Idempotency-Key");
    if (key !== null && !isSubmissionKey(key)) {
      return NextResponse.json({ error: "Invalid submission key" }, { status: 400 });
    }
    const retryId = key ? attemptIdForSubmission(userId, "mock", testId, key) : undefined;
    if (retryId) {
      const existing = await prisma.attempt.findFirst({ where: { id: retryId, userId, testId: testId }, select: { id: true } });
      if (existing) return NextResponse.json({ success: true, attemptId: existing.id });
    }

    // Fetch test details
    const test = await prisma.test.findUnique({
      where: { id: testId },
      include: {
        questions: {
          include: {
            question: {
              include: {
                options: true
              }
            }
          }
        }
      }
    });

    if (!test) {
      return NextResponse.json({ error: "Test not found" }, { status: 404 });
    }

    // Evaluate answers
    let correctCount = 0;
    let incorrectCount = 0;
    let unattemptedCount = 0;
    let score = 0;

    const answersToCreate: AttemptAnswerCreate[] = [];

    // Map test questions to evaluate
    const testQuestions = test.questions.map((tq) => tq.question);
    
    for (const q of testQuestions) {
      const submitted = answers.find((a) => a.questionId === q.id);
      
      if (!submitted || (q.type === "MCQ" ? !submitted.selectedOptionId : !submitted.titaAnswer?.trim())) {
        unattemptedCount++;
        answersToCreate.push({
          questionId: q.id,
          selectedOptionId: null,
          titaAnswer: null,
          isCorrect: false,
          isMarkedReview: submitted?.isMarkedReview || false,
        });
        continue;
      }

      let isCorrect = false;

      if (q.type === "MCQ") {
        const correctOpt = q.options.find((o) => o.isCorrect);
        isCorrect = correctOpt?.id === submitted.selectedOptionId;

        if (isCorrect) {
          correctCount++;
          score += 3;
        } else {
          incorrectCount++;
          score -= 1; // Negative marking for MCQs
        }
      } else {
        const correctOpt = q.options.find((o) => o.isCorrect);
        isCorrect = evaluateMockTita(submitted.titaAnswer, correctOpt?.content, q.solution);

        if (isCorrect) {
          correctCount++;
          score += 3;
        } else {
          incorrectCount++;
          // No negative markings for TITA
        }
      }

      answersToCreate.push({
        questionId: q.id,
        selectedOptionId: submitted.selectedOptionId || null,
        titaAnswer: submitted.titaAnswer || null,
        isCorrect,
        isMarkedReview: submitted.isMarkedReview || false,
      });
    }

    // Calculate accuracy
    const attemptedCount = correctCount + incorrectCount;
    const accuracy = attemptedCount > 0 ? Math.round((correctCount / attemptedCount) * 100) : 0;

    // Percentile estimate mapping
    // Full mocks are usually 66 questions, score ranges from -66 to 198.
    // Our mini mocks/tests have fewer questions, let's normalize the score percentage:
    const maxScore = testQuestions.length * 3;
    const pctScore = maxScore > 0 ? (score / maxScore) * 100 : 0;
    
    let percentile = 50.0;
    if (pctScore >= 80) percentile = 99.9;
    else if (pctScore >= 60) percentile = 99.5;
    else if (pctScore >= 45) percentile = 98.0;
    else if (pctScore >= 30) percentile = 95.0;
    else if (pctScore >= 15) percentile = 88.0;
    else if (pctScore >= 5) percentile = 75.0;

    // Save attempt to database
    const attempt = await prisma.$transaction(async (tx) => {
      const attempt = await tx.attempt.create({
        data: {
          ...(retryId ? { id: retryId } : {}),
          userId,
          testId,
          score,
          percentile,
          accuracy,
          timeSpent,
          correctCount,
          incorrectCount,
          unattemptedCount,
          answers: {
            create: answersToCreate,
          },
        },
      });
  
      // Update Daily solved targets
      const attemptedAnswers = answersToCreate.filter(
        (a) => a.selectedOptionId !== null || (a.titaAnswer !== null && a.titaAnswer !== "")
      );
      const questionIds = attemptedAnswers.map((a) => a.questionId);
      
      let quantSolvedIncrement = 0;
      let varcSolvedIncrement = 0;
      let lrdiSolvedIncrement = 0;
  
      if (questionIds.length > 0) {
        const questionsWithCategories = await tx.question.findMany({
          where: { id: { in: questionIds } },
          include: {
            subtopic: {
              include: {
                topic: true,
              },
            },
          },
        });
  
        questionsWithCategories.forEach((q) => {
          const category = q.subtopic?.topic?.category;
          if (category === "QUANT") quantSolvedIncrement++;
          else if (category === "VARC") varcSolvedIncrement++;
          else if (category === "LRDI") lrdiSolvedIncrement++;
        });
      }
  
      if (quantSolvedIncrement === 0 && varcSolvedIncrement === 0 && lrdiSolvedIncrement === 0) {
        const attemptedCount = attemptedAnswers.length;
        if (test.category === "QUANT") quantSolvedIncrement = attemptedCount;
        else if (test.category === "VARC") varcSolvedIncrement = attemptedCount;
        else if (test.category === "LRDI") lrdiSolvedIncrement = attemptedCount;
      }
  
      if (quantSolvedIncrement > 0 || varcSolvedIncrement > 0 || lrdiSolvedIncrement > 0) {
        const dateStr = getLocalDateString();
        await tx.dailyGoalProgress.upsert({
          where: {
            userId_date: {
              userId,
              date: dateStr,
            },
          },
          update: {
            quantSolved: { increment: quantSolvedIncrement },
            varcSolved: { increment: varcSolvedIncrement },
            lrdiSolved: { increment: lrdiSolvedIncrement },
          },
          create: {
            userId,
            date: dateStr,
            quantGoal: 10,
            varcGoal: 6,
            lrdiGoal: 4,
            quantSolved: quantSolvedIncrement,
            varcSolved: varcSolvedIncrement,
            lrdiSolved: lrdiSolvedIncrement,
          },
        });
      }
  
      // Check off Topic Test completion milestone in UserProgress
      // We can find the subtopicId from one of the questions
      const sampleQuestion = testQuestions.find((q) => q.subtopicId);
      if (sampleQuestion?.subtopicId && test.type === "TOPIC") {
        await tx.userProgress.upsert({
          where: {
            userId_subtopicId: {
              userId,
              subtopicId: sampleQuestion.subtopicId,
            },
          },
          update: {
            topicTestCompleted: true,
          },
          create: {
            userId,
            subtopicId: sampleQuestion.subtopicId,
            topicTestCompleted: true,
          },
        });
      }
  
      // Check achievement triggers
      // 2. First mock attempted achievement
      if (test.type === "MOCK") {
        const existingAch = await tx.achievement.findFirst({
          where: { userId, title: "First Mock Attempted" }
        });
        if (!existingAch) {
          await tx.achievement.create({
            data: {
              title: "First Mock Attempted",
              description: "Submitted your first full-length CAT mock test.",
              userId
            }
          });
        }
      }
      return attempt;
    }).catch(async (error: unknown) => {
      // A simultaneous request with the same key may have committed first.
      // Only return an existing attempt owned by this authenticated user.
      if (retryId) {
        const existing = await prisma.attempt.findFirst({ where: { id: retryId, userId, testId: testId }, select: { id: true } });
        if (existing) return existing;
      }
      throw error;
    });

    return NextResponse.json({ success: true, attemptId: attempt.id });
  } catch (error: unknown) {
    // The route wrapper records a privacy-safe status and duration.
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
