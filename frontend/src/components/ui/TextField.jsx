import { useId } from "react";
import { cn } from "../../lib/cn.js";

export function TextField({
  label,
  id,
  icon: Icon,
  error,
  hint,
  rightElement,
  className,
  inputClassName,
  ...props
}) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const helpId = error || hint ? `${inputId}-help` : undefined;

  return (
    <div className={cn("space-y-1.5", className)}>
      {label ? (
        <label htmlFor={inputId} className="block text-sm font-medium text-slate-700">
          {label}
        </label>
      ) : null}
      <div className="relative">
        {Icon ? (
          <Icon
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
        ) : null}
        <input
          id={inputId}
          aria-invalid={error ? "true" : undefined}
          aria-describedby={helpId}
          className={cn(
            "h-11 w-full rounded-xl border bg-white px-3.5 text-sm text-slate-900 shadow-sm transition placeholder:text-slate-400 focus:ring-4 focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500",
            error
              ? "border-rose-300 focus:border-rose-400 focus:ring-rose-100"
              : "border-slate-200 focus:border-brand-400 focus:ring-brand-100",
            Icon && "pl-10",
            rightElement && "pr-11",
            inputClassName,
          )}
          {...props}
        />
        {rightElement ? (
          <div className="absolute top-1/2 right-2 -translate-y-1/2">{rightElement}</div>
        ) : null}
      </div>
      {error ? (
        <p id={helpId} className="text-xs font-medium text-rose-600">
          {error}
        </p>
      ) : hint ? (
        <p id={helpId} className="text-xs text-slate-500">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
