import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET() {
  try {
    const user = await requireRole(["ADMIN", "INSTRUCTOR"]);

    const questions = await db.question.findMany({
      where: {
        status: "APPROVED",
        ...(user.role === "INSTRUCTOR"
          ? {
              topic: {
                course: {
                  instructorId: user.id,
                },
              },
            }
          : {}),
      },
      include: {
        topic: {
          include: {
            course: {
              select: {
                id: true,
                title: true,
                code: true,
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json({ questions });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Could not load questions";

    return NextResponse.json(
      { error: message },
      {
        status:
          message === "UNAUTHORIZED"
            ? 401
            : message === "FORBIDDEN"
              ? 403
              : 500,
      },
    );
  }
}
