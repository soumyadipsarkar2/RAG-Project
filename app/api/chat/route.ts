import { NextResponse } from "next/server";
import { z } from "zod";
import { claudeChatModel, getClaudeClient, getOpenAIClient, openAIChatModel, parseChatProvider } from "@/lib/llm";

export const runtime = "nodejs";

const contextSchema = z.object({
  id: z.number(),
  source: z.string(),
  text: z.string(),
  embedding: z.array(z.number()),
  score: z.number()
});

const requestSchema = z.object({
  question: z.string().trim().min(1).max(2000),
  contexts: z.array(contextSchema).min(1).max(8),
  provider: z.enum(["openai", "claude"]).optional()
});

export async function POST(request: Request) {
  try {
    const body = requestSchema.parse(await request.json());
    const provider = parseChatProvider(body.provider);

    const contextBlock = body.contexts
      .map((context) => {
        return `[${context.source} | chunk ${context.id} | score ${context.score.toFixed(3)}]\n${context.text}`;
      })
      .join("\n\n---\n\n");

    const systemPrompt =
      "You are a precise RAG assistant. Answer only from the provided context. If the context is insufficient, say what is missing. Cite sources inline using [source, chunk N].";
    const userContent = `Context:\n${contextBlock}\n\nQuestion: ${body.question}`;

    if (provider === "claude") {
      const client = getClaudeClient();
      const completion = await client.messages.create({
        model: claudeChatModel,
        temperature: 0.2,
        max_tokens: 700,
        system: systemPrompt,
        messages: [
          {
            role: "user",
            content: userContent
          }
        ]
      });

      const text =
        completion.content.find((block) => block.type === "text")?.text ?? "No answer was generated.";

      return NextResponse.json({ answer: text });
    }

    const client = getOpenAIClient();
    const completion = await client.chat.completions.create({
      model: openAIChatModel,
      temperature: 0.2,
      messages: [
        {
          role: "system",
          content: systemPrompt
        },
        {
          role: "user",
          content: userContent
        }
      ]
    });

    return NextResponse.json({
      answer: completion.choices[0]?.message.content ?? "No answer was generated."
    });
  } catch (caught) {
    const message = caught instanceof Error ? caught.message : "Unable to generate answer.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
