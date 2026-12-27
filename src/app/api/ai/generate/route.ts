import { NextRequest,NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { generateQuestions } from "@/lib/ai";
export async function POST(req:NextRequest){
 try{
  const user=await requireRole(["INSTRUCTOR"]);
  const body=z.object({courseId:z.string(),topic:z.string().min(2),difficulty:z.enum(["EASY","MEDIUM","HARD"]),count:z.number().int().min(1).max(15)}).parse(await req.json());
  const course=await db.course.findFirst({where:{id:body.courseId,instructorId:user.id}});if(!course) return NextResponse.json({error:"Course not found or not assigned to you"},{status:404});
  const generated=await generateQuestions(body);
  const topic=await db.topic.upsert({where:{name_courseId:{name:body.topic,courseId:course.id}},update:{},create:{name:body.topic,courseId:course.id}});
  const questions=await Promise.all(generated.map(q=>db.question.create({data:{...q,topicId:topic.id,status:"PENDING",source:"GEMINI"}})));
  return NextResponse.json({questions});
 }catch(e){const msg=e instanceof Error?e.message:"Generation failed";return NextResponse.json({error:msg},{status:msg==="UNAUTHORIZED"?401:msg==="FORBIDDEN"?403:400});}
}
