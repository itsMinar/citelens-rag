# CiteLens Backend (Express.js)

Production-hardened Express backend for [CiteLens](../README.md), the document question-answering workspace with grounded, cited answers.

## Features

- **Layered architecture**: routes → controllers → services → repositories
- **Authentication**: JWT bearer tokens, bcrypt password hashing, constant-time-ish login handling
- **Document ingestion**: PDF, TXT, and DOCX text extraction, overlapping chunking, batched OpenAI embeddings, optional Cloudinary storage
- **RAG querying**: user-isolated vector retrieval, grounded prompts, non-streaming answers, and SSE token streaming
- **Persistence**: MongoDB via Mongoose when `DATABASE_URL` is set; in-memory repositories for local dev/tests
- **Security**: Helmet, configurable CORS, rate limiting (global + auth + query), input validation with Zod, file size/type/content validation, no sensitive error leakage
- **Observability**: structured JSON logs (Pino) with request IDs, health/liveness/readiness probes
- **Operations**: graceful shutdown, Dockerfile, centralized error handling
- **Quality**: ESLint (flat config), Prettier, Vitest + Supertest test suite

## Requirements

- Node.js 22+
- MongoDB (required in production)
- OpenAI API key
- Cloudinary account (required in production)

## Project Structure

```
backend/
├── src/
│   ├── app.js                  # Express app wiring and middleware
│   ├── server.js               # HTTP server bootstrap and graceful shutdown
│   ├── config/                 # Environment, logger, DB, OpenAI, Cloudinary
│   ├── constants/              # Shared constants
│   ├── controllers/            # Request/response handlers
│   ├── middleware/             # Auth, validation, upload, rate limiting, errors, logging
│   ├── models/                 # Mongoose schemas
│   ├── repositories/
│   │   ├── memory/             # In-memory fallback repositories
│   │   └── mongo/              # MongoDB repositories
│   ├── routes/                 # API route definitions
│   ├── services/               # Business logic (auth, documents, embeddings, RAG, storage)
│   ├── utils/                  # ApiError, chunking, cosine similarity, retry, error mapping
│   └── validators/             # Zod request schemas
├── tests/                      # Vitest + Supertest tests
├── eslint.config.js
├── .prettierrc.json
├── .editorconfig
├── Dockerfile
└── .env.example
```

## Getting Started

```bash
cd backend
cp .env.example .env   # fill in required values
npm install
npm run dev
```

The API is served at `http://localhost:8000/api` by default.

### Environment Variables

See `.env.example` for the complete list. Key variables:

| Variable                | Required in production | Description                                            |
| ----------------------- | ---------------------- | ------------------------------------------------------ |
| `NODE_ENV`              | Yes                    | `development`, `test`, or `production`                 |
| `PORT`                  | No                     | Server port (default `8000`)                           |
| `JWT_SECRET`            | Yes                    | At least 32 characters; no production fallback         |
| `JWT_EXPIRES_IN`        | No                     | Token lifetime (default `24h`)                         |
| `OPENAI_API_KEY`        | Yes                    | OpenAI API key                                         |
| `EMBEDDING_MODEL`       | No                     | Default `text-embedding-ada-002`                       |
| `LLM_MODEL`             | No                     | Default `gpt-4o-mini`                                  |
| `DATABASE_URL`          | Yes                    | MongoDB connection string                              |
| `CLOUDINARY_CLOUD_NAME` | Yes                    | Cloudinary cloud name                                  |
| `CLOUDINARY_API_KEY`    | Yes                    | Cloudinary API key                                     |
| `CLOUDINARY_API_SECRET` | Yes                    | Cloudinary API secret                                  |
| `CORS_ORIGIN`           | No                     | Comma-separated origins; `*` is rejected in production |
| `UPLOAD_MAX_SIZE_MB`    | No                     | Max upload size (default `10`)                         |
| `RETRIEVAL_TOP_K`       | No                     | Chunks retrieved per query (default `5`)               |
| `RETRIEVAL_MIN_SCORE`   | No                     | Minimum cosine similarity (default `0`)                |
| `RATE_LIMIT_MAX`        | No                     | Global requests per window per IP                      |
| `AUTH_RATE_LIMIT_MAX`   | No                     | Auth requests per window per IP                        |
| `QUERY_RATE_LIMIT_MAX`  | No                     | Query requests per window per IP                       |

