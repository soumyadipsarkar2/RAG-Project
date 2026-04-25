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
    const contentType = request.headers.get("content-type") ?? "";

    if (contentType.includes("multipart/form-data")) {
      const form = await request.formData();
      const files = form.getAll("files").filter((value): value is File => value instanceof File);

      if (!files.length) {
        return NextResponse.json({ error: "No files uploaded." }, { status: 400 });
      }

      const filePayloads = await Promise.all(
        files.map(async (file) => ({
          source: (file.name || "Untitled").slice(0, 120),
          text: (await file.text()).trim()
        }))
      );

      const perChunkSource: string[] = [];
      const allChunks: string[] = [];

      for (const payload of filePayloads) {
        if (payload.text.length < 20) {
          continue;
        }
        const chunks = chunkText(payload.text);
        for (const chunk of chunks) {
          allChunks.push(chunk);
          perChunkSource.push(payload.source);
        }
      }

      if (!allChunks.length) {
        return NextResponse.json(
          { error: "Uploaded files did not contain enough text to index." },
          { status: 400 }
        );
      }

      const client = getOpenAIClient();
      const embeddings = await client.embeddings.create({
        model: embeddingModel,
        input: allChunks
      });

      return NextResponse.json({
        chunks: allChunks.map((text, index) => ({
          id: index + 1,
          source: perChunkSource[index],
          text,
          embedding: embeddings.data[index].embedding
        }))
      });
    }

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
