import { PrismaClient, Role, Difficulty, QuestionStatus, AssessmentStatus } from "@prisma/client";
import bcrypt from "bcryptjs";
const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash("Demo@12345", 10);
  const admin = await prisma.user.upsert({ where: { email: "admin@learnwise.demo" }, update: {}, create: { name: "Platform Admin", email: "admin@learnwise.demo", passwordHash, role: Role.ADMIN } });
  const instructor = await prisma.user.upsert({ where: { email: "instructor@learnwise.demo" }, update: {}, create: { name: "Aarav Sharma", email: "instructor@learnwise.demo", passwordHash, role: Role.INSTRUCTOR } });
  const student = await prisma.user.upsert({ where: { email: "student@learnwise.demo" }, update: {}, create: { name: "Maya Patel", email: "student@learnwise.demo", passwordHash, role: Role.STUDENT } });
  const course = await prisma.course.upsert({ where: { code: "CS101" }, update: {}, create: { title: "Programming Fundamentals", code: "CS101", description: "Core programming concepts with JavaScript.", instructorId: instructor.id } });
  await prisma.enrollment.upsert({ where: { studentId_courseId: { studentId: student.id, courseId: course.id } }, update: {}, create: { studentId: student.id, courseId: course.id } });
  const topics = [];
  for (const name of ["Variables & Data Types", "Control Flow", "Functions", "Arrays"]) {
    topics.push(await prisma.topic.upsert({ where: { name_courseId: { name, courseId: course.id } }, update: {}, create: { name, courseId: course.id } }));
  }
  const questionSeeds = [
    { prompt: "Which keyword declares a block-scoped variable that can be reassigned?", options: ["const", "let", "static", "final"], correctAnswer: 1, explanation: "let declares a block-scoped, reassignable variable.", topicId: topics[0].id, difficulty: Difficulty.EASY },
    { prompt: "Which value represents the absence of an assigned value?", options: ["0", "false", "undefined", "NaN"], correctAnswer: 2, explanation: "undefined is the default value of an uninitialized variable.", topicId: topics[0].id, difficulty: Difficulty.EASY },
    { prompt: "Which construct repeats while a condition is true?", options: ["if", "while", "switch", "return"], correctAnswer: 1, explanation: "A while loop repeats as long as its condition evaluates to true.", topicId: topics[1].id, difficulty: Difficulty.EASY },
    { prompt: "What does a function parameter represent?", options: ["A returned value", "An input variable", "A loop", "A class"], correctAnswer: 1, explanation: "Parameters receive values passed to a function.", topicId: topics[2].id, difficulty: Difficulty.MEDIUM },
    { prompt: "Which array method creates a new array by transforming each element?", options: ["push", "pop", "map", "join"], correctAnswer: 2, explanation: "map returns a new array containing callback results.", topicId: topics[3].id, difficulty: Difficulty.MEDIUM }
  ];
  const questions = [];
  for (const q of questionSeeds) {
    const existing = await prisma.question.findFirst({ where: { prompt: q.prompt } });
    questions.push(existing ?? await prisma.question.create({ data: { ...q, status: QuestionStatus.APPROVED, source: "SEED" } }));
  }
  const assessment = await prisma.assessment.findFirst({ where: { title: "JavaScript Foundations Quiz", courseId: course.id } }) ??
    await prisma.assessment.create({ data: { title: "JavaScript Foundations Quiz", description: "A short check of core JavaScript concepts.", durationMinutes: 20, passingMarks: 60, totalMarks: 5, status: AssessmentStatus.PUBLISHED, courseId: course.id } });
  for (const q of questions) await prisma.assessmentQuestion.upsert({ where: { assessmentId_questionId: { assessmentId: assessment.id, questionId: q.id } }, update: {}, create: { assessmentId: assessment.id, questionId: q.id, marks: 1 } });
  // One completed sample result makes the student analytics dashboard immediately useful.
  const oldAttempt = await prisma.attempt.findUnique({ where: { assessmentId_studentId: { assessmentId: assessment.id, studentId: student.id } } });
  if (!oldAttempt) {
    const attempt = await prisma.attempt.create({ data: { assessmentId: assessment.id, studentId: student.id, startedAt: new Date(Date.now()-3600000), endsAt: new Date(Date.now()-2400000), submittedAt: new Date(Date.now()-2400000), status: "SUBMITTED", score: 2, percentage: 40, passed: false } });
    for (let i=0; i<questions.length; i++) await prisma.attemptAnswer.create({ data: { attemptId: attempt.id, questionId: questions[i].id, selected: i < 2 ? questions[i].correctAnswer : 0, isCorrect: i < 2, marksAwarded: i < 2 ? 1 : 0 } });
    await prisma.recommendation.create({ data: { studentId: student.id, courseId: course.id, topic: "Control Flow", message: "Your sample performance is below 50% in this topic. Review the control-flow notes and practise conditional and loop questions." } });
  }
  console.log({ admin: admin.email, instructor: instructor.email, student: student.email });
}
main().finally(() => prisma.$disconnect());
