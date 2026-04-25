export type IndexChunk = {
  id: number;
  source: string;
  text: string;
  embedding: number[];
};

export type RetrievedChunk = IndexChunk & {
  score: number;
};

export type Citation = {
  source: string;
  chunkId: number;
  score: number;
  preview: string;
};

export type ChatMessage = {
  role: "user" | "assistant";
  content: string;
  citations: Citation[];
};

export type IngestResponse =
  | {
      chunks: IndexChunk[];
      error?: never;
    }
  | {
      chunks?: never;
      error: string;
    };
