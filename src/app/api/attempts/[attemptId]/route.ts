import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth-utils";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ attemptId: string }> }
) {
  try {
    const auth = await requireAuth();
    if (!auth.ok) return auth.response;

    const { attemptId } = await params;

    const attempt = await prisma.attempt.findFirst({
      where: { id: attemptId, userId: auth.userId },
      include: {
        test: true,
        answers: {
          include: {
            attempt: true,
          },
        },
      },
    });

    if (!attempt) {
      return NextResponse.json({ error: "Attempt not found" }, { status: 404 });
    }

    if (!attempt.testId) {
      return NextResponse.json({ error: "Use /api/pyq/analysis for PYQ attempts" }, { status: 400 });
    }

    const testQuestions = await prisma.testQuestion.findMany({
      where: { testId: attempt.testId },
      orderBy: { order: "asc" },
      include: {
        question: {
          include: {
            options: true,
            rcPassage: true,
            lrdiSet: true,
          },
        },
      },
    });

    const questionsWithAnswers = testQuestions.map((tq) => {
      const q = tq.question;
      const ans = attempt.answers.find((a) => a.questionId === q.id);
      return {
        ...q,
        selectedOptionId: ans?.selectedOptionId,
        titaAnswer: ans?.titaAnswer,
        isCorrect: ans?.isCorrect || false,
        isMarkedReview: ans?.isMarkedReview || false,
      };
    });

    return NextResponse.json({
      attempt,
      questions: questionsWithAnswers,
    });
  } catch (error: unknown) {
    console.error("GET attempt detail error:", error);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
