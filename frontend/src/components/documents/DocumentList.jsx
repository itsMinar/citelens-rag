import { useEffect, useState } from "react";
import {
  Eye,
  FileCode2,
  FileText,
  FileType2,
  FolderOpen,
  Loader2,
  RefreshCw,
  Trash2,
  Upload,
} from "lucide-react";
import { cn } from "../../lib/cn.js";
import { formatBytes, formatDate, formatFileType } from "../../lib/format.js";
import { Alert } from "../ui/Alert.jsx";
import { Badge } from "../ui/Badge.jsx";
import { Button } from "../ui/Button.jsx";
import { ConfirmDialog } from "../ui/ConfirmDialog.jsx";
import { DocumentDetailsDialog } from "./DocumentDetailsDialog.jsx";

const STATUS_META = {
  accepted: { label: "Accepted", variant: "brand" },
  processing: { label: "Processing", variant: "brand" },
  processed: { label: "Processed", variant: "success" },
  failed: { label: "Failed", variant: "danger" },
};

const FILE_TYPE_META = {
  pdf: {
    icon: FileText,
    className: "bg-rose-50 text-rose-600 ring-rose-100",
  },
  docx: {
    icon: FileType2,
    className: "bg-sky-50 text-sky-600 ring-sky-100",
  },
  txt: {
    icon: FileCode2,
    className: "bg-amber-50 text-amber-600 ring-amber-100",
  },
};

function DocumentSkeleton() {
  return (
    <div className="space-y-3" aria-hidden="true">
      {[0, 1, 2].map((item) => (
        <div
          key={item}
          className="flex animate-pulse items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5"
        >
          <div className="h-12 w-12 shrink-0 rounded-xl bg-slate-100" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-1/2 rounded bg-slate-100" />
            <div className="h-3 w-2/3 rounded bg-slate-100" />
          </div>
          <div className="hidden h-8 w-20 rounded-lg bg-slate-100 sm:block" />
        </div>
      ))}
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
        <FolderOpen className="h-6 w-6" aria-hidden="true" />
      </div>
      <h3 className="mt-4 text-sm font-semibold text-slate-900">No documents yet</h3>
      <p className="mt-1 max-w-sm text-sm text-slate-500">
        Upload a PDF, TXT, or DOCX file above. Once it&apos;s indexed, you can ask questions about
        its contents.
      </p>
      <p className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-brand-600">
        <Upload className="h-3.5 w-3.5" aria-hidden="true" />
        Use the upload area above to get started
      </p>
    </div>
  );
}

function DocumentRow({ document, onView, onRequestDelete, deleting }) {
  const typeMeta = FILE_TYPE_META[document.fileType] ?? {
    icon: FileText,
    className: "bg-slate-100 text-slate-600 ring-slate-200",
  };
  const status = STATUS_META[document.status] ?? {
    label: document.status || "Unknown",
    variant: "neutral",
  };
  const TypeIcon = typeMeta.icon;
  const chunkCount = document.chunkCount ?? 0;

  return (
    <li className="group animate-fade-in-up rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition duration-200 hover:border-slate-300 hover:shadow-md sm:p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div
          className={cn(
            "flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset",
            typeMeta.className,
          )}
        >
          <TypeIcon className="h-5 w-5" aria-hidden="true" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="truncate text-sm font-semibold text-slate-900" title={document.filename}>
              {document.filename}
            </p>
            <Badge variant={status.variant}>
              {document.status === "processing" ? (
                <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
              ) : null}
              {status.label}
            </Badge>
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500">
            <span className="font-medium text-slate-600">{formatFileType(document.fileType)}</span>
            <span aria-hidden="true">·</span>
            <span>{formatBytes(document.size)}</span>
            <span aria-hidden="true">·</span>
            <span>
              {chunkCount} {chunkCount === 1 ? "chunk" : "chunks"}
            </span>
            <span aria-hidden="true">·</span>
            <span>Uploaded {formatDate(document.createdAt) || "—"}</span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => onView(document)}
            aria-label={`View details for ${document.filename}`}
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            View
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onRequestDelete(document)}
            disabled={deleting}
            aria-label={`Delete ${document.filename}`}
            className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
          >
            {deleting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            Delete
          </Button>
        </div>
      </div>
    </li>
  );
}

export function DocumentList({ documents, loading, error, onRetry, onDelete }) {
  const [selectedId, setSelectedId] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");

  const selectedDocument = documents.find((item) => item.id === selectedId) ?? null;
  const count = documents.length;

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(""), 5000);
    return () => clearTimeout(timer);
  }, [notice]);

  const handleConfirmDelete = async () => {
    if (!pendingDelete || deletingId) return;
    const target = pendingDelete;

    setDeletingId(target.id);
    setActionError("");
    try {
      await onDelete(target.id);
      setPendingDelete(null);
      setNotice(`"${target.filename}" was deleted.`);
    } catch (err) {
      setPendingDelete(null);
      setActionError(err?.message || "Unable to delete the document. Please try again.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section aria-labelledby="document-list-title">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <h2 id="document-list-title" className="text-base font-semibold text-slate-900">
            Your library
          </h2>
          {!loading && !error ? (
            <Badge variant="neutral">
              {count} {count === 1 ? "document" : "documents"}
            </Badge>
          ) : null}
        </div>
        <Button variant="ghost" size="sm" onClick={onRetry} disabled={loading}>
          <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} aria-hidden="true" />
          Refresh
        </Button>
      </div>

      {notice ? (
        <Alert variant="success" className="mb-4">
          {notice}
        </Alert>
      ) : null}

      {actionError ? (
        <Alert variant="error" className="mb-4">
          {actionError}
        </Alert>
      ) : null}

      {loading ? (
        <DocumentSkeleton />
      ) : error ? (
        <Alert variant="error" title="Couldn't load your documents">
          <p>{error}</p>
          <Button variant="secondary" size="sm" className="mt-3" onClick={onRetry}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Try again
          </Button>
        </Alert>
      ) : count === 0 ? (
        <EmptyState />
      ) : (
        <ul className="space-y-3">
          {documents.map((document) => (
            <DocumentRow
              key={document.id}
              document={document}
              deleting={deletingId === document.id}
              onView={(item) => setSelectedId(item.id)}
              onRequestDelete={(item) => {
                setActionError("");
                setPendingDelete(item);
              }}
            />
          ))}
        </ul>
      )}

      {selectedDocument ? (
        <DocumentDetailsDialog document={selectedDocument} onClose={() => setSelectedId(null)} />
      ) : null}

      {pendingDelete ? (
        <ConfirmDialog
          title="Delete this document?"
          description={`"${pendingDelete.filename}" and its searchable chunks will be permanently removed. This action cannot be undone.`}
          confirmLabel={deletingId === pendingDelete.id ? "Deleting..." : "Delete document"}
          loading={deletingId === pendingDelete.id}
          onConfirm={handleConfirmDelete}
          onCancel={() => setPendingDelete(null)}
        />
      ) : null}
    </section>
  );
}
