import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";

export async function POST(
  _: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireRole(["STUDENT", "INSTRUCTOR", "ADMIN"]);
    const { id } = await params;

    // Find the assessment
    const assessment = await db.assessment.findUnique({
      where: { id },
      include: {
        course: true,
        questions: {
          where: {
            question: { status: "APPROVED" },
          },
          include: {
            question: true,
          },
        },
      },
    });

    if (!assessment) {
      return NextResponse.json(
        { error: "Assessment not found" },
        { status: 404 },
      );
    }

    // Only published assessments can be opened by students
    if (user.role === "STUDENT") {
      if (assessment.status !== "PUBLISHED") {
        return NextResponse.json(
          { error: "Assessment unavailable for your account" },
          { status: 404 },
        );
      }

      const enrollment = await db.enrollment.findUnique({
        where: {
          studentId_courseId: {
            studentId: user.id,
            courseId: assessment.courseId,
          },
        },
      });

      if (!enrollment) {
        return NextResponse.json(
          { error: "You are not enrolled in this course" },
          { status: 403 },
        );
      }

      const existing = await db.attempt.findUnique({
        where: {
          assessmentId_studentId: {
            assessmentId: id,
            studentId: user.id,
          },
        },
      });

      if (existing && existing.status !== "IN_PROGRESS") {
        return NextResponse.json(
          { error: "This assessment has already been submitted" },
          { status: 409 },
        );
      }

      const attempt =
        existing ??
        (await db.attempt.create({
          data: {
            assessmentId: id,
            studentId: user.id,
            endsAt: new Date(Date.now() + assessment.durationMinutes * 60000),
          },
        }));

      if (attempt.endsAt <= new Date() && attempt.status === "IN_PROGRESS") {
        await db.attempt.update({
          where: { id: attempt.id },
          data: {
            status: "EXPIRED",
            submittedAt: new Date(),
          },
        });

        return NextResponse.json(
          { error: "Assessment time has expired" },
          { status: 409 },
        );
      }

      const questions = assessment.questions.map((x) => ({
        id: x.question.id,
        prompt: x.question.prompt,
        options: x.question.options,
        marks: x.marks,
      }));

      return NextResponse.json({
        mode: "student",
        attempt: {
          id: attempt.id,
          endsAt: attempt.endsAt,
          status: attempt.status,
        },
        assessment: {
          id: assessment.id,
          title: assessment.title,
          totalMarks: assessment.totalMarks,
        },
        questions,
      });
    }

    // Instructors can preview only their own courses.
    if (
      user.role === "INSTRUCTOR" &&
      assessment.course.instructorId !== user.id
    ) {
      return NextResponse.json(
        { error: "You cannot preview this assessment" },
        { status: 403 },
      );
    }

    // Admins can preview any assessment.
    const questions = assessment.questions.map((x) => ({
      id: x.question.id,
      prompt: x.question.prompt,
      options: x.question.options,
      marks: x.marks,
    }));

    return NextResponse.json({
      mode: "preview",
      assessment: {
        id: assessment.id,
        title: assessment.title,
        totalMarks: assessment.totalMarks,
        durationMinutes: assessment.durationMinutes,
        passingMarks: assessment.passingMarks,
        status: assessment.status,
        course: assessment.course.title,
      },
      questions,
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Could not open assessment";

    return NextResponse.json(
      { error: msg },
      {
        status: msg === "UNAUTHORIZED" ? 401 : msg === "FORBIDDEN" ? 403 : 500,
      },
    );
  }
}
