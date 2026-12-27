import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
export async function GET(){
 const user=await getSession();if(!user)return NextResponse.json({error:"UNAUTHORIZED"},{status:401});
 const where=user.role==="STUDENT"?{enrollments:{some:{studentId:user.id}}}:user.role==="INSTRUCTOR"?{instructorId:user.id}:{};
 const courses=await db.course.findMany({where,include:{_count:{select:{enrollments:true}}},orderBy:{createdAt:"desc"}});
 const courseIds=courses.map(c=>c.id);
 const assessments=await db.assessment.findMany({where:{courseId:{in:courseIds},status:"PUBLISHED"},include:{course:true,questions:true},orderBy:{createdAt:"desc"}});
 const attempts=await db.attempt.findMany({where:user.role==="STUDENT"?{studentId:user.id,status:{in:["SUBMITTED","EXPIRED"]}}:{assessment:{courseId:{in:courseIds}}},include:{assessment:true,student:{select:{name:true}}},orderBy:{startedAt:"desc"},take:20});
 const recommendations=user.role==="STUDENT"?await db.recommendation.findMany({where:{studentId:user.id},orderBy:{createdAt:"desc"}}):[];
 const [users,allCourses,allAssessments,submissions,students]=await Promise.all([
  db.user.count(),db.course.count(),db.assessment.count(),db.attempt.count({where:{status:{in:["SUBMITTED","EXPIRED"]}}}),
  db.enrollment.count({where:{courseId:{in:courseIds}}})
 ]);
 const average=attempts.length?Math.round(attempts.reduce((s,a)=>s+(a.percentage||0),0)/attempts.length):0;
 const stats=user.role==="ADMIN"?{users,courses:allCourses,assessments:allAssessments,submissions}:
 user.role==="INSTRUCTOR"?{courses:courses.length,students,assessments:assessments.length,submissions:attempts.length}:
 {courses:courses.length,assessments:assessments.length,completed:attempts.length,average};
 return NextResponse.json({courses,assessments:assessments.map(a=>({...a,questions:undefined})),attempts,recommendations,stats});
}
