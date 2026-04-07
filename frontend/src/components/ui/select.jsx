import * as React from "react";
import { cn } from "../../lib/utils";
import { ChevronDown } from "lucide-react";

/**
 * Lightweight native <select> styled to match the rest of the UI.
 * (Avoids the radix-select portal complexity for forms.)
 */
const Select = React.forwardRef(({ className, children, ...props }, ref) => (
  <div className="relative">
    <select
      ref={ref}
      className={cn(
        "appearance-none flex h-10 w-full rounded-lg border border-input bg-background/60 px-3 pr-9 py-2 text-sm",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:border-primary/60",
        "disabled:cursor-not-allowed disabled:opacity-50 transition-all",
        className
      )}
      {...props}
    >
      {children}
    </select>
    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
  </div>
));
Select.displayName = "Select";

export { Select };
