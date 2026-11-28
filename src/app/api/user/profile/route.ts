import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-utils";
import { parseProfileName } from "@/lib/request-validation";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth();
    if (!auth.ok) return auth.response;

    const name = parseProfileName(await req.json().catch(() => null));

    if (name === null) {
      return NextResponse.json({ error: "Name is required" }, { status: 400 });
    }

    const updatedUser = await prisma.user.update({
      where: { id: auth.userId },
      data: { name },
    });

    return NextResponse.json({ success: true, userName: updatedUser.name });
  } catch (error: unknown) {
    console.error("POST user profile error:", error);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
