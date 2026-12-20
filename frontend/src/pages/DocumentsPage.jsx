import { Link } from "react-router-dom";
import { MessageSquareText } from "lucide-react";
import { DocumentList } from "../components/documents/DocumentList.jsx";
import { UploadDocument } from "../components/documents/UploadDocument.jsx";
import { useDocuments } from "../hooks/useDocuments.js";

export function DocumentsPage() {
  const { documents, loading, error, refresh, addDocument, removeDocument } = useDocuments();

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-widest text-brand-600 uppercase">Library</p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Documents
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-500">
            Upload PDF, TXT, or DOCX files. Each document is extracted, chunked, and embedded so you
            can ask questions about it.
          </p>
        </div>
        <Link
          to="/ask"
          className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 text-sm font-semibold text-white shadow-sm shadow-brand-600/25 transition-all duration-150 hover:bg-brand-700 focus-visible:ring-2 focus-visible:ring-brand-500/50 focus-visible:ring-offset-2 focus-visible:outline-none active:scale-[0.98] active:bg-brand-800"
        >
          <MessageSquareText className="h-4 w-4" aria-hidden="true" />
          Ask AI
        </Link>
      </header>

      <UploadDocument onUploaded={addDocument} />

      <DocumentList
        documents={documents}
        loading={loading}
        error={error}
        onRetry={refresh}
        onDelete={removeDocument}
      />
    </div>
  );
}
