import { NextRequest,NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
export async function POST(req:NextRequest,{params}:{params:Promise<{id:string}>}){
 try{
  const user=await requireRole(["STUDENT"]);const {id}=await params;
  const body=z.object({attemptId:z.string(),answers:z.array(z.object({questionId:z.string(),selected:z.number().int().min(0).max(3)}))}).parse(await req.json());
  const attempt=await db.attempt.findFirst({where:{id:body.attemptId,assessmentId:id,studentId:user.id},include:{assessment:{include:{questions:{include:{question:{include:{topic:true}}}}}}}});
  if(!attempt)return NextResponse.json({error:"Attempt not found"},{status:404});
  if(attempt.status!=="IN_PROGRESS")return NextResponse.json({error:"Duplicate submission is not allowed"},{status:409});
  const now=new Date();const total=attempt.assessment.totalMarks;
  const answerMap=new Map(body.answers.map(a=>[a.questionId,a.selected]));
  const graded=attempt.assessment.questions.map(item=>{const selected=answerMap.get(item.questionId)??-1;const correct=selected===item.question.correctAnswer;return {questionId:item.questionId,selected:Math.max(0,selected),isCorrect:correct,marksAwarded:correct?item.marks:0,topic:item.question.topic.name};});
  const score=graded.reduce((s,a)=>s+a.marksAwarded,0);const percentage=total?score/total*100:0;
  // Conditional update makes simultaneous duplicate submissions safe.
  const updated=await db.attempt.updateMany({where:{id:attempt.id,status:"IN_PROGRESS"},data:{status:now>attempt.endsAt?"EXPIRED":"SUBMITTED",submittedAt:now,score,percentage,passed:percentage>=attempt.assessment.passingMarks}});
  if(!updated.count)return NextResponse.json({error:"Attempt has already been submitted"},{status:409});
  await db.$transaction(graded.map(a=>db.attemptAnswer.create({data:{attemptId:attempt.id,questionId:a.questionId,selected:a.selected,isCorrect:a.isCorrect,marksAwarded:a.marksAwarded}})));
  const byTopic=new Map<string,{correct:number;total:number}>();
  for(const a of graded){const x=byTopic.get(a.topic)||{correct:0,total:0};x.total++;if(a.isCorrect)x.correct++;byTopic.set(a.topic,x);}
  for(const [topic,x] of byTopic){const pct=x.correct/x.total*100;if(pct<50)await db.recommendation.create({data:{studentId:user.id,courseId:attempt.assessment.courseId,topic,message:`You scored ${Math.round(pct)}% in ${topic}. Review the related learning materials and practise more questions on this topic.`}});}
  return NextResponse.json({score,total,percentage:Math.round(percentage),passed:percentage>=attempt.assessment.passingMarks});
 }catch(e){const msg=e instanceof Error?e.message:"Submission failed";return NextResponse.json({error:msg},{status:msg==="UNAUTHORIZED"?401:msg==="FORBIDDEN"?403:400});}
}
