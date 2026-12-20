import { Fragment } from "react";
import { BookOpen, RotateCcw, Sparkles } from "lucide-react";
import { config } from "../../config/env.js";
import { Alert } from "../ui/Alert.jsx";
import { Badge } from "../ui/Badge.jsx";
import { Button } from "../ui/Button.jsx";
import { SourceCard } from "./SourceCard.jsx";

const CITATION_PATTERN = /(\[\d+\])/g;
const CITATION_TEST = /^\[\d+\]$/;

function TypingDots() {
  return (
    <span className="inline-flex items-center gap-1" aria-hidden="true">
      {[0, 150, 300].map((delay) => (
        <span
          key={delay}
          className="h-1.5 w-1.5 animate-bounce rounded-full bg-brand-500"
          style={{ animationDelay: `${delay}ms` }}
        />
      ))}
    </span>
  );
}

function AnswerText({ answer, streaming }) {
  const parts = answer.split(CITATION_PATTERN);

  return (
    <p className="text-[15px] leading-7 break-words whitespace-pre-wrap text-slate-800">
      {parts.map((part, index) =>
        CITATION_TEST.test(part) ? (
          <span
            key={index}
            className="mx-0.5 inline-flex items-center rounded-md bg-brand-50 px-1.5 py-0.5 align-baseline text-xs font-semibold text-brand-700 ring-1 ring-brand-200 ring-inset"
          >
            {part}
          </span>
        ) : (
          <Fragment key={index}>{part}</Fragment>
        ),
      )}
      {streaming ? (
        <span
          className="ml-0.5 inline-block h-4 w-0.5 animate-pulse rounded-full bg-brand-600 align-middle"
          aria-hidden="true"
        />
      ) : null}
    </p>
  );
}

function PendingAnswer({ mode }) {
  return (
    <div className="flex items-center gap-3 text-sm text-slate-500" role="status">
      <TypingDots />
      <span>
        {mode === "stream"
          ? "Searching your documents and drafting an answer..."
          : "Searching your documents and generating an answer..."}
      </span>
    </div>
  );
}

function SourcesPanel({ sources }) {
  return (
    <section aria-labelledby="sources-title" className="animate-fade-in-up">
      <div className="mb-3 flex items-center gap-2">
        <BookOpen className="h-4 w-4 text-slate-500" aria-hidden="true" />
        <h3 id="sources-title" className="text-sm font-semibold text-slate-900">
          Sources
        </h3>
        <Badge variant="neutral">{sources.length}</Badge>
      </div>
      <p className="mb-3 text-xs text-slate-500">
        Passages retrieved from your documents that informed this answer.
      </p>
      <ol className="grid gap-3 sm:grid-cols-2">
        {sources.map((source, index) => (
          <SourceCard
            key={`${source.documentId ?? "doc"}-${source.chunkIndex ?? index}-${index}`}
            source={source}
            index={index}
          />
        ))}
      </ol>
    </section>
  );
}

export function QueryResult({ query, answer, sources, status, error, mode, onRetry }) {
  if (!query) return null;

  const isLoading = status === "loading";
  const isError = status === "error";
  const isCancelled = status === "cancelled";
  const isStreaming = isLoading && mode === "stream";
  const safeSources = Array.isArray(sources) ? sources : [];
  const showSources = config.showSources && safeSources.length > 0;

  return (
    <section aria-label="Answer" className="mt-8 space-y-4">
      <div className="flex justify-end">
        <div className="max-w-[90%] rounded-2xl rounded-br-md bg-brand-600 px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap text-white shadow-sm shadow-brand-600/20 sm:max-w-[80%]">
          {query}
        </div>
      </div>

      <article
        aria-busy={isLoading ? "true" : undefined}
        className="animate-fade-in-up rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
      >
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-violet-600 text-white shadow-sm shadow-brand-600/20">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900">Answer</p>
              <p className="text-xs text-slate-500">
                {mode === "stream" ? "Streaming mode" : "Standard mode"}
              </p>
            </div>
          </div>

          {isLoading ? (
            <Badge variant="brand">{isStreaming ? "Generating live" : "Generating"}</Badge>
          ) : null}
        </header>

        <div className="mt-5" aria-live="polite">
          {answer ? (
            <AnswerText answer={answer} streaming={isStreaming} />
          ) : isLoading ? (
            <PendingAnswer mode={mode} />
          ) : isCancelled ? (
            <p className="text-sm text-slate-500">
              The query was cancelled before an answer was generated.
            </p>
          ) : null}
        </div>

        {isCancelled && answer ? (
          <Alert variant="info" className="mt-5">
            Generation stopped. The partial answer above may be incomplete.
          </Alert>
        ) : null}

        {isError ? (
          <Alert variant="error" title="Couldn't generate an answer" className="mt-5">
            <p>{error || "Something went wrong while generating the answer."}</p>
            {onRetry ? (
              <Button variant="secondary" size="sm" className="mt-3" onClick={onRetry}>
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Try again
              </Button>
            ) : null}
          </Alert>
        ) : null}
      </article>

      {showSources ? <SourcesPanel sources={safeSources} /> : null}
    </section>
  );
}
