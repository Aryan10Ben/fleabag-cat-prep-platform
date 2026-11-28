import { observeApi } from "@/lib/telemetry";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { parsePyqSessionPatch } from "@/lib/exam-validation";
import { resolveUserId } from "@/lib/pyq/auth";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ sessionId: string }> }
) {
  return observeApi("/api/pyq/session/[sessionId]", "PATCH", () => handlePATCH(req, context));
}

async function handlePATCH(
  req: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  try {
    const userId = await resolveUserId();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { sessionId } = await params;
    const raw: unknown = await req.json().catch(() => null);
    const body = parsePyqSessionPatch(raw);
    if (!body) return NextResponse.json({ error: "Invalid session checkpoint" }, { status: 400 });

    const session = await prisma.examSession.findFirst({
      where: { id: sessionId, userId },
    });
    if (!session) return NextResponse.json({ error: "Session not found" }, { status: 404 });
    const expected = raw && typeof raw === "object" && "version" in raw ? raw.version : undefined;
    if (expected !== undefined && expected !== session.updatedAt.toISOString()) return NextResponse.json({ error: "Session checkpoint conflict" }, { status: 409 });

    const updated = await prisma.examSession.updateMany({
      where: { id: sessionId, userId, completed: false, updatedAt: session.updatedAt },
      data: {
        currentSection: body.currentSection ?? session.currentSection,
        sectionIndex: body.sectionIndex ?? session.sectionIndex,
        sectionTimersJson: body.sectionTimers
          ? JSON.stringify(body.sectionTimers)
          : session.sectionTimersJson,
        answersJson: body.answers ? JSON.stringify(body.answers) : session.answersJson,
        questionTimesJson: body.questionTimes
          ? JSON.stringify(body.questionTimes)
          : session.questionTimesJson,
      },
    });

    if (!updated.count) return NextResponse.json({ error: "Session changed or completed" }, { status: 409 });
    const fresh = await prisma.examSession.findFirst({ where: { id: sessionId, userId } });
    return NextResponse.json({ session: fresh });
  } catch (error: unknown) {
    // The route wrapper records a privacy-safe status and duration.
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
