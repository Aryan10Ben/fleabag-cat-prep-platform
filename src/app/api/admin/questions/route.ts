import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";
import { requireAdmin } from "@/lib/auth-utils";

export async function GET(request: Request) {
  try {
    const auth = await requireAdmin();
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category");
    const difficulty = searchParams.get("difficulty");
    const search = searchParams.get("search");

    const where: Prisma.QuestionWhereInput = {};
    if (category) {
      where.subtopic = {
        topic: {
          category: category,
        },
      };
    }
    if (difficulty) {
      where.difficulty = difficulty;
    }
    if (search) {
      where.content = { contains: search };
    }

    const questions = await prisma.question.findMany({
      where,
      orderBy: { id: "desc" },
      take: 100, // Limit to 100 for MVP
      include: {
        options: true,
        subtopic: {
          include: {
            topic: true,
          },
        },
      },
    });

    return NextResponse.json({ questions });
  } catch (error) {
    console.error("Fetch admin questions error:", error);
    return NextResponse.json(
      { error: "Failed to fetch questions" },
      { status: 500 }
    );
  }
}
