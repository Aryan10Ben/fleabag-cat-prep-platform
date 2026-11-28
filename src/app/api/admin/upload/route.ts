import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-utils";
import { objectBody } from "@/lib/request-validation";
import { parseQuestion, parseBulkQuestions } from "@/lib/question-import-validation";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const body = objectBody(await req.json().catch(() => null));
    if (!body) return NextResponse.json({ error: "Invalid question payload" }, { status: 400 });

    if (body.bulk === true) {
      const questions = parseBulkQuestions(body.questions);
      if (!questions) return NextResponse.json({ error: "Invalid bulk questions" }, { status: 400 });
      const createdQuestions = await prisma.$transaction(async (tx) => {
        const rows = [];
        for (const q of questions) {
          const { content, options, solution, subtopicName, difficulty, type } = q;

          let subtopic = await tx.subtopic.findFirst({
            where: { name: subtopicName },
          });

          if (!subtopic) {
            subtopic = await tx.subtopic.findFirst();
          }

          const created = await tx.question.create({
            data: {
              content,
              type: type || "MCQ",
              difficulty: difficulty || "MEDIUM",
              subtopicId: subtopic?.id || null,
              solution,
              options: {
                create: options.map((opt) => ({
                  content: opt.content,
                  isCorrect: opt.isCorrect,
                })),
              },
            },
          });
          rows.push(created);
        }
        return rows;
      }, { timeout: 30000 });

      return NextResponse.json({ success: true, count: createdQuestions.length });
    }

    const question = parseQuestion(body);
    if (!question || !question.subtopicId) {
      return NextResponse.json({ error: "Missing required question parameters" }, { status: 400 });
    }

    const { content, options, solution, subtopicId, difficulty, type } = question;
    const createdQuestion = await prisma.question.create({
      data: {
        content,
        type: type || "MCQ",
        difficulty,
        subtopicId,
        solution,
        options: {
          create: options.map((opt) => ({
            content: opt.content,
            isCorrect: opt.isCorrect,
          })),
        },
      },
      include: {
        options: true,
      },
    });

    return NextResponse.json({ success: true, question: createdQuestion });
  } catch (error: unknown) {
    console.error("Upload question error:", error);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
