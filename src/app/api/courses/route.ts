import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function GET() {
  try {
    const user = await getSession();

    if (!user) {
      return NextResponse.json(
        { error: "Please log in first" },
        { status: 401 },
      );
    }

    const courses = await db.course.findMany({
      where:
        user.role === "STUDENT"
          ? { enrollments: { some: { studentId: user.id } } }
          : user.role === "INSTRUCTOR"
            ? { instructorId: user.id }
            : {},
      include: {
        instructor: {
          select: { id: true, name: true, email: true },
        },
        _count: {
          select: {
            enrollments: true,
            topics: true,
            materials: true,
            assessments: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ courses });
  } catch (error) {
    console.error("Course listing error:", error);
    return NextResponse.json(
      { error: "Unable to load courses" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const user = await getSession();

    if (!user) {
      return NextResponse.json(
        { error: "Please log in first" },
        { status: 401 },
      );
    }

    if (!["ADMIN", "INSTRUCTOR"].includes(user.role)) {
      return NextResponse.json(
        { error: "You are not allowed to create courses" },
        { status: 403 },
      );
    }

    const body = await request.json();

    const title = String(body.title || "").trim();
    const code = String(body.code || "")
      .trim()
      .toUpperCase();
    const description = String(body.description || "").trim();

    if (!title || !code || !description) {
      return NextResponse.json(
        { error: "Title, code and description are required" },
        { status: 400 },
      );
    }

    const instructorId =
      user.role === "INSTRUCTOR"
        ? user.id
        : String(body.instructorId || "").trim();

    if (!instructorId) {
      return NextResponse.json(
        { error: "Please provide an instructor ID" },
        { status: 400 },
      );
    }

    const instructor = await db.user.findFirst({
      where: { id: instructorId, role: "INSTRUCTOR", active: true },
    });

    if (!instructor) {
      return NextResponse.json(
        { error: "Valid instructor not found" },
        { status: 400 },
      );
    }

    const existing = await db.course.findUnique({
      where: { code },
    });

    if (existing) {
      return NextResponse.json(
        { error: "A course with this code already exists" },
        { status: 409 },
      );
    }

    const course = await db.course.create({
      data: {
        title,
        code,
        description,
        instructorId,
      },
    });

    return NextResponse.json({ course }, { status: 201 });
  } catch (error) {
    console.error("Course creation error:", error);
    return NextResponse.json(
      { error: "Unable to create course" },
      { status: 500 },
    );
  }
}
