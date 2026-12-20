import { BookOpenCheck, FileSearch, MessagesSquare, ShieldCheck } from "lucide-react";
import { config } from "../../config/env.js";
import { BrandMark } from "../BrandMark.jsx";

const HIGHLIGHTS = [
  {
    icon: FileSearch,
    title: "Grounded retrieval",
    description: "Answers backed by the exact passages from your documents.",
  },
  {
    icon: MessagesSquare,
    title: "Live streaming",
    description: "Watch responses appear token by token, with source citations.",
  },
  {
    icon: ShieldCheck,
    title: "Private by design",
    description: "Your documents and answers stay scoped to your account.",
  },
];

export function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="min-h-screen bg-slate-50 lg:grid lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-slate-950 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div
          className="pointer-events-none absolute inset-0 bg-grid opacity-40"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -top-32 -left-24 h-96 w-96 rounded-full bg-brand-600/40 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -right-24 bottom-0 h-[28rem] w-[28rem] rounded-full bg-violet-600/30 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative">
          <BrandMark theme="dark" />
        </div>

        <div className="relative max-w-xl">
          <p className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium text-brand-200 backdrop-blur">
            <BookOpenCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Retrieval-augmented answers
          </p>
          <h1 className="mt-6 text-4xl leading-tight font-bold tracking-tight text-balance xl:text-5xl">
            Turn your documents into{" "}
            <span className="bg-gradient-to-r from-brand-300 to-violet-300 bg-clip-text text-transparent">
              trusted answers.
            </span>
          </h1>
          <p className="mt-4 max-w-lg text-base leading-relaxed text-slate-400">
            {config.appDescription}
          </p>

          <ul className="mt-10 space-y-5">
            {HIGHLIGHTS.map(({ icon: Icon, title: itemTitle, description }) => (
              <li key={itemTitle} className="flex gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-brand-300">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">{itemTitle}</p>
                  <p className="mt-0.5 text-sm text-slate-400">{description}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-slate-500">
          © {new Date().getFullYear()} {config.appName}. All rights reserved.
        </p>
      </aside>

      <main className="flex min-h-screen flex-col items-center justify-center px-5 py-10 sm:px-8">
        <div className="w-full max-w-md animate-fade-in-up">
          <div className="mb-10 lg:hidden">
            <BrandMark />
          </div>
          <div className="mb-8">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              {title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-500">{subtitle}</p>
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
