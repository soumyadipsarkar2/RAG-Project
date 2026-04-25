import { NextResponse } from "next/server";
import { z } from "zod";
import { embeddingModel, getOpenAIClient } from "@/lib/openai";

export const runtime = "nodejs";

const requestSchema = z.object({
  question: z.string().trim().min(1).max(2000)
});

export async function POST(request: Request) {
  try {
    const body = requestSchema.parse(await request.json());
    const client = getOpenAIClient();
    const embedding = await client.embeddings.create({
      model: embeddingModel,
      input: body.question
    });

    return NextResponse.json({
      embedding: embedding.data[0].embedding
    });
  } catch (caught) {
    const message = caught instanceof Error ? caught.message : "Unable to embed question.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
