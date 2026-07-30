# PDF Q&A App

A small RAG (Retrieval-Augmented Generation) project — upload a PDF, ask it questions, get answers pulled straight from the document instead of the model just making things up.

I built this to actually learn how RAG works end to end, not just read about it: parsing PDFs, chunking text, generating embeddings, storing/searching vectors in Postgres, and streaming an LLM's response back to the UI in real time.

![Chat demo](docs/screenshots/chat-screen.png)

## How it works

1. You upload a PDF
2. The backend extracts the text and splits it into overlapping chunks
3. Each chunk gets turned into an embedding (via Ollama) and stored in Postgres using `pgvector`
4. When you ask a question, it's embedded too, and Postgres finds the most similar chunks using cosine distance
5. Those chunks get stuffed into a prompt along with your question, sent to a local LLM, and the answer streams back token by token

## Stack

- **Backend:** NestJS + TypeScript
- **Database:** PostgreSQL with the `pgvector` extension for vector search
- **LLM / embeddings:** Ollama, running locally (`llama3.2` for answers, `nomic-embed-text` for embeddings)
- **Frontend:** Angular, using signals and the newer `@if`/`@for` syntax, with a chat-style UI

## Screenshots

| Upload | Chat |
|---|---|
| ![Upload](docs/screenshots/upload-screen.png) | ![Chat](docs/screenshots/chat-screen.png) |

## Running it yourself

You'll need Node 18+, Postgres 15+, and [Ollama](https://ollama.com) installed locally.

Pull the models first:

ollama pull llama3.2:1b
ollama pull nomic-embed-text

Set up the database:
```sql
CREATE DATABASE pdf_ai;
\c pdf_ai
CREATE EXTENSION vector;

CREATE TABLE document_chunks (
  id SERIAL PRIMARY KEY,
  filename TEXT,
  chunk_index INT,
  content TEXT NOT NULL,
  embedding VECTOR(768) NOT NULL,
  created_at TIMESTAMP DEFAULT now()
);
```

Run the backend:
```bash
cd backend
npm install
cp .env.example .env   # add your real DB credentials here
npm run start:dev
```

Run the frontend (in a separate terminal):
```bash
cd frontend
npm install
ng serve
```

Then open `http://localhost:4200`.

## About deployment

Right now this only runs locally — it depends on Ollama, which needs real CPU/RAM that free hosting tiers don't give you. I'm planning to swap the LLM/embedding calls over to a free hosted API (probably Groq) so the whole thing can actually be deployed and shared as a live link. For now, this repo + the screenshots are the best way to see it in action.

## Things that were harder than expected

- Postgres's `ivfflat` index needs enough rows to build meaningful clusters — with a handful of test rows it was silently returning zero search results, which took a bit to track down
- Getting streaming working end to end (Ollama → NestJS → Angular) meant switching from axios to the native `fetch` API and reading the response as a stream on both sides
- Some PDFs (even ones I generated myself for testing) failed to parse with a `bad XRef entry` error — added proper error handling instead of letting it crash the request

## Possible next steps

- Support multiple documents instead of clearing old ones on every upload
- A proper `documents` table so files can be listed/deleted individually
- Deploy a live version using a hosted LLM API