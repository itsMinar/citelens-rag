import { useEffect, useRef, useState } from "react";
import { CloudUpload, FileText, Upload, X } from "lucide-react";
import { useAuth } from "../../hooks/useAuth.js";
import { api } from "../../lib/api.js";
import { cn } from "../../lib/cn.js";
import { ACCEPTED_FILE_TYPES, validateDocumentFile } from "../../lib/files.js";
import { formatBytes } from "../../lib/format.js";
import { Alert } from "../ui/Alert.jsx";
import { Button } from "../ui/Button.jsx";

export function UploadDocument({ onUploaded }) {
  const { token } = useAuth();
  const inputRef = useRef(null);
  const abortRef = useRef(null);

  const [dragActive, setDragActive] = useState(false);
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState(null);

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  const chooseFile = (nextFile) => {
    setResult(null);
    const validationError = validateDocumentFile(nextFile);
    if (validationError) {
      setFile(null);
      setError(validationError);
      return;
    }
    setError("");
    setFile(nextFile);
  };

  const handleInputChange = (event) => {
    const nextFile = event.target.files?.[0];
    // Reset so choosing the same file again still fires a change event.
    event.target.value = "";
    if (nextFile) {
      chooseFile(nextFile);
    }
  };

  const handleDragOver = (event) => {
    event.preventDefault();
    if (!uploading) {
      setDragActive(true);
    }
  };

  const handleDragLeave = (event) => {
    event.preventDefault();
    setDragActive(false);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setDragActive(false);
    if (uploading) return;
    const nextFile = event.dataTransfer?.files?.[0];
    if (nextFile) {
      chooseFile(nextFile);
    }
  };

  const clearSelection = () => {
    setFile(null);
    setError("");
  };

  const handleUpload = async () => {
    if (!file || uploading) return;

    const controller = new AbortController();
    abortRef.current = controller;
    setUploading(true);
    setError("");
    setResult(null);

    try {
      const data = await api.documents.upload(token, file, controller.signal);
      setResult({
        filename: data?.document?.filename ?? file.name,
        chunkCount: data?.chunkCount ?? data?.document?.chunkCount ?? 0,
      });
      setFile(null);
      onUploaded?.(data?.document);
    } catch (err) {
      if (err?.name === "AbortError") {
        setError("Upload cancelled.");
        return;
      }
      setError(err?.message || "Upload failed. Please try again.");
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
      setUploading(false);
    }
  };

  const handleCancelUpload = () => {
    abortRef.current?.abort();
  };

  const chunkSummary = result
    ? result.chunkCount > 0
      ? `"${result.filename}" was uploaded and indexed into ${result.chunkCount} searchable ${
          result.chunkCount === 1 ? "chunk" : "chunks"
        }.`
      : `"${result.filename}" was uploaded and processed successfully.`
    : "";

  return (
    <section
      aria-labelledby="upload-document-title"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
    >
      <div className="mb-5 flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 ring-1 ring-brand-100 ring-inset">
          <CloudUpload className="h-5 w-5" aria-hidden="true" />
        </div>
        <div>
          <h2 id="upload-document-title" className="text-base font-semibold text-slate-900">
            Upload a document
          </h2>
          <p className="mt-0.5 text-sm text-slate-500">
            Add knowledge to your workspace. PDF, TXT, or DOCX up to 10 MB.
          </p>
        </div>
      </div>

      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={cn(
          "relative rounded-2xl border-2 border-dashed p-6 text-center transition-all duration-200 focus-within:ring-4 focus-within:ring-brand-300 sm:p-8",
          dragActive
            ? "scale-[1.01] border-brand-400 bg-brand-50"
            : "border-slate-200 bg-slate-50/70 hover:border-brand-300 hover:bg-brand-50/40",
          uploading && "pointer-events-none opacity-60",
        )}
      >
        <input
          ref={inputRef}
          id="document-upload"
          type="file"
          accept={ACCEPTED_FILE_TYPES}
          className="sr-only"
          onChange={handleInputChange}
          disabled={uploading}
        />
        <label
          htmlFor="document-upload"
          className="flex cursor-pointer flex-col items-center gap-3"
        >
          <span
            className={cn(
              "flex h-12 w-12 items-center justify-center rounded-2xl transition",
              dragActive
                ? "bg-brand-600 text-white"
                : "bg-white text-brand-600 shadow-sm ring-1 ring-slate-200 ring-inset",
            )}
          >
            <CloudUpload className="h-6 w-6" aria-hidden="true" />
          </span>
          <span className="text-sm font-medium text-slate-700">
            <span className="text-brand-600">Click to browse</span> or drag and drop
          </span>
          <span className="text-xs text-slate-500">PDF, TXT, or DOCX · up to 10 MB</span>
        </label>
      </div>

      {file ? (
        <div className="mt-4 flex animate-fade-in flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white text-slate-500 ring-1 ring-slate-200 ring-inset">
              <FileText className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-slate-900" title={file.name}>
                {file.name}
              </p>
              <p className="text-xs text-slate-500">{formatBytes(file.size)}</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={clearSelection}
              disabled={uploading}
              aria-label={`Remove ${file.name}`}
            >
              <X className="h-4 w-4" aria-hidden="true" />
              Remove
            </Button>
            <Button size="sm" onClick={handleUpload} loading={uploading}>
              {!uploading ? <Upload className="h-4 w-4" aria-hidden="true" /> : null}
              {uploading ? "Uploading..." : "Upload & index"}
            </Button>
          </div>
        </div>
      ) : null}

      {uploading ? (
        <div className="mt-3 flex items-center justify-end">
          <Button variant="ghost" size="sm" onClick={handleCancelUpload}>
            Cancel upload
          </Button>
        </div>
      ) : null}

      {error ? (
        <Alert variant="error" className="mt-4">
          {error}
        </Alert>
      ) : null}

      {result ? (
        <Alert variant="success" className="mt-4" title="Upload complete">
          {chunkSummary}
        </Alert>
      ) : null}
    </section>
  );
}
