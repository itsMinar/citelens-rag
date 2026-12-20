# CiteLens: Requirements

## 1. Project Overview

The project is a document question-answering application that uses Retrieval-Augmented Generation (RAG). Users authenticate, upload documents, retrieve relevant text chunks, and receive answers from an OpenAI language model. Answers may be returned as a complete response or streamed through Server-Sent Events (SSE).

This document distinguishes between requirements for the current implementation and requirements for the production-ready target.

> **Implementation status:** This document captures the original requirements and target scope. The repository now implements the full-stack application; see [README.md](README.md) for the current architecture and quick start. The status table below reflects the current implementation.

## 2. Status Summary

| Area | Status |
|---|---|
| JWT registration and login | Implemented |
| React and Express application structure | Implemented |
| TXT upload and Cloudinary storage | Implemented |
| PDF and DOCX text extraction | Implemented |
| Text chunking | Implemented |
| OpenAI embeddings | Implemented |
| In-memory vector retrieval | Implemented (cosine similarity; MongoDB-backed storage when configured) |
| Non-streaming RAG query | Implemented |
| SSE RAG streaming | Implemented |
| Health check | Implemented (health, liveness, readiness) |
| Persistent document and vector storage | Implemented with MongoDB; in-memory fallback for development and tests |
| Document listing and deletion | Implemented |
| Retrieval reranking and hybrid search | Not implemented (target) |
| Evaluation framework | Not implemented (target) |
| API keys and role-based access | Not implemented (target) |
| Complete frontend/API integration | Implemented |
| Automated tests | Implemented (33 backend + 55 frontend) |
| Frontend design system (React 19 + Tailwind CSS 4) | Implemented |
| Production hardening (Helmet, CORS, rate limits, Zod, Pino logs) | Implemented |

## 3. Functional Requirements

### 3.1 Authentication

- **FR-AUTH-1:** Users must be able to register with an email and password.
- **FR-AUTH-2:** Passwords must be hashed with bcrypt before storage.
- **FR-AUTH-3:** Users must be able to log in and receive a JWT.
- **FR-AUTH-4:** Protected document and query endpoints must require a valid bearer token.
- **FR-AUTH-5:** Tokens must expire and invalid or missing tokens must receive a clear error response.
- **FR-AUTH-6 (Target):** Support logout/session invalidation, API keys, and role-based access.

### 3.2 Document Ingestion

- **FR-DOC-1:** Authenticated users must be able to upload PDF, TXT, and DOCX files.
- **FR-DOC-2:** The server must validate file presence and supported file type.
- **FR-DOC-3 (Target):** The server must enforce a configurable maximum file size and reject unsupported or unsafe files.
- **FR-DOC-4:** TXT files must have their text extracted and indexed.
- **FR-DOC-5:** PDF and DOCX files must have text extracted by format-specific processors.
- **FR-DOC-6:** Extracted text must be split into chunks of approximately 500 characters with overlap.
- **FR-DOC-7:** Each chunk must retain document ID, filename, and chunk index metadata.
- **FR-DOC-8 (Target):** The system must persist document records and remove them, including their chunks, through a delete operation.
- **FR-DOC-9 (Target):** Document processing must report accepted, processing, processed, and failed states.

### 3.3 Retrieval

- **FR-RTR-1:** Document chunks and user queries must use the same embedding model.
- **FR-RTR-2:** The system must retrieve the five most similar chunks for a query.
- **FR-RTR-3:** Retrieval must use cosine similarity over stored embeddings.
- **FR-RTR-4 (Target):** Vector storage must be persistent and isolated by user and document.
- **FR-RTR-5 (Target):** Support configurable top-k values and minimum similarity thresholds.
- **FR-RTR-6 (Target):** Support reranking and optional hybrid vector/BM25 search.

### 3.4 Generation

- **FR-GEN-1:** The system must generate answers with `gpt-4o-mini`.
- **FR-GEN-2:** Prompts must include retrieved context and the user's question.
- **FR-GEN-3:** Answers must identify source content or document metadata.
- **FR-GEN-4:** The system must provide a non-streaming query response.
- **FR-GEN-5:** The system must provide token-level SSE streaming through `/api/queries/stream`.
- **FR-GEN-6 (Target):** Use grounded prompting that avoids unsupported answers when context is insufficient.
- **FR-GEN-7 (Target):** Support provider/model configuration without code changes.

### 3.5 Frontend

- **FR-UI-1:** The frontend must provide login and registration screens.
- **FR-UI-2:** The frontend must provide document upload and document list views.
- **FR-UI-3:** The frontend must provide a query interface with streaming and non-streaming modes.
- **FR-UI-4:** Loading, success, and error states must be visible to users.
- **FR-UI-5 (Target):** All frontend requests must use the Express API routes and a shared API base URL.
- **FR-UI-6 (Target):** The streaming client must render tokens incrementally and stop cleanly on completion or errors.
- **FR-UI-7 (Target):** Users must be able to cancel an in-progress query.

