<div align="center">

# CiteLens

**Ask your documents. Get grounded answers you can verify.**

[![Node.js](https://img.shields.io/badge/Node.js-22%2B-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)](https://expressjs.com/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Tested with Vitest](https://img.shields.io/badge/Tested_with-Vitest-6E9F18?logo=vitest&logoColor=white)](https://vitest.dev/)

CiteLens is a full-stack **retrieval-augmented generation (RAG)** workspace. Upload PDF, TXT, or DOCX files, ask questions in plain language, and get answers grounded in your own content — with the exact source passages attached.

</div>

---

## Overview

Generic chat assistants answer from everything they were trained on. CiteLens answers from **your** documents, and shows its work:

- **Grounded answers with citations** — every response is generated from retrieved passages of your documents, and the sources panel lists the exact chunks, their document, and a similarity score.
- **Two ways to read the answer** — stream tokens live as the model writes them (with the option to cancel at any time), or request a standard complete response.
- **Private per-user workspaces** — accounts are isolated: document lists, retrieval, and deletion are scoped to the authenticated owner.
- **Documents that actually get parsed** — real text extraction for PDF, TXT, and DOCX, overlapping chunking, and OpenAI embeddings.
- **Production-minded from the start** — Zod validation, JWT auth, rate limiting, Helmet, structured logs with request IDs, health probes, Docker images, and 88 automated tests.

## Features

### Documents and retrieval

- Upload **PDF, TXT, and DOCX** files (up to 10 MB by default) via drag-and-drop or file browser.
- Format-aware extraction (`pdf-parse` for PDF, `mammoth` for DOCX, UTF-8 for TXT), chunked with overlap.
- Batched OpenAI embeddings (`text-embedding-ada-002`) stored alongside each chunk.
- Cosine-similarity retrieval scoped to the signed-in user, with configurable `top-k` and minimum score.
- Document library with processing status, chunk counts, details view, and confirmed deletion.

### Answers

- Grounded generation with `gpt-4o-mini` using a strict context-only prompt and inline citation markers.
- **Streaming mode** via Server-Sent Events (`/api/queries/stream`): sources are pushed first, then tokens as they arrive.
- **Standard mode** via `/api/queries` for a single JSON response.
- Cancel an in-progress answer without losing the partial output; retry failed requests from the UI.
- Clear empty state when no relevant context is found.

### Account and UI

- Registration and sign-in with email and password; automatic session restore on reload.
- Automatic sign-out when a token expires or becomes invalid, returning the user to the page they originally requested.
- Modern responsive interface built with **React 19**, **Tailwind CSS 4**, and Lucide icons: dark workspace sidebar, mobile navigation, authentication split-screen, loading skeletons, empty states, inline errors, and accessible dialogs.
- Configurable app name, tagline, and feature flags (`VITE_ENABLE_STREAMING`, `VITE_SHOW_SOURCES`).

### Security and operations

- Passwords hashed with bcrypt; short-lived, signed JWTs with issuer and audience checks.
- Per-IP rate limits (global, auth, and query endpoints) and request size limits.
- Strict input validation with Zod and file upload validation (extension, MIME type, size, non-empty content).
- Helmet security headers, allowlisted CORS origins, and error responses that never expose stack traces or secrets.
- Pino structured logs with request IDs, plus `/api/health`, `/api/health/live`, and `/api/health/ready` probes.
- Graceful shutdown on `SIGINT`/`SIGTERM`; non-root Docker runtime.

## Architecture

```text
┌───────────────────────────────┐        JSON + SSE over /api        ┌──────────────────────────────────┐
│  Browser                      │ ─────────────────────────────────> │  Express 5 API                   │
│  React 19 · React Router 7    │ <───────────────────────────────── │  JWT auth · Zod · rate limits    │
│  Tailwind CSS 4 · Vite 8      │                                    │  Helmet · Pino request logging   │
└───────────────────────────────┘                                    └────────────────┬─────────────────┘
                                                                                      │
              ┌───────────────────────────────┬─────────────────────────────────────┼───────────────────────────────┐
              ▼                               ▼                                     ▼                               ▼
     ┌─────────────────┐            ┌──────────────────────┐             ┌──────────────────────┐        ┌──────────────────────┐
     │  OpenAI         │            │  MongoDB + Mongoose  │             │  Cloudinary          │        │  In-memory fallback  │
     │  embeddings +   │            │  users · documents   │             │  optional original   │        │  development & tests │
     │  chat model     │            │  chunks + embeddings │             │  file storage        │        │  only                │
     └─────────────────┘            └──────────────────────┘             └──────────────────────┘        └──────────────────────┘
```

**Query flow:** the user's question is embedded with the same model used for chunks → the top-k most similar chunks belonging to that user are retrieved → the chunks are inserted into a context-only system prompt → the answer is generated (streamed or complete) → sources are returned with filename, chunk index, similarity score, and content.

**Storage:** when `DATABASE_URL` is set, users, documents, and chunks are persisted in MongoDB. Without it (development and tests only), an in-memory repository keeps the app runnable with zero infrastructure. Production startup fails fast when required configuration is missing.

## Tech Stack

| Layer              | Tools                                                                      |
| ------------------ | -------------------------------------------------------------------------- |
| Frontend           | React 19, Vite 8, React Router 7, Tailwind CSS 4, Lucide, Inter Variable   |
| Backend            | Node.js 22+, Express 5, Zod 4, Pino, Helmet, express-rate-limit, Multer    |
| Authentication     | `jsonwebtoken` (JWT), `bcryptjs`                                           |
| Data               | MongoDB with Mongoose; in-memory repositories for development and tests    |
| AI                 | OpenAI `text-embedding-ada-002` (embeddings), `gpt-4o-mini` (generation)   |
| Document parsing   | `pdf-parse` (PDF), `mammoth` (DOCX), UTF-8 (TXT), Cloudinary (file storage) |
| Streaming          | Server-Sent Events (SSE)                                                   |
| Testing            | Vitest 5, Supertest (backend), React Testing Library, user-event (frontend) |
| Quality            | ESLint 10 (flat config), Prettier 3, EditorConfig                          |
| Containerization   | Multi-stage Dockerfiles (Node runtime + nginx for the SPA)                 |

## Repository Structure

```text
citelens/
├── backend/                     # Express 5 REST API (ESM)
│   ├── src/
│   │   ├── app.js               # Express app and middleware wiring
│   │   ├── server.js            # HTTP server, DB connection, graceful shutdown
│   │   ├── config/              # Env schema, logger, DB, OpenAI, Cloudinary
│   │   ├── constants/           # Document statuses and supported MIME types
│   │   ├── controllers/         # Request handlers
│   │   ├── middleware/          # Auth, validation, upload, rate limits, errors, logging
│   │   ├── models/              # Mongoose schemas (User, Document, Chunk)
│   │   ├── repositories/        # memory/ and mongo/ persistence implementations
│   │   ├── routes/              # /auth, /documents, /queries, /health
│   │   ├── services/            # Auth, token, extraction, embedding, storage, RAG
│   │   ├── utils/               # ApiError, chunking, cosine similarity, retry
│   │   └── validators/          # Zod request schemas
│   ├── tests/                   # Vitest + Supertest suite (33 tests)
│   ├── Dockerfile               # Non-root production image with health check
│   ├── .env.example             # Full environment template
│   └── README.md                # Backend guide
├── frontend/                    # React SPA
│   ├── src/
│   │   ├── components/          # ui/, auth/, layout/, documents/, query/
│   │   ├── pages/               # Login, Register, Documents, Ask, NotFound
│   │   ├── hooks/               # useAuth, useDocuments, useQuery
│   │   ├── context/             # AuthProvider and session handling
│   │   ├── lib/                 # API client, SSE parser, upload validation, formatters
│   │   ├── config/              # Typed environment access
│   │   └── index.css            # Tailwind theme tokens and base styles
│   ├── tests/                   # Vitest + React Testing Library suite (55 tests)
│   ├── Dockerfile               # Build stage + nginx runtime
│   ├── nginx.conf               # SPA fallback, caching, /api proxy with SSE support
│   ├── .env.example             # Frontend environment template
│   └── README.md                # Frontend guide
├── DESIGN.md                    # Original design exploration and target architecture
├── REQUIREMENTS.md              # Requirements, acceptance criteria, and status
├── .gitignore
└── README.md
```

## Quick Start

### Prerequisites

- **Node.js 22+** and npm 10+
- **OpenAI API key** (required to embed documents and generate answers)
- Optional for local development: **MongoDB** (otherwise in-memory storage is used) and **Cloudinary** (otherwise original files are not stored remotely)
- Required for production: MongoDB, Cloudinary, and a strong `JWT_SECRET`

### 1. Clone

```bash
git clone https://github.com/<your-username>/citelens.git
cd citelens
```

### 2. Start the backend

```bash
cd backend
cp .env.example .env      # Windows PowerShell: Copy-Item .env.example .env
npm install
npm run dev
```

Edit `backend/.env` before starting:

- Set `JWT_SECRET` to a random string of at least 32 characters and `OPENAI_API_KEY` to your OpenAI key.
- For a quick local run **without MongoDB**, leave `DATABASE_URL` empty (data is kept in memory and resets on restart).
- For a quick local run **without Cloudinary**, leave `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` empty (documents are processed normally, but original files are not stored remotely).

The API is available at <http://localhost:8000/api>, with health checks at `/api/health`, `/api/health/live`, and `/api/health/ready`.

### 3. Start the frontend

In a second terminal:

```bash
cd frontend
cp .env.example .env      # optional; defaults work with the Vite proxy
npm install
npm run dev
```

Open <http://localhost:3000>. The Vite dev server proxies `/api` to `http://localhost:8000`, so no CORS setup is needed. Its port (`3000`) matches the backend's default `CORS_ORIGIN`.

### 4. Try it out

1. Create an account on the **Register** page.
2. Upload a PDF, TXT, or DOCX file from **Documents** and wait for the indexed chunk count.
3. Open **Ask AI**, ask a question, and switch between **Streaming** and **Standard** modes.
4. Expand the source cards to see the passages behind the answer, or press **Cancel** while a response is streaming.

## Configuration

### Backend (`backend/.env`)

See [`backend/.env.example`](backend/.env.example) for the complete list.

| Variable                                       | Default                  | Notes                                                                   |
| ---------------------------------------------- | ------------------------ | ----------------------------------------------------------------------- |
| `NODE_ENV`                                     | `development`            | `development`, `test`, or `production`                                  |
| `PORT`                                         | `8000`                   | API server port                                                         |
| `JWT_SECRET`                                   | —                        | Required in production (32+ characters); dev uses an insecure fallback  |
| `JWT_EXPIRES_IN`                               | `24h`                    | Token lifetime                                                          |
| `OPENAI_API_KEY`                               | —                        | Required in production; needed for ingestion and queries               |
| `EMBEDDING_MODEL`                              | `text-embedding-ada-002` | Embedding model used for both chunks and queries                        |
| `LLM_MODEL`                                    | `gpt-4o-mini`            | Chat model for answer generation                                        |
| `DATABASE_URL`                                 | —                        | MongoDB connection string; required in production, in-memory if unset   |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | — | Required in production; optional in development                          |
| `CORS_ORIGIN`                                  | `http://localhost:3000`  | Comma-separated allowed origins; `*` is rejected in production          |
| `UPLOAD_MAX_SIZE_MB`                           | `10`                     | Maximum upload size                                                     |
| `CHUNK_SIZE` / `CHUNK_OVERLAP`                 | `500` / `50`             | Chunking parameters (characters)                                        |
| `RETRIEVAL_TOP_K`                              | `5`                      | Number of chunks retrieved per query                                    |
| `RETRIEVAL_MIN_SCORE`                          | `0`                      | Minimum cosine similarity for a chunk to be included                    |
| `RATE_LIMIT_MAX`, `AUTH_RATE_LIMIT_MAX`, `QUERY_RATE_LIMIT_MAX` | `300`, `20`, `60`        | Requests per 15-minute window per IP                                    |
| `LOG_LEVEL`                                    | `info`                   | Pino log level                                                          |

### Frontend (`frontend/.env`)

See [`frontend/.env.example`](frontend/.env.example).

| Variable                | Default    | Notes                                                                                              |
| ----------------------- | ---------- | -------------------------------------------------------------------------------------------------- |
| `VITE_API_BASE_URL`     | _(empty)_  | Empty uses same-origin `/api` (Vite proxy in development, nginx in Docker). A backend origin such as `http://localhost:8000` gets `/api` appended automatically. |
| `VITE_APP_NAME`         | `CiteLens` | Product name shown in the UI and page title                                                         |
| `VITE_APP_DESCRIPTION`  | _(tagline)_| Text shown on the authentication screens                                                            |
| `VITE_ENABLE_STREAMING` | `true`     | Set to `false` to hide streaming mode                                                               |
| `VITE_SHOW_SOURCES`     | `true`     | Set to `false` to hide the sources panel                                                            |

## API Reference

Base URL: `/api`. All endpoints except auth and health require `Authorization: Bearer <token>`.

| Method   | Endpoint            | Auth | Description                                                       |
| -------- | ------------------- | ---- | ----------------------------------------------------------------- |
| `POST`   | `/auth/register`    | No   | Create an account; returns `{ token, user }`                       |
| `POST`   | `/auth/login`       | No   | Sign in; returns `{ token, user }`                                 |
| `GET`    | `/auth/me`          | Yes  | Return the current user                                            |
| `GET`    | `/documents`        | Yes  | List the user's documents                                          |
| `POST`   | `/documents/upload` | Yes  | Multipart upload (`file` field); returns the document and chunk count |
| `DELETE` | `/documents/:id`    | Yes  | Delete a document, its chunks, and any stored file                 |
| `POST`   | `/queries`          | Yes  | Answer a question (`{ query }`); returns `{ query, answer, sources }` |
| `POST`   | `/queries/stream`   | Yes  | Answer a question over Server-Sent Events                          |
| `GET`    | `/health`           | No   | Service health                                                     |
| `GET`    | `/health/live`      | No   | Liveness probe                                                     |
| `GET`    | `/health/ready`     | No   | Readiness probe including database state                           |

### Error format

Every error returns JSON with a stable `code` and a `requestId` for log correlation:

```json
{
  "error": "Validation failed",
  "code": "VALIDATION_ERROR",
  "details": [{ "source": "body", "path": "email", "message": "Invalid email address" }],
  "requestId": "7c8e2f1a-..."
}
```

Internal errors return a generic message; details are logged server-side only.

### Streaming format

`POST /api/queries/stream` responds with `text/event-stream`:

```text
data: {"type":"sources","sources":[{"documentId":"...","filename":"handbook.pdf","chunkIndex":0,"score":0.87,"content":"..."}]}

data: {"type":"token","content":"CiteLens ","done":false}

data: {"type":"token","content":"retrieves relevant passages.","done":false}

data: {"type":"done","content":"","done":true}
```

A mid-stream failure emits an error event and closes the stream:

```text
data: {"type":"error","error":"The AI provider is unavailable","code":"AI_PROVIDER_ERROR","done":true}
```

The frontend's incremental parser handles events split across network chunks, CRLF or LF line endings, multi-line data fields, and a trailing event without a final blank line. Aborting the request (the **Cancel** button) keeps the partial answer visible.

## Testing & Quality

Both packages use the same checks: **ESLint + Prettier check + tests (+ production build for the frontend)**.

```bash
# Backend: 33 tests (Vitest + Supertest)
cd backend
npm run check

# Frontend: 55 tests (Vitest + React Testing Library) + production build
cd frontend
npm run check
```

- **Backend tests** mock OpenAI and run against the in-memory repositories, so no external services are needed. Coverage includes health and security headers, auth flows and validation, upload validation, document listing/deletion and user isolation, retrieval scoping, standard answers, SSE streaming and failure events, and utilities (chunking, cosine similarity, retry, error mapping).
- **Frontend tests** cover the SSE parser, API client (URLs, auth headers, multipart upload, error mapping, 401 handling, streaming), environment config, `useQuery` (incremental tokens, errors, cancellation), `useDocuments`, login/register forms, upload validation and flow, document list/details/delete, the query interface (streaming, cancel, standard mode, retry), and app routing/session restore.

Useful scripts:

| Location   | Commands                                                                                  |
| ---------- | ----------------------------------------------------------------------------------------- |
| `backend/` | `npm run dev`, `npm start`, `npm run lint`, `npm run format`, `npm test`, `npm run check` |
| `frontend/`| `npm run dev`, `npm run build`, `npm run preview`, `npm run lint`, `npm run format`, `npm test`, `npm run check` |

## Docker Deployment

Both packages ship multi-stage Dockerfiles. The backend image runs as a non-root user with a health check. The frontend image serves the built SPA with nginx, falls back to `index.html` for client-side routes, caches hashed assets, and proxies `/api/` to `http://backend:8000` with buffering disabled for SSE.

```bash
docker network create citelens

# Backend — provide production values (JWT_SECRET, OPENAI_API_KEY, DATABASE_URL, Cloudinary)
docker build -t citelens-backend ./backend
docker run -d --name backend --network citelens --env-file backend/.env -p 8000:8000 citelens-backend

# Frontend — no build args needed; nginx proxies /api to the backend container
docker build -t citelens-frontend ./frontend
docker run -d --name frontend --network citelens -p 3000:80 citelens-frontend
```

Open <http://localhost:3000>. The frontend container must be on the same Docker network as a backend container named `backend` unless you build it with `VITE_API_BASE_URL` pointing at a public backend origin:

```bash
docker build --build-arg VITE_API_BASE_URL=https://api.example.com -t citelens-frontend ./frontend
```

For production, terminate TLS in front of the frontend, set `NODE_ENV=production`, use a managed MongoDB and Cloudinary account, set `CORS_ORIGIN` to your frontend origin, and keep all secrets in environment variables or a secret manager.

## Security

- Passwords are hashed with bcrypt before storage and never returned by the API or written to logs.
- JWTs are signed with `JWT_SECRET` (no fallback secret in production), verified with issuer and audience, and expire according to `JWT_EXPIRES_IN`.
- Every document and chunk query is filtered by the authenticated user ID, so one account cannot list, retrieve, or delete another account's content.
- Uploads are limited by size, allow only PDF, TXT, and DOCX (by extension and MIME type), and are validated before extraction.
- Request payloads are validated with Zod schemas; errors return structured JSON without internal details.
- HTTP responses include Helmet security headers; CORS is restricted to configured origins; auth, query, and global endpoints are rate-limited.
- Secrets stay in `.env` files excluded from version control; commit only `.env.example` templates.

## Roadmap

CiteLens is production-ready for small and medium teams, with a few deliberate next steps for larger scale:

- **Dedicated vector store** (for example Qdrant or PostgreSQL with pgvector) with ANN indexing to replace in-process cosine similarity over the user's stored chunks.
- **Retrieval tuning** — reranking, hybrid keyword + vector search, and per-workspace retrieval settings.
- **Evaluation suite** — golden questions, expected sources, and metrics for retrieval precision/recall, answer faithfulness, latency, and token cost.
- **API keys and role-based access** for programmatic access and team workspaces.
- **Observability** — metrics and tracing beyond structured logs and health probes.
- **Richer ingestion** — additional formats, OCR for scanned PDFs, and background processing queues for large files.

## Project Documentation

- [`REQUIREMENTS.md`](REQUIREMENTS.md) — functional and non-functional requirements, acceptance criteria, and implementation status.
- [`DESIGN.md`](DESIGN.md) — original design exploration, data models, and target architecture.
- [`backend/README.md`](backend/README.md) — backend architecture, environment variables, scripts, API details, and testing.
- [`frontend/README.md`](frontend/README.md) — frontend structure, routes, styling, API integration, and testing.

## Contributing

Contributions are welcome.

1. Fork the repository and create a branch from `main`.
2. Make your change and add or update tests where it makes sense.
3. Run `npm run check` in `backend/` and `frontend/` (and `npm run format` first).
4. Open a pull request describing the change and how you verified it.

Please do not commit `.env` files or real API keys.

## License

No license file is included yet. Before publishing CiteLens publicly or accepting outside contributions, add a `LICENSE` file of your choice (MIT is a common permissive option) and update this section accordingly.
