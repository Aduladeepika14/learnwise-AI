import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";

// Get courses that the student has not enrolled in yet
export async function GET() {
  try {
    const user = await getSession();

    if (!user) {
      return NextResponse.json(
        { error: "Please log in first" },
        { status: 401 },
      );
    }

    if (user.role !== "STUDENT") {
      return NextResponse.json(
        { error: "Only students can view available courses" },
        { status: 403 },
      );
    }

    const courses = await db.course.findMany({
      where: {
        enrollments: {
          none: {
            studentId: user.id,
          },
        },
      },
      include: {
        instructor: {
          select: {
            name: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json({ courses });
  } catch (error) {
    console.error("Available courses error:", error);

    return NextResponse.json(
      { error: "Unable to load available courses" },
      { status: 500 },
    );
  }
}

// Enroll the logged-in student in a course
export async function POST(request: Request) {
  try {
    const user = await getSession();

    if (!user) {
      return NextResponse.json(
        { error: "Please log in first" },
        { status: 401 },
      );
    }

    if (user.role !== "STUDENT") {
      return NextResponse.json(
        { error: "Only students can enroll in courses" },
        { status: 403 },
      );
    }

    const body = await request.json();
    const courseId = String(body.courseId || "").trim();

    if (!courseId) {
      return NextResponse.json(
        { error: "Course ID is required" },
        { status: 400 },
      );
    }

    const course = await db.course.findUnique({
      where: { id: courseId },
    });

    if (!course) {
      return NextResponse.json({ error: "Course not found" }, { status: 404 });
    }

    const existingEnrollment = await db.enrollment.findUnique({
      where: {
        studentId_courseId: {
          studentId: user.id,
          courseId,
        },
      },
    });

    if (existingEnrollment) {
      return NextResponse.json(
        { error: "You are already enrolled in this course" },
        { status: 409 },
      );
    }

    const enrollment = await db.enrollment.create({
      data: {
        studentId: user.id,
        courseId,
      },
    });

    return NextResponse.json(
      {
        message: "Successfully enrolled in the course",
        enrollment,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Course enrollment error:", error);

    return NextResponse.json(
      { error: "Unable to enroll in this course" },
      { status: 500 },
    );
  }
}