### 3.6 Evaluation

- **FR-EVAL-1 (Target):** Maintain a test set containing questions, answers, and expected source documents.
- **FR-EVAL-2 (Target):** Measure retrieval precision, recall, MRR, and answer relevance.
- **FR-EVAL-3 (Target):** Measure context precision, context recall, and faithfulness.
- **FR-EVAL-4 (Target):** Track latency, token usage, cost, and failure rates.
- **FR-EVAL-5 (Target):** Produce repeatable evaluation reports for a release or configuration change.

## 4. API Requirements

The current Express API must expose:

| Method | Endpoint | Purpose | Current status |
|---|---|---|---|
| `POST` | `/api/auth/register` | Register user | Implemented |
| `POST` | `/api/auth/login` | Authenticate user | Implemented |
| `POST` | `/api/documents/upload` | Upload and index document | Partial |
| `GET` | `/api/documents` | List user's documents | Targeted |
| `DELETE` | `/api/documents/:id` | Delete document and chunks | Targeted |
| `POST` | `/api/queries` | Generate an answer | Implemented |
| `POST` | `/api/queries/stream` | Stream an answer using SSE | Implemented |
| `GET` | `/api/health` | Report service health | Implemented |

API errors must use JSON responses with an appropriate HTTP status, a stable `error` or `message` field, and no sensitive server details.

## 5. Technical Stack

### Current Implementation

- **Backend:** Node.js 18+, Express.js
- **Frontend:** React 18, Vite
- **Authentication:** JWT and bcrypt
- **File Upload:** Multer
- **Cloud Storage:** Cloudinary
- **Embeddings:** OpenAI `text-embedding-ada-002`
- **Generation:** OpenAI `gpt-4o-mini`
- **Retrieval:** In-memory chunk storage and cosine similarity
- **Streaming:** Server-Sent Events

### Target Production Stack

- **Database:** MongoDB or PostgreSQL
- **Vector Store:** Qdrant, PostgreSQL pgvector, Pinecone, or Weaviate
- **PDF Extraction:** pdfjs-dist or a maintained equivalent
- **DOCX Extraction:** mammoth or docx
- **Observability:** Structured logs and health/metrics endpoints
- **Deployment:** Docker with separate frontend and backend configuration
- **Testing:** Vitest/Jest and Supertest for backend, React Testing Library for frontend

## 6. Non-Functional Requirements

- **NFR-SEC-1:** The JWT secret must come from environment configuration and must not use a fallback secret outside local development.
- **NFR-SEC-2:** Stored user passwords must never be returned or logged.
- **NFR-SEC-3:** Cross-user document and chunk access must be prevented.
- **NFR-SEC-4:** File uploads must be size-limited and type/content validated.
- **NFR-SEC-5:** API keys and secrets must remain in environment variables.
- **NFR-SEC-6:** CORS origins must be restricted in deployed environments.
- **NFR-REL-1:** Processing and provider failures must return clear errors.
- **NFR-REL-2:** Retries or backoff must be used for transient OpenAI and storage failures.
- **NFR-PERF-1:** Non-streaming and streaming retrieval should return source context promptly.
- **NFR-PERF-2:** Streaming responses must begin with the first token as soon as the provider returns it.
- **NFR-SCALE-1:** The system must replace process memory storage before production use.
- **NFR-OBS-1:** The service must expose health checks and structured operational logs.
- **NFR-TEST-1:** Authentication, upload validation, retrieval, and streaming behavior must have automated coverage.

## 7. Data and Configuration

Required backend environment variables:

- `JWT_SECRET`
- `OPENAI_API_KEY`
- `PORT`
- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`

Optional target configuration:

- `EMBEDDING_MODEL`
- `CHAT_MODEL`
- `DOCUMENT_MAX_SIZE`
- `RETRIEVAL_TOP_K`
- `DATABASE_URL`
- `VECTOR_STORE_URL`
- `VECTOR_STORE_TYPE`

## 8. Acceptance Criteria for the Next Release

The next release is acceptable when:

1. Users can register and log in through the Express API.
2. TXT, PDF, and DOCX uploads are extracted, chunked, embedded, and persisted.
3. Documents can be listed and deleted by the owning authenticated user.
4. Queries retrieve chunks belonging to that user's documents and return grounded answers.
5. Streaming and non-streaming query behavior work from the React frontend.
6. No documents or chunks are lost when the backend process restarts.
7. Upload, authentication, query, and health failures have clear automated tests.
8. The frontend and backend build successfully and no known placeholder-only extraction path remains.
