import { useState } from "react";
import { Loader2, RefreshCw } from "lucide-react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type RefreshButtonProps = Omit<ButtonProps, "children" | "onClick"> & {
  onRefresh: () => void | Promise<unknown>;
  loading?: boolean;
  label?: string;
  refreshingLabel?: string;
  containerClassName?: string;
};

const formatRefreshTime = (date: Date) =>
  new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "medium",
  }).format(date);

export function RefreshButton({
  onRefresh,
  loading = false,
  disabled,
  label = "Refresh",
  refreshingLabel = "Refreshing...",
  containerClassName,
  className,
  variant = "outline",
  ...buttonProps
}: RefreshButtonProps) {
  const [internalLoading, setInternalLoading] = useState(false);
  const [lastRefreshedAt, setLastRefreshedAt] = useState(() => new Date());
  const isLoading = loading || internalLoading;

  const handleRefresh = async () => {
    if (isLoading) return;
    setInternalLoading(true);
    try {
      await onRefresh();
      setLastRefreshedAt(new Date());
    } catch {
      // Page-level loaders already surface their own request errors.
    } finally {
      setInternalLoading(false);
    }
  };

  return (
    <div className={cn("flex w-full flex-col items-stretch gap-1.5 sm:w-auto sm:items-end", containerClassName)}>
      <Button
        type="button"
        variant={variant}
        className={cn("w-full gap-2 sm:w-auto", className)}
        disabled={disabled || isLoading}
        onClick={() => void handleRefresh()}
        {...buttonProps}
      >
        {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
        <span>{isLoading ? refreshingLabel : label}</span>
      </Button>
      <span className="text-left text-[11px] leading-4 text-muted-foreground sm:text-right">
        Last refreshed: {formatRefreshTime(lastRefreshedAt)}
      </span>
    </div>
  );
}
