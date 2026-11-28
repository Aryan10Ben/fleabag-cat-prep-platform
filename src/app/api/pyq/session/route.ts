import { observeApi } from "@/lib/telemetry";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { resolveUserId } from "@/lib/pyq/auth";
import { SECTION_META } from "@/lib/pyq/constants";
import { attemptIdForSubmission } from "@/lib/submission-key";
import { sessionSubmissionKey } from "@/lib/pyq/checkpoint";
import { objectBody, validId } from "@/lib/request-validation";

export async function POST(req: NextRequest) {
  return observeApi("/api/pyq/session", "POST", () => handlePOST(req));
}

async function handlePOST(req: NextRequest) {
  try {
    const userId = await resolveUserId();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = objectBody(await req.json().catch(() => null));
    const paperId = body?.paperId;
    if (!validId(paperId)) return NextResponse.json({ error: "paperId required" }, { status: 400 });

    const paper = await prisma.catPyqPaper.findUnique({ where: { id: paperId } });
    if (!paper) return NextResponse.json({ error: "Paper not found" }, { status: 404 });

    const defaultTimers = {
      VARC: SECTION_META.VARC.duration * 60,
      DILR: SECTION_META.DILR.duration * 60,
      QA: SECTION_META.QA.duration * 60,
    };

    const session = await prisma.examSession.upsert({
      where: { userId_paperId: { userId, paperId } },
      create: {
        userId,
        paperId,
        currentSection: "VARC",
        sectionIndex: 0,
        sectionTimersJson: JSON.stringify(defaultTimers),
        answersJson: "{}",
        questionTimesJson: "{}",
      },
      update: {},
    });

    if (session.completed && body?.resumeStartedAt === session.startedAt.toISOString()) {
      const attemptId = attemptIdForSubmission(userId, "pyq", paperId, sessionSubmissionKey(session.id, session.startedAt.toISOString()));
      const attempt = await prisma.attempt.findFirst({where:{id:attemptId,userId,catPyqPaperId:paperId},select:{id:true}});
      if (attempt) return NextResponse.json({ session, attemptId: attempt.id });
    }
    if (session.completed) {
      await prisma.examSession.updateMany({
        where: { id: session.id, completed: true, startedAt: session.startedAt },
        data: {
          completed: false,
          currentSection: "VARC",
          sectionIndex: 0,
          sectionTimersJson: JSON.stringify(defaultTimers),
          answersJson: "{}",
          questionTimesJson: "{}",
          startedAt: new Date(),
        },
      });
    }

    const fresh = await prisma.examSession.findUnique({ where: { id: session.id } });

    return NextResponse.json({ session: fresh });
  } catch (error: unknown) {
    // The route wrapper records a privacy-safe status and duration.
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
