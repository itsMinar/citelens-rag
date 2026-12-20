import { Loader2 } from "lucide-react";
import { cn } from "../../lib/cn.js";

export function Spinner({ className, label = "Loading" }) {
  return (
    <span role="status" aria-label={label} className="inline-flex items-center justify-center">
      <Loader2 className={cn("h-5 w-5 animate-spin", className)} aria-hidden="true" />
    </span>
  );
}
