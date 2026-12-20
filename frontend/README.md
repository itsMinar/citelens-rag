# CiteLens — Frontend

A production-ready React frontend for [CiteLens](../README.md), the document Q&A workspace that gives grounded answers with cited sources.

Built with **React 19**, **Vite 8**, **Tailwind CSS 4**, and **React Router 7**, with ESLint, Prettier, and Vitest + React Testing Library.

## Features

- **Authentication** — sign in, create an account, password visibility toggle, session restore on reload, automatic sign-out on expired tokens, and redirect back to the originally requested page.
- **Documents** — drag-and-drop or browse upload with client-side validation (PDF/TXT/DOCX, up to 10 MB), upload progress and cancel, indexed chunk count confirmation, document library with loading/error/empty states, details dialog, and delete confirmation.
- **Ask AI** — question composer with streaming and standard response modes, live incremental token rendering, source citations with similarity scores and expandable excerpts, retry on failure, and cancel for in-flight queries.
- **App shell** — responsive sidebar navigation on desktop and a collapsible menu on mobile.
- **Resilient API layer** — one shared API base URL, consistent error mapping (`error`, `code`, `requestId`, `details`), network error handling, and an incremental SSE parser.

## Tech stack

| Concern    | Choice                                                                                                      |
| ---------- | ----------------------------------------------------------------------------------------------------------- |
| UI         | React 19, Tailwind CSS 4 (`@tailwindcss/vite`), Lucide icons                                                |
| Routing    | React Router 7 (declarative mode)                                                                           |
| Build      | Vite 8                                                                                                      |
| Fonts      | Inter Variable via `@fontsource-variable/inter`                                                             |
| Linting    | ESLint 10 flat config, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`, `eslint-config-prettier` |
| Formatting | Prettier 3 with `prettier-plugin-tailwindcss`                                                               |
| Testing    | Vitest 5, jsdom, React Testing Library, user-event                                                          |
| Container  | Multi-stage Dockerfile (Node build → nginx runtime)                                                         |

## Getting started

Requirements: Node.js 22+ and npm.

```bash
npm install
cp .env.example .env   # optional; sensible defaults apply
npm run dev
```

The dev server runs at <http://localhost:3000>, which matches the backend's default `CORS_ORIGIN`. Start the backend separately on port 8000 (see `backend/README.md`).

## Environment variables

All variables are optional and read at build time by Vite. Copy `.env.example` to `.env` to override.

| Variable                | Default     | Description                                                                                                                                                                                     |
| ----------------------- | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `VITE_API_BASE_URL`     | _(empty)_   | Backend origin. Empty uses same-origin `/api` (Vite dev proxy → `http://localhost:8000`, nginx → `backend:8000`). An origin such as `http://localhost:8000` automatically gets `/api` appended. |
| `VITE_APP_NAME`         | `CiteLens`  | Product name shown in the UI and page title.                                                                                                                                                    |
| `VITE_APP_DESCRIPTION`  | _(default)_ | Tagline shown on the authentication screens.                                                                                                                                                    |
| `VITE_ENABLE_STREAMING` | `true`      | Set to `false` to hide streaming mode and always use standard responses.                                                                                                                        |
| `VITE_SHOW_SOURCES`     | `true`      | Set to `false` to hide the sources panel under answers.                                                                                                                                         |

## Scripts

| Command                | What it does                                                             |
| ---------------------- | ------------------------------------------------------------------------ |
| `npm run dev`          | Start the Vite dev server on port 3000 with an `/api` proxy to port 8000 |
| `npm run build`        | Production build to `dist/` (with source maps)                           |
| `npm run preview`      | Preview the production build locally                                     |
| `npm run lint`         | Run ESLint                                                               |
| `npm run lint:fix`     | Run ESLint with autofix                                                  |
| `npm run format`       | Format with Prettier (Tailwind class sorting included)                   |
| `npm run format:check` | Verify formatting without writing                                        |
| `npm test`             | Run the Vitest suite once                                                |
| `npm run test:watch`   | Run Vitest in watch mode                                                 |
| `npm run check`        | Lint → format check → tests → production build                           |

