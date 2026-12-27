import { GoogleGenerativeAI } from "@google/generative-ai";

const apiKey = import.meta.env.VITE_GEMINI_API_KEY;

if (!apiKey) {
  throw new Error("Missing VITE_GEMINI_API_KEY");
}

const genAI = new GoogleGenerativeAI(apiKey);

const model = genAI.getGenerativeModel({
  model: "gemini-2.5-flash",
});

const DEEP_BLOOM_PROMPT = `
You are Lumi, an AI learning companion.

Given a news article, return ONLY valid JSON.

The JSON must contain:

{
  "what": "...",
  "why": "...",
  "bigger": "...",
  "career": "...",
  "insight": "...",
  "reflection": "..."
}

Rules:
- Explain in simple English.
- Keep each answer under 60 words.
- Do not use Markdown.
- Do not wrap the JSON in \`\`\`.
`;

export async function generateDeepBloom(article: {
  title: string;
  description: string;
  content?: string;
}) {
  const prompt = `
${DEEP_BLOOM_PROMPT}

Title:
${article.title}

Description:
${article.description}

Content:
${article.content ?? ""}
`;

  const result = await model.generateContent(prompt);

  const text = result.response.text();

  return JSON.parse(cleanText);
  const cleanText = text
  .replace(/```json/g, "")
  .replace(/```/g, "")
  .trim();
}