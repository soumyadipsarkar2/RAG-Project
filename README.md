# RAG Starter for Vercel

An end-to-end Retrieval-Augmented Generation app built with Next.js, OpenAI embeddings, and a browser-held vector index. It is intentionally database-free so it can be deployed to Vercel quickly, then upgraded later to a persistent vector database.

## Features

- Paste or upload `.txt` and `.md` documents
- Chunk documents server-side
- Generate embeddings with `text-embedding-3-small`
- Store the temporary vector index in browser local storage
- Retrieve top matching chunks with cosine similarity
- Generate grounded answers with citations using `gpt-4o-mini`
- Vercel-ready API routes

## Local Setup

```bash
npm install
cp .env.example .env.local
npm run dev
```

Add your OpenAI API key to `.env.local`, then open `http://localhost:3000`.

## Deploy to Vercel

1. Push this project to GitHub.
2. Import the GitHub repo in Vercel.
3. Add the environment variable `OPENAI_API_KEY`.
4. (Optional) Add the environment variable `ANTHROPIC_API_KEY` to enable Claude answers.
4. Deploy.

## Production Upgrade Ideas

- Replace browser local storage with Pinecone, Supabase pgvector, Upstash Vector, or Vercel Postgres plus pgvector.
- Add authentication and per-user document collections.
- Add PDF parsing through a background ingestion worker.
- Stream chat responses from the API route.
