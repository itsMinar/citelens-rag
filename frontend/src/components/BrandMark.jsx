import { Sparkles } from "lucide-react";
import { config } from "../config/env.js";
import { cn } from "../lib/cn.js";

export function BrandMark({ theme = "light", showSubtitle = true, className }) {
  const isDark = theme === "dark";

  return (
    <div className={cn("flex items-center gap-3", className)}>
      <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 via-brand-600 to-violet-600 text-white shadow-lg shadow-brand-600/25">
        <Sparkles className="h-5 w-5" aria-hidden="true" />
      </div>
      <div className="min-w-0">
        <p
          className={cn(
            "truncate text-sm font-bold tracking-tight",
            isDark ? "text-white" : "text-slate-900",
          )}
        >
          {config.appName}
        </p>
        {showSubtitle ? (
          <p className={cn("truncate text-xs", isDark ? "text-slate-400" : "text-slate-500")}>
            Knowledge workspace
          </p>
        ) : null}
      </div>
    </div>
  );
}
