import { QueryInterface } from "../components/query/QueryInterface.jsx";

export function AskPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <header className="mb-8">
        <p className="text-xs font-semibold tracking-widest text-brand-600 uppercase">Query</p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Ask your documents
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-500">
          Ask a question and get an answer grounded in your uploaded documents. Switch between live
          streaming and a standard response, and check the cited sources behind every answer.
        </p>
      </header>

      <QueryInterface />
    </div>
  );
}
