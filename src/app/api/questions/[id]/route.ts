import { NextRequest,NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
export async function PATCH(req:NextRequest,{params}:{params:Promise<{id:string}>}){
 try{
  const user=await requireRole(["INSTRUCTOR"]);const {id}=await params;const body=await req.json();
  const q=await db.question.findUnique({where:{id},include:{topic:{include:{course:true}}}});
  if(!q||q.topic.course.instructorId!==user.id)return NextResponse.json({error:"Question not found"},{status:404});
  if(!["APPROVED","REJECTED"].includes(body.status))return NextResponse.json({error:"Invalid status"},{status:400});
  return NextResponse.json(await db.question.update({where:{id},data:{status:body.status}}));
 }catch(e){const msg=e instanceof Error?e.message:"Request failed";return NextResponse.json({error:msg},{status:msg==="UNAUTHORIZED"?401:403});}
}