## Project structure

```
frontend/
├── src/
│   ├── App.jsx                  # Route definitions wrapped in BrowserRouter + AuthProvider
│   ├── main.jsx                 # React root, font and stylesheet imports
│   ├── index.css                # Tailwind import, theme tokens, base styles, utilities
│   ├── config/
│   │   └── env.js               # Typed, normalized access to Vite environment variables
│   ├── context/
│   │   ├── authContext.js       # AuthContext definition
│   │   └── AuthProvider.jsx     # Token persistence, session restore, login/register/logout
│   ├── hooks/
│   │   ├── useAuth.js           # Access the auth context
│   │   ├── useDocuments.js      # Load, add, remove and refresh documents
│   │   └── useQuery.js          # Streaming/standard queries, error state, cancellation
│   ├── lib/
│   │   ├── api.js               # Shared fetch client, endpoints, ApiError, SSE request
│   │   ├── sse.js               # Incremental Server-Sent Events parser
│   │   ├── files.js             # Upload validation mirroring backend limits
│   │   ├── format.js            # Byte, date, score and file type formatters
│   │   └── cn.js                # Conditional class name helper
│   ├── components/
│   │   ├── BrandMark.jsx
│   │   ├── auth/                # AuthLayout, LoginForm, RegisterForm
│   │   ├── layout/              # AppShell, ProtectedRoute, GuestRoute, FullPageLoader
│   │   ├── documents/           # UploadDocument, DocumentList, DocumentDetailsDialog
│   │   ├── query/               # QueryInterface, QueryResult, SourceCard
│   │   └── ui/                  # Button, TextField, Alert, Badge, Spinner, ConfirmDialog
│   └── pages/                   # LoginPage, RegisterPage, DocumentsPage, AskPage, NotFoundPage
├── tests/                       # Vitest + React Testing Library tests (mirrors src/)
├── Dockerfile                   # Build stage + nginx runtime
├── nginx.conf                   # SPA fallback, static caching, /api proxy with SSE support
├── eslint.config.js
├── .prettierrc.json
├── vite.config.js
└── vitest.config.js
```

## Routes

| Path         | Access        | Description                                                      |
| ------------ | ------------- | ---------------------------------------------------------------- |
| `/`          | Any           | Redirects to `/documents` (guests are then sent to `/login`)     |
| `/login`     | Guests only   | Sign-in form; signed-in users are redirected to `/documents`     |
| `/register`  | Guests only   | Registration form                                                |
| `/documents` | Authenticated | Upload area and document library                                 |
| `/ask`       | Authenticated | Question composer, streaming/standard modes, answers and sources |
| `*`          | Any           | Not-found page                                                   |

## Backend API integration

All requests go through `src/lib/api.js` and use `config.apiBaseUrl` (defaults to `/api`).

| Action          | Request                                                 | Response handling                                          |
| --------------- | ------------------------------------------------------- | ---------------------------------------------------------- |
| Register        | `POST /api/auth/register` `{ email, password }`         | Stores `token` and `user` from the response                |
| Sign in         | `POST /api/auth/login` `{ email, password }`            | Stores `token` and `user` from the response                |
| Restore session | `GET /api/auth/me` with `Authorization: Bearer <token>` | Populates `user`; failures clear the stored token          |
| List documents  | `GET /api/documents`                                    | Reads `{ documents: [...] }`                               |
| Upload document | `POST /api/documents/upload` multipart field `file`     | Reads `{ document, chunkCount }` and prepends the document |
| Delete document | `DELETE /api/documents/:id`                             | Removes the document from the list on success              |
| Ask (standard)  | `POST /api/queries` `{ query }`                         | Reads `{ query, answer, sources }`                         |
| Ask (streaming) | `POST /api/queries/stream` `{ query }`                  | Parses SSE events incrementally (see below)                |

### Error handling

