import Anthropic from "@anthropic-ai/sdk";
import OpenAI from "openai";

export type ChatProvider = "openai" | "claude";

export const embeddingModel = "text-embedding-3-small";
export const openAIChatModel = "gpt-4o-mini";
export const claudeChatModel = "claude-haiku-4-5-20251001";

export function getOpenAIClient() {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error("Missing OPENAI_API_KEY. Add it in .env.local and in Vercel project settings.");
  }

  return new OpenAI({
    apiKey: process.env.OPENAI_API_KEY
  });
}

export function getClaudeClient() {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error("Missing ANTHROPIC_API_KEY. Add it in .env.local and in Vercel project settings.");
  }

  return new Anthropic({
    apiKey: process.env.ANTHROPIC_API_KEY
  });
}

export function parseChatProvider(value: unknown): ChatProvider {
  return value === "claude" ? "claude" : "openai";
}

