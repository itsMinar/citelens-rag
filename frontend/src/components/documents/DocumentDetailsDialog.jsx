import { useEffect } from "react";
import { X } from "lucide-react";
import { formatBytes, formatDate, formatFileType } from "../../lib/format.js";
import { Badge } from "../ui/Badge.jsx";
import { Button } from "../ui/Button.jsx";

const STATUS_META = {
  accepted: { label: "Accepted", variant: "brand" },
  processing: { label: "Processing", variant: "brand" },
  processed: { label: "Processed", variant: "success" },
  failed: { label: "Failed", variant: "danger" },
};

function DetailRow({ label, children }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5">
      <dt className="shrink-0 text-sm text-slate-500">{label}</dt>
      <dd className="min-w-0 text-right text-sm font-medium break-words text-slate-900">
        {children}
      </dd>
    </div>
  );
}

export function DocumentDetailsDialog({ document, onClose }) {
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        onClose?.();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  const status = STATUS_META[document.status] ?? {
    label: document.status || "Unknown",
    variant: "neutral",
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 animate-fade-in bg-slate-950/50 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="document-details-title"
        className="relative flex max-h-[min(90vh,42rem)] w-full max-w-lg animate-fade-in-up flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-6 py-5">
          <div className="min-w-0">
            <p className="text-xs font-semibold tracking-widest text-brand-600 uppercase">
              Document details
            </p>
            <h2
              id="document-details-title"
              className="mt-1 truncate text-base font-semibold text-slate-900"
              title={document.filename}
            >
              {document.filename}
            </h2>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            aria-label="Close details"
            autoFocus
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>

        <div className="overflow-y-auto px-6 py-5">
          <div className="mb-5 flex flex-wrap items-center gap-2">
            <Badge variant="neutral">{formatFileType(document.fileType)}</Badge>
            <Badge variant={status.variant}>{status.label}</Badge>
          </div>

          <dl className="divide-y divide-slate-100">
            <DetailRow label="File name">{document.filename}</DetailRow>
            <DetailRow label="File type">{formatFileType(document.fileType)}</DetailRow>
            <DetailRow label="Size">{formatBytes(document.size)}</DetailRow>
            <DetailRow label="Status">{status.label}</DetailRow>
            <DetailRow label="Searchable chunks">{document.chunkCount ?? 0}</DetailRow>
            <DetailRow label="Uploaded">{formatDate(document.createdAt) || "—"}</DetailRow>
            <DetailRow label="Last updated">{formatDate(document.updatedAt) || "—"}</DetailRow>
            <DetailRow label="Document ID">
              <span className="font-mono text-xs break-all text-slate-600">{document.id}</span>
            </DetailRow>
          </dl>
        </div>

        <div className="flex justify-end border-t border-slate-100 bg-slate-50/70 px-6 py-4">
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </div>
  );
}
