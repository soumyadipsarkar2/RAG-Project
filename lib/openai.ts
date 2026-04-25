import OpenAI from "openai";

export const embeddingModel = "text-embedding-3-small";
export const chatModel = "gpt-4o-mini";

export function getOpenAIClient() {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error("Missing OPENAI_API_KEY. Add it in .env.local and in Vercel project settings.");
  }

  return new OpenAI({
    apiKey: process.env.OPENAI_API_KEY
  });
}
