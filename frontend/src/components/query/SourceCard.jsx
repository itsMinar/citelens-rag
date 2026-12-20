import { useState } from "react";
import { ChevronDown, FileText } from "lucide-react";
import { cn } from "../../lib/cn.js";
import { formatScore } from "../../lib/format.js";

const COLLAPSE_THRESHOLD = 180;

export function SourceCard({ source, index }) {
  const [expanded, setExpanded] = useState(false);

  const content = source.content ?? "";
  const filename = source.filename || "Document";
  const hasChunkIndex = Number.isFinite(source.chunkIndex);
  const canCollapse = content.length > COLLAPSE_THRESHOLD;
  const score = formatScore(source.score);

  return (
    <li className="flex animate-fade-in-up flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-slate-300">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-6 min-w-6 shrink-0 items-center justify-center rounded-md bg-brand-600 px-1.5 text-xs font-bold text-white">
            {index + 1}
          </span>
          <div className="min-w-0">
            <p
              className="flex items-center gap-1.5 truncate text-sm font-semibold text-slate-900"
              title={filename}
            >
              <FileText className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
              <span className="truncate">{filename}</span>
            </p>
            {hasChunkIndex ? (
              <p className="text-xs text-slate-500">Chunk {source.chunkIndex}</p>
            ) : null}
          </div>
        </div>
        <span
          className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200 ring-inset"
          title="Similarity score"
        >
          {score} match
        </span>
      </div>

      <p
        className={cn(
          "mt-3 text-sm leading-relaxed break-words whitespace-pre-wrap text-slate-600",
          canCollapse && !expanded && "line-clamp-4",
        )}
      >
        {content || "No preview available."}
      </p>

      {canCollapse ? (
        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          aria-expanded={expanded}
          className="mt-2 inline-flex items-center gap-1 self-start rounded-md text-xs font-semibold text-brand-600 hover:text-brand-700 focus-visible:ring-2 focus-visible:ring-brand-500/40 focus-visible:outline-none"
        >
          {expanded ? "Show less" : "Show more"}
          <ChevronDown
            className={cn("h-3.5 w-3.5 transition-transform", expanded && "rotate-180")}
            aria-hidden="true"
          />
        </button>
      ) : null}
    </li>
  );
}
