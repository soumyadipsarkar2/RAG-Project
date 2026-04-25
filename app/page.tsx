"use client";

import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from "react";
import type { ChatMessage, IndexChunk, IngestResponse } from "@/lib/types";

const INDEX_KEY = "rag-starter-index";
const PROVIDER_KEY = "rag-starter-provider";

function cosineSimilarity(a: number[], b: number[]) {
  let dot = 0;
  let normA = 0;
  let normB = 0;

  for (let index = 0; index < a.length; index += 1) {
    dot += a[index] * b[index];
    normA += a[index] * a[index];
    normB += b[index] * b[index];
  }

  if (!normA || !normB) {
    return 0;
  }

  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

export default function Home() {
  const [title, setTitle] = useState("Knowledge base");
  const [documentText, setDocumentText] = useState("");
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const [chunks, setChunks] = useState<IndexChunk[]>([]);
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [provider, setProvider] = useState<"openai" | "claude">("openai");
  const [isIndexing, setIsIndexing] = useState(false);
  const [isAnswering, setIsAnswering] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const saved = window.localStorage.getItem(INDEX_KEY);
    if (!saved) {
      return;
    }

    try {
      const parsed = JSON.parse(saved) as IndexChunk[];
      setChunks(parsed);
    } catch {
      window.localStorage.removeItem(INDEX_KEY);
    }
  }, []);

  useEffect(() => {
    const saved = window.localStorage.getItem(PROVIDER_KEY);
    if (saved === "claude" || saved === "openai") {
      setProvider(saved);
    }
  }, []);

  const sourceCount = useMemo(() => {
    return new Set(chunks.map((chunk) => chunk.source)).size;
  }, [chunks]);

  async function handleFileUpload(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    if (!files.length) {
      return;
    }

    setUploadedFiles(files);
    if (files[0]?.name) {
      setTitle(files.length === 1 ? files[0].name : `${files.length} uploaded files`);
    }
  }

  async function ingestDocument() {
    setError("");
    setIsIndexing(true);

    try {
      const response = await (async () => {
        if (uploadedFiles.length) {
          const form = new FormData();
          for (const file of uploadedFiles) {
            form.append("files", file, file.name);
          }
          return fetch("/api/ingest", { method: "POST", body: form });
        }

        return fetch("/api/ingest", {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            source: title || "Knowledge base",
            text: documentText
          })
        });
      })();

      const data = (await response.json()) as IngestResponse;
      if (!response.ok || !data.chunks) {
        throw new Error(data.error ?? "Unable to index this document.");
      }

      setChunks(data.chunks);
      window.localStorage.setItem(INDEX_KEY, JSON.stringify(data.chunks));
      setUploadedFiles([]);
      setMessages([
        {
          role: "assistant",
          content: `Indexed ${data.chunks.length} chunks from ${title || "your document"}. Ask a question when ready.`,
          citations: []
        }
      ]);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Indexing failed.");
    } finally {
      setIsIndexing(false);
    }
  }

  function clearIndex() {
    setChunks([]);
    setMessages([]);
    window.localStorage.removeItem(INDEX_KEY);
  }

  async function askQuestion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedQuestion = question.trim();
    if (!trimmedQuestion || !chunks.length) {
      return;
    }

    setError("");
    setIsAnswering(true);
    setQuestion("");

    const userMessage: ChatMessage = {
      role: "user",
      content: trimmedQuestion,
      citations: []
    };
    setMessages((current) => [...current, userMessage]);

    try {
      const embeddingResponse = await fetch("/api/embed-query", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ question: trimmedQuestion })
      });

      const embeddingData = (await embeddingResponse.json()) as {
        embedding?: number[];
        error?: string;
      };

      if (!embeddingResponse.ok || !embeddingData.embedding) {
        throw new Error(embeddingData.error ?? "Unable to embed your question.");
      }

      const matches = chunks
        .map((chunk) => ({
          ...chunk,
          score: cosineSimilarity(embeddingData.embedding as number[], chunk.embedding)
        }))
        .sort((a, b) => b.score - a.score)
        .slice(0, 5);

      const answerResponse = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          question: trimmedQuestion,
          contexts: matches,
          provider
        })
      });

      const answerData = (await answerResponse.json()) as {
        answer?: string;
        error?: string;
      };

      if (!answerResponse.ok || !answerData.answer) {
        throw new Error(answerData.error ?? "Unable to answer this question.");
      }

      setMessages((current) => [
        ...current,
        {
          role: "assistant",
          content: answerData.answer as string,
          citations: matches.map((match) => ({
            source: match.source,
            chunkId: match.id,
            score: match.score,
            preview: match.text.slice(0, 220)
          }))
        }
      ]);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Question failed.");
    } finally {
      setIsAnswering(false);
    }
  }

  return (
    <main className="shell">
      <header className="topbar">
        <div className="brand">
          <div className="mark">R</div>
          <div>
            <h1>RAG Workspace</h1>
            <p>Upload knowledge, retrieve context, answer with citations.</p>
          </div>
        </div>
        <div className="status">
          <label className="field" style={{ minWidth: 180 }}>
            <span>Answer model</span>
            <select
              value={provider}
              onChange={(event) => {
                const next = event.target.value === "claude" ? "claude" : "openai";
                setProvider(next);
                window.localStorage.setItem(PROVIDER_KEY, next);
              }}
            >
              <option value="openai">OpenAI</option>
              <option value="claude">Claude</option>
            </select>
          </label>
          <div className="stat">
            <strong>{chunks.length}</strong>
            <span>Chunks</span>
          </div>
          <div className="stat">
            <strong>{sourceCount}</strong>
            <span>Sources</span>
          </div>
          <div className="stat">
            <strong>{messages.length}</strong>
            <span>Messages</span>
          </div>
        </div>
      </header>

      <div className="workspace">
        <aside className="panel ingest">
          <div className="section-title">
            <div>
              <h2>Knowledge</h2>
              <p>Paste text or upload Markdown and text files.</p>
            </div>
            <span className="pill">Vercel ready</span>
          </div>

          <label className="field">
            <span>Source title</span>
            <input
              type="text"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Product docs, policy, notes..."
            />
          </label>

          <label className="file-input">
            <span className="muted">Upload `.txt` or `.md`</span>
            <input type="file" accept=".txt,.md,text/plain,text/markdown" multiple onChange={handleFileUpload} />
          </label>

          {uploadedFiles.length ? (
            <div className="muted" style={{ fontSize: 13, lineHeight: 1.4 }}>
              Selected {uploadedFiles.length} file{uploadedFiles.length === 1 ? "" : "s"}:{" "}
              {uploadedFiles.map((file) => file.name).join(", ")}
            </div>
          ) : null}

          <label className="field">
            <span>Document text</span>
            <textarea
              value={documentText}
              onChange={(event) => setDocumentText(event.target.value)}
              placeholder="Paste your docs here, then index them."
            />
          </label>

          {error ? <div className="error">{error}</div> : null}

          <div className="actions">
            <button
              className="btn"
              onClick={ingestDocument}
              disabled={isIndexing || (!uploadedFiles.length && documentText.trim().length < 20)}
            >
              {isIndexing ? "Indexing..." : "Index"}
            </button>
            <button className="btn secondary" onClick={clearIndex} disabled={!chunks.length || isIndexing || isAnswering}>
              Clear
            </button>
          </div>
        </aside>

        <section className="panel chat">
          <div className="messages">
            {messages.length === 0 ? (
              <div className="empty-state">
                <div>
                  <strong>Build a knowledge base first.</strong>
                  <span>Index a document, then ask questions grounded in the retrieved chunks.</span>
                </div>
              </div>
            ) : (
              messages.map((message, index) => (
                <article className={`message ${message.role}`} key={`${message.role}-${index}`}>
                  <div className="bubble">{message.content}</div>
                  {message.citations.length ? (
                    <div className="citations">
                      {message.citations.map((citation) => (
                        <div className="citation" key={`${citation.chunkId}-${citation.score}`}>
                          <strong>
                            {citation.source} · chunk {citation.chunkId} · {Math.round(citation.score * 100)}%
                          </strong>
                          <div>{citation.preview}</div>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </article>
              ))
            )}
          </div>

          <form className="composer" onSubmit={askQuestion}>
            <textarea
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              placeholder={chunks.length ? "Ask a question about your indexed docs..." : "Index a document to unlock chat."}
              disabled={!chunks.length || isAnswering}
            />
            <button className="btn" type="submit" disabled={!chunks.length || !question.trim() || isAnswering}>
              {isAnswering ? "Thinking..." : "Ask"}
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}
