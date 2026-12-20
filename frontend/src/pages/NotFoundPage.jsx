import { Link } from "react-router-dom";
import { ArrowLeft, Compass } from "lucide-react";
import { BrandMark } from "../components/BrandMark.jsx";
import { useAuth } from "../hooks/useAuth.js";

export function NotFoundPage() {
  const { isAuthenticated } = useAuth();
  const primaryTo = isAuthenticated ? "/documents" : "/login";
  const primaryLabel = isAuthenticated ? "Back to documents" : "Go to sign in";

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-slate-50 bg-grid px-5 py-12 text-center">
      <Link to={primaryTo} className="mb-10 inline-flex" aria-label="Go to home">
        <BrandMark />
      </Link>

      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-slate-500 shadow-sm ring-1 ring-slate-200 ring-inset">
        <Compass className="h-7 w-7" aria-hidden="true" />
      </div>
      <p className="mt-6 text-sm font-bold tracking-widest text-brand-600">404</p>
      <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
        Page not found
      </h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-500">
        The page you&apos;re looking for doesn&apos;t exist or may have been moved.
      </p>

      <Link
        to={primaryTo}
        className="mt-8 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-brand-600 px-5 text-sm font-semibold text-white shadow-sm shadow-brand-600/25 transition-all duration-150 hover:bg-brand-700 focus-visible:ring-2 focus-visible:ring-brand-500/50 focus-visible:ring-offset-2 focus-visible:outline-none active:scale-[0.98] active:bg-brand-800"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        {primaryLabel}
      </Link>
    </main>
  );
}