In `production`, startup fails fast if `JWT_SECRET`, `OPENAI_API_KEY`, `DATABASE_URL`, or Cloudinary credentials are missing. In development/test, storage falls back to in-memory repositories and `DATABASE_URL` is optional.

## Scripts

| Command                | Description                 |
| ---------------------- | --------------------------- |
| `npm run dev`          | Start with Node watch mode  |
| `npm start`            | Start production server     |
| `npm run lint`         | Run ESLint                  |
| `npm run lint:fix`     | Auto-fix ESLint issues      |
| `npm run format`       | Format with Prettier        |
| `npm run format:check` | Verify formatting           |
| `npm test`             | Run test suite              |
| `npm run test:watch`   | Run tests in watch mode     |
| `npm run check`        | Lint + format check + tests |

## API

Base path: `/api`

| Method   | Endpoint            | Auth | Description                                    |
| -------- | ------------------- | ---- | ---------------------------------------------- |
| `POST`   | `/auth/register`    | No   | Register with email/password                   |
| `POST`   | `/auth/login`       | No   | Login and receive a JWT                        |
| `GET`    | `/auth/me`          | Yes  | Current authenticated user                     |
| `GET`    | `/documents`        | Yes  | List the user's documents                      |
| `POST`   | `/documents/upload` | Yes  | Upload and index a PDF/TXT/DOCX (`file` field) |
| `DELETE` | `/documents/:id`    | Yes  | Delete a document, its chunks, and stored file |
| `POST`   | `/queries`          | Yes  | Answer a question (non-streaming)              |
| `POST`   | `/queries/stream`   | Yes  | Answer a question via SSE streaming            |
| `GET`    | `/health`           | No   | Service health                                 |
| `GET`    | `/health/live`      | No   | Liveness probe                                 |
| `GET`    | `/health/ready`     | No   | Readiness probe (includes database status)     |

### Error Format

All errors return JSON:

```json
{
  "error": "Validation failed",
  "code": "VALIDATION_ERROR",
  "details": [{ "source": "body", "path": "email", "message": "Invalid email address" }],
  "requestId": "7c8e2f1a-..."
}
```

Internal errors return a generic message; details are logged server-side only.

### Streaming Format (SSE)

`POST /api/queries/stream` responds with `text/event-stream` and events of the form:

```text
data: {"type":"sources","sources":[...]}

data: {"type":"token","content":"Hello","done":false}

data: {"type":"done","content":"","done":true}
```

On mid-stream failure an `error` event is emitted before closing:

```text
data: {"type":"error","error":"The AI provider is unavailable","code":"AI_PROVIDER_ERROR","done":true}
```

## Storage Modes

- **MongoDB** (`DATABASE_URL` set): users, documents, and chunks are persisted in MongoDB. Retrieval filters chunks by the authenticated user.
- **In-memory** (`DATABASE_URL` unset, dev/test only): data is lost on restart. Startup logs a warning. This mode is rejected for `NODE_ENV=production`.

## Docker

```bash
docker build -t citelens-backend .
docker run --env-file .env -p 8000:8000 citelens-backend
```

The container runs as a non-root user and exposes a health check at `/api/health/live`.

## Testing

Tests mock OpenAI and disable Cloudinary/DATABASE_URL through `vitest.config.js`, so they run without external services:

```bash
npm test
```

Coverage includes health/security headers, auth flows and validation, upload validation, document listing/deletion and per-user isolation, retrieval scoping, non-streaming answers, SSE streaming (including failure events), and utility functions.
