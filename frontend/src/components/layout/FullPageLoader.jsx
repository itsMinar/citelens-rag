import { Spinner } from "../ui/Spinner.jsx";

export function FullPageLoader({ label = "Loading..." }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-slate-50 text-slate-500">
      <Spinner className="h-6 w-6 text-brand-600" label={label} />
      <p className="text-sm">{label}</p>
    </div>
  );
}
