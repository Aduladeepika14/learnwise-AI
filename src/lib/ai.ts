import { GoogleGenerativeAI } from "@google/generative-ai";
import { z } from "zod";
const questionSchema = z.object({
  questions: z.array(z.object({
    prompt: z.string().min(10),
    options: z.array(z.string()).length(4),
    correctAnswer: z.number().int().min(0).max(3),
    explanation: z.string(),
    difficulty: z.enum(["EASY", "MEDIUM", "HARD"])
  })).min(1)
});
export async function generateQuestions(input: { topic: string; difficulty: string; count: number; material?: string }) {
  if (!process.env.GEMINI_API_KEY) throw new Error("Gemini is not configured. Add GEMINI_API_KEY to .env.local.");
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  const model = genAI.getGenerativeModel({ model: process.env.GEMINI_MODEL || "gemini-1.5-flash", generationConfig: { responseMimeType: "application/json", temperature: 0.4 } });
  const prompt = `Create ${input.count} original four-option MCQ questions for topic "${input.topic}" at ${input.difficulty} difficulty. ${input.material ? `Base them on this learning material: ${input.material.slice(0,12000)}` : ""}
Return ONLY JSON matching {"questions":[{"prompt":"...","options":["A","B","C","D"],"correctAnswer":0,"explanation":"...","difficulty":"${input.difficulty}"}]}. correctAnswer is the zero-based correct option index. Ensure one unambiguously correct answer.`;
  const result = await model.generateContent(prompt);
  const parsed = JSON.parse(result.response.text());
  return questionSchema.parse(parsed).questions;
}
