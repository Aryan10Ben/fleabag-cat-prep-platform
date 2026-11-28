import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth-utils";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const auth = await requireAdmin();
    if (!auth.ok) return auth.response;

    const test = await prisma.test.findUnique({
      where: { id: id },
      include: {
        questions: {
          orderBy: { order: "asc" },
          include: {
            question: {
              include: {
                subtopic: { include: { topic: true } },
              },
            },
          },
        },
      },
    });

    if (!test) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    return NextResponse.json({ test });
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch test" }, { status: 500 });
  }
}
