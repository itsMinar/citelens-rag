import { useState } from "react";
import { AudioLines, CornerDownLeft, SendHorizontal, Square, TextAlignStart } from "lucide-react";
import { config } from "../../config/env.js";
import { useQuery } from "../../hooks/useQuery.js";
import { cn } from "../../lib/cn.js";
import { Button } from "../ui/Button.jsx";
import { QueryResult } from "./QueryResult.jsx";

const SUGGESTIONS = [
  "Summarize the key points in my documents",
  "What are the main conclusions?",
  "List the important facts and figures",
];

const MAX_QUESTION_LENGTH = 2000;

function ModeToggle({ mode, onChange, disabled, streamingEnabled }) {
  const baseClass =
    "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition focus-visible:ring-brand-500/40 focus-visible:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-50";
  const activeClass = "bg-white text-slate-900 shadow-sm ring-1 ring-slate-200 ring-inset";
  const inactiveClass = "text-slate-500 hover:text-slate-800";

  return (
    <div
      role="group"
      aria-label="Response mode"
      className="inline-flex rounded-xl bg-slate-100 p-1"
    >
      <button
        type="button"
        aria-pressed={mode === "stream"}
        onClick={() => onChange("stream")}
        disabled={disabled || !streamingEnabled}
        title={streamingEnabled ? "Stream the answer token by token" : "Streaming is disabled"}
        className={cn(baseClass, mode === "stream" ? activeClass : inactiveClass)}
      >
        <AudioLines className="h-3.5 w-3.5" aria-hidden="true" />
        Streaming
      </button>
      <button
        type="button"
        aria-pressed={mode === "standard"}
        onClick={() => onChange("standard")}
        disabled={disabled}
        title="Wait for the full answer"
        className={cn(baseClass, mode === "standard" ? activeClass : inactiveClass)}
      >
        <TextAlignStart className="h-3.5 w-3.5" aria-hidden="true" />
        Standard
      </button>
    </div>
  );
}

export function QueryInterface() {
  const streamingEnabled = config.enableStreaming;
  const [question, setQuestion] = useState("");
  const [mode, setMode] = useState(streamingEnabled ? "stream" : "standard");

  const { query, answer, sources, status, error, isLoading, ask, cancel } = useQuery();
  const activeMode = streamingEnabled ? mode : "standard";
  const trimmed = question.trim();
  const canSubmit = trimmed.length > 0 && !isLoading;

  const handleSubmit = (event) => {
    event?.preventDefault();
    if (!canSubmit) return;
    ask(trimmed, activeMode);
  };

  const handleKeyDown = (event) => {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent?.isComposing) {
      event.preventDefault();
      handleSubmit();
    }
  };

  const handleRetry = () => {
    if (query) {
      ask(query, activeMode);
    }
  };

  return (
    <div>
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition focus-within:border-brand-300 focus-within:ring-4 focus-within:ring-brand-100 sm:p-5"
      >
        <label htmlFor="query-input" className="sr-only">
          Your question
        </label>
        <textarea
          id="query-input"
          name="query"
          rows={3}
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          onKeyDown={handleKeyDown}
          maxLength={MAX_QUESTION_LENGTH}
          placeholder="Ask a question about your documents..."
          className="w-full resize-none border-0 bg-transparent p-0 text-[15px] leading-relaxed text-slate-900 placeholder:text-slate-400 focus:ring-0 focus:outline-none"
        />

        <div className="mt-3 flex flex-col gap-3 border-t border-slate-100 pt-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <ModeToggle
              mode={activeMode}
              onChange={setMode}
              disabled={isLoading}
              streamingEnabled={streamingEnabled}
            />
            <span className="hidden text-xs text-slate-400 sm:inline">
              {trimmed.length}/{MAX_QUESTION_LENGTH}
            </span>
          </div>

          <div className="flex items-center justify-end gap-2">
            {isLoading ? (
              <Button variant="secondary" onClick={cancel}>
                <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                Cancel
              </Button>
            ) : null}
            <Button type="submit" disabled={!canSubmit} loading={isLoading}>
              {!isLoading ? <SendHorizontal className="h-4 w-4" aria-hidden="true" /> : null}
              {isLoading ? "Generating..." : "Ask question"}
            </Button>
          </div>
        </div>
      </form>

      <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-400">
        <CornerDownLeft className="h-3 w-3" aria-hidden="true" />
        Press Enter to send, Shift + Enter for a new line
      </p>

      {status === "idle" ? (
        <div className="mt-6">
          <p className="text-xs font-semibold tracking-widest text-slate-400 uppercase">
            Try asking
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {SUGGESTIONS.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => setQuestion(suggestion)}
                className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-left text-xs font-medium text-slate-600 shadow-sm transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700 focus-visible:ring-2 focus-visible:ring-brand-500/40 focus-visible:outline-none"
              >
                {suggestion}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      <QueryResult
        query={query}
        answer={answer}
        sources={sources}
        status={status}
        error={error}
        mode={activeMode}
        onRetry={handleRetry}
      />
    </div>
  );
}
