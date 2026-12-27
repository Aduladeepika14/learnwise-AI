import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { db } from "@/lib/db";
import { createSession } from "@/lib/auth";
export async function POST(req:NextRequest){
 try {
  const body=z.object({email:z.string().email(),password:z.string().min(1)}).parse(await req.json());
  const user=await db.user.findUnique({where:{email:body.email}});
  if(!user||!user.active||!(await bcrypt.compare(body.password,user.passwordHash))) return NextResponse.json({error:"Invalid email or password"},{status:401});
  await createSession(user);
  return NextResponse.json({user:{id:user.id,name:user.name,email:user.email,role:user.role}});
 } catch(e){return NextResponse.json({error:e instanceof Error?e.message:"Invalid request"},{status:400});}
}
