import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await getSession();

    if (!user) {
      return NextResponse.json(
        { error: "Please log in first" },
        { status: 401 },
      );
    }

    const { id } = await params;

    const course = await db.course.findUnique({
      where: { id },
    });

    if (!course) {
      return NextResponse.json({ error: "Course not found" }, { status: 404 });
    }

    const topics = await db.topic.findMany({
      where: { courseId: id },
      orderBy: { name: "asc" },
    });

    const canManageTopics =
      user.role === "ADMIN" ||
      (user.role === "INSTRUCTOR" && course.instructorId === user.id);

    return NextResponse.json({
      topics,
      canManageTopics,
    });
  } catch (error) {
    console.error("Topic loading error:", error);
    return NextResponse.json(
      { error: "Unable to load topics" },
      { status: 500 },
    );
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await getSession();

    if (!user) {
      return NextResponse.json(
        { error: "Please log in first" },
        { status: 401 },
      );
    }

    const { id } = await params;

    const course = await db.course.findUnique({
      where: { id },
    });

    if (!course) {
      return NextResponse.json({ error: "Course not found" }, { status: 404 });
    }

    if (
      user.role === "STUDENT" ||
      (user.role === "INSTRUCTOR" && course.instructorId !== user.id)
    ) {
      return NextResponse.json(
        { error: "You are not allowed to add topics" },
        { status: 403 },
      );
    }

    const body = await request.json();
    const name = String(body.name || "").trim();

    if (!name) {
      return NextResponse.json(
        { error: "Topic name is required" },
        { status: 400 },
      );
    }

    const existing = await db.topic.findUnique({
      where: {
        name_courseId: {
          name,
          courseId: id,
        },
      },
    });

    if (existing) {
      return NextResponse.json(
        { error: "This topic already exists" },
        { status: 409 },
      );
    }

    const topic = await db.topic.create({
      data: {
        name,
        courseId: id,
      },
    });

    return NextResponse.json({ topic }, { status: 201 });
  } catch (error) {
    console.error("Topic creation error:", error);
    return NextResponse.json(
      { error: "Unable to create topic" },
      { status: 500 },
    );
  }
}