Backend errors return `{ error, code, requestId, details? }`. The API client converts these into an `ApiError` carrying `message`, `status`, `code`, `requestId`, and `details`, so components can display the backend's message directly. Network failures become an `ApiError` with `code: "NETWORK_ERROR"`. A `401` on an authenticated request dispatches an `auth:unauthorized` event, and `AuthProvider` clears the session so the user is redirected to `/login` with a return path.

### Streaming events

`POST /api/queries/stream` returns `text/event-stream` with JSON payloads that the SSE parser feeds to `useQuery`:

| Event type | Payload                             | UI effect                                     |
| ---------- | ----------------------------------- | --------------------------------------------- |
| `sources`  | `{ type, sources: [...] }`          | Renders the sources panel                     |
| `token`    | `{ type, content, done: false }`    | Appends `content` to the answer immediately   |
| `done`     | `{ type, content: "", done: true }` | Marks the answer complete                     |
| `error`    | `{ type, error, code, done: true }` | Stops rendering and shows an error with retry |

Cancelling aborts the underlying `fetch`, rejects with `AbortError`, and keeps the partial answer visible with a notice. The parser handles events split across chunks, CRLF and LF line endings, multi-line `data:` fields, and a final event without a trailing blank line.

## Styling

- Tailwind CSS 4 is wired through `@tailwindcss/vite`; there is no `tailwind.config.js`. Design tokens live in `@theme` inside `src/index.css` (Inter font stack, `brand` indigo palette, fade/slide animations).
- Shared primitives in `src/components/ui/` keep spacing, focus rings, and color contrast consistent. Interactive elements have visible focus styles and `aria` labels where icons stand alone.
- Prettier's Tailwind plugin sorts utility classes automatically; run `npm run format` after editing markup.

## Testing

Tests live in `tests/` and run in jsdom via Vitest:

- `tests/lib/sse.test.js` — chunk boundaries, CRLF, multi-line data, flush and malformed payloads.
- `tests/lib/api.test.js` — URL building, auth headers, multipart upload, error mapping, 401 handling, SSE streaming.
- `tests/config/env.test.js` — base URL normalization and feature flags.
- `tests/hooks/useQuery.test.jsx` — incremental streaming, standard mode, error events, cancellation, blank input.
- `tests/hooks/useDocuments.test.jsx` — initial load, error recovery, upload/delete list updates.
- `tests/components/*.test.jsx` — login, registration, upload validation and flow, document list/details/delete, query interface (streaming, cancel, standard, retry).
- `tests/App.test.jsx` — protected/guest routing, session restore, invalid token handling, not-found page.

## Docker

```bash
docker build -t citelens-frontend .
docker run --rm -p 3000:80 citelens-frontend
```

The build stage runs `npm ci && npm run build`. The runtime stage serves `dist/` with nginx, falls back to `index.html` for client-side routes, caches hashed assets, and proxies `/api/` to `http://backend:8000` with buffering disabled so SSE streams pass through. Pass `--build-arg VITE_API_BASE_URL=` (or leave it empty) to control whether the browser calls same-origin `/api` or a backend origin directly.

## Requirements coverage (frontend)

| Requirement | Where it is implemented                                                                           |
| ----------- | ------------------------------------------------------------------------------------------------- |
| FR-UI-1     | `/login` and `/register` pages with `LoginForm` and `RegisterForm`                                |
| FR-UI-2     | `/documents` page with `UploadDocument` and `DocumentList`                                        |
| FR-UI-3     | `/ask` page with `QueryInterface` mode toggle (streaming / standard)                              |
| FR-UI-4     | Loading spinners/skeletons, success alerts, inline and retryable error alerts, empty states       |
| FR-UI-5     | All requests go through `src/lib/api.js` and `config.apiBaseUrl`                                  |
| FR-UI-6     | `useQuery` + `createSseParser` render tokens as they arrive and stop on `done`, `error`, or abort |
| FR-UI-7     | Cancel button aborts the request via `AbortController` and preserves partial output               |
