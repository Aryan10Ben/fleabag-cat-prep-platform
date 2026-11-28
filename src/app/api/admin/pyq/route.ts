import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth-utils";

export async function GET() {
  try {
    const auth = await requireAdmin();
    if (!auth.ok) return auth.response;

    const papers = await prisma.catPyqPaper.findMany({
      orderBy: [{ year: "desc" }, { slot: "asc" }],
      include: {
        sections: {
          include: {
            questions: { select: { id: true } },
          },
        },
      },
    });

    return NextResponse.json({ papers });
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch PYQs" }, { status: 500 });
  }
}
