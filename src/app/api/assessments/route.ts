import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";

const assessmentSchema = z.object({
  title: z.string().trim().min(3).max(150),
  description: z.string().optional(),
  courseId: z.string().min(1),
  durationMinutes: z.number().int().min(1).max(300),
  passingMarks: z.number().min(0),
  status: z.enum(["DRAFT", "PUBLISHED"]),
  questions: z
    .array(
      z.object({
        questionId: z.string().min(1),
        marks: z.number().positive(),
      }),
    )
    .min(1),
});

export async function GET() {
  try {
    const user = await requireRole(["ADMIN", "INSTRUCTOR"]);

    const assessments = await db.assessment.findMany({
      where:
        user.role === "ADMIN"
          ? {}
          : {
              course: {
                instructorId: user.id,
              },
            },
      include: {
        course: {
          select: {
            id: true,
            title: true,
            code: true,
          },
        },
        questions: {
          include: {
            question: {
              select: {
                id: true,
                prompt: true,
                topic: {
                  select: {
                    name: true,
                  },
                },
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json({ assessments });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Could not load assessments";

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

export async function POST(req: NextRequest) {
  try {
    const user = await requireRole(["ADMIN", "INSTRUCTOR"]);

    const body = assessmentSchema.parse(await req.json());

    const course = await db.course.findUnique({
      where: {
        id: body.courseId,
      },
    });

    if (!course) {
      return NextResponse.json({ error: "Course not found" }, { status: 404 });
    }

    if (user.role === "INSTRUCTOR" && course.instructorId !== user.id) {
      return NextResponse.json(
        { error: "You cannot manage this course" },
        { status: 403 },
      );
    }

    const questionIds = body.questions.map((q) => q.questionId);

    if (new Set(questionIds).size !== questionIds.length) {
      return NextResponse.json(
        { error: "Duplicate questions are not allowed" },
        { status: 400 },
      );
    }

    const validQuestions = await db.question.findMany({
      where: {
        id: {
          in: questionIds,
        },
        status: "APPROVED",
        topic: {
          courseId: body.courseId,
        },
      },
      select: {
        id: true,
      },
    });

    if (validQuestions.length !== questionIds.length) {
      return NextResponse.json(
        {
          error:
            "Some questions are invalid, unapproved, or belong to another course",
        },
        { status: 400 },
      );
    }

    const totalMarks = body.questions.reduce(
      (sum, question) => sum + question.marks,
      0,
    );

    if (body.passingMarks > totalMarks) {
      return NextResponse.json(
        { error: "Passing marks cannot exceed total marks" },
        { status: 400 },
      );
    }

    const assessment = await db.assessment.create({
      data: {
        title: body.title,
        description: body.description || null,
        courseId: body.courseId,
        durationMinutes: body.durationMinutes,
        passingMarks: body.passingMarks,
        totalMarks,
        status: body.status,
        questions: {
          create: body.questions.map((question) => ({
            questionId: question.questionId,
            marks: question.marks,
          })),
        },
      },
      include: {
        course: true,
        questions: {
          include: {
            question: true,
          },
        },
      },
    });

    return NextResponse.json(
      {
        message: "Assessment created successfully",
        assessment,
      },
      { status: 201 },
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Assessment creation failed";

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid assessment details", details: error.issues },
        { status: 400 },
      );
    }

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
