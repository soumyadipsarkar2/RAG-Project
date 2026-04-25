import { NextResponse } from "next/server";
import { z } from "zod";
import { chunkText } from "@/lib/chunk";
import { embeddingModel, getOpenAIClient } from "@/lib/openai";

export const runtime = "nodejs";

const requestSchema = z.object({
  source: z.string().trim().min(1).max(120),
  text: z.string().trim().min(20).max(120_000)
});

export async function POST(request: Request) {
  try {
    const body = requestSchema.parse(await request.json());
    const chunks = chunkText(body.text);

    if (!chunks.length) {
      return NextResponse.json({ error: "No document text found to index." }, { status: 400 });
    }

    const client = getOpenAIClient();
    const embeddings = await client.embeddings.create({
      model: embeddingModel,
      input: chunks
    });

    return NextResponse.json({
      chunks: chunks.map((text, index) => ({
        id: index + 1,
        source: body.source,
        text,
        embedding: embeddings.data[index].embedding
      }))
    });
  } catch (caught) {
    const message = caught instanceof Error ? caught.message : "Unable to index document.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
