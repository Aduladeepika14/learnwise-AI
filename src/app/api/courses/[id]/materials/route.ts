import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import fs from "fs/promises";
import path from "path";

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

    const materials = await db.material.findMany({
      where: { courseId: id },
      orderBy: { createdAt: "desc" },
    });

    const canManageMaterials =
      user.role === "ADMIN" ||
      (user.role === "INSTRUCTOR" && course.instructorId === user.id);

    return NextResponse.json({
      materials,
      canManageMaterials,
    });
  } catch (error) {
    console.error("Material loading error:", error);

    return NextResponse.json(
      { error: "Unable to load materials" },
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
        { error: "You are not allowed to upload materials" },
        { status: 403 },
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");
    const title = String(formData.get("title") || "").trim();
    const description = String(formData.get("description") || "").trim();

    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json(
        { error: "Please select a file" },
        { status: 400 },
      );
    }

    if (!title) {
      return NextResponse.json(
        { error: "Material title is required" },
        { status: 400 },
      );
    }

    const allowedTypes = [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/vnd.ms-powerpoint",
      "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      "video/mp4",
    ];

    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { error: "Only PDF, Word, PowerPoint, and MP4 files are allowed" },
        { status: 400 },
      );
    }

    const maxSize = 20 * 1024 * 1024;

    if (file.size > maxSize) {
      return NextResponse.json(
        { error: "File size must be less than 20 MB" },
        { status: 400 },
      );
    }

    const uploadDirectory = path.join(process.cwd(), "public", "uploads");

    await fs.mkdir(uploadDirectory, { recursive: true });

    const extension = path.extname(file.name);
    const safeFileName = `${Date.now()}-${crypto.randomUUID()}${extension}`;
    const filePath = path.join(uploadDirectory, safeFileName);

    const bytes = await file.arrayBuffer();
    await fs.writeFile(filePath, Buffer.from(bytes));

    const material = await db.material.create({
      data: {
        title,
        description: description || null,
        fileUrl: `/uploads/${safeFileName}`,
        mimeType: file.type,
        courseId: id,
        uploadedById: user.id,
      },
    });

    return NextResponse.json({ material }, { status: 201 });
  } catch (error) {
    console.error("Material upload error:", error);

    return NextResponse.json(
      { error: "Unable to upload material" },
      { status: 500 },
    );
  }
}
