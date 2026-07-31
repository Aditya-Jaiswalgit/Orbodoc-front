import type { ReactNode } from "react";
import { Activity, FileText, Heart, Pill, Stethoscope, Video } from "lucide-react";

import { cn } from "@/lib/utils";

function SpinnerShell({
  children,
  className,
  innerClassName,
}: {
  children: ReactNode;
  className?: string;
  innerClassName?: string;
}) {
  return (
    <div
      className={cn(
        "relative inline-flex items-center justify-center rounded-full bg-background/80",
        className,
      )}
    >
      <div className="absolute inset-0 animate-spin rounded-full border-2 border-primary/15 border-t-primary/70" />
      <div
        className={cn(
          "relative z-10 flex items-center justify-center rounded-full bg-background/95 [&_img]:object-contain [&_img]:drop-shadow-sm [&_svg]:drop-shadow-sm",
          innerClassName,
        )}
      >
        {children}
      </div>
    </div>
  );
}

export function AppStartupLoader({
  message = "Preparing your dashboard...",
}: {
  message?: string;
} = {}) {
  return (
    <div className="orbodoc-loading-overlay" role="status" aria-live="polite">
      <div className="orbodoc-loading-shell">
        <div className="orbodoc-loading-icon-wrap">
          <div className="orbodoc-loading-orbit orbodoc-loading-orbit--outer" />
          <div className="orbodoc-loading-orbit orbodoc-loading-orbit--inner" />
          <div className="orbodoc-loading-icon-badge" />
          <div
            className="orbodoc-loading-icon-stack"
            role="img"
            aria-label="OrboDoc is loading"
          >
            <span className="orbodoc-loading-icon-layer orbodoc-loading-icon-layer--active">
              <Heart className="orbodoc-loading-icon" />
            </span>
          </div>
        </div>
        <div className="orbodoc-loading-progress" aria-hidden="true">
          <div className="orbodoc-loading-progress-highlight" />
        </div>
        <p className="orbodoc-loading-text">{message}</p>
      </div>
    </div>
  );
}

export function PageLoadingState({
  label = "Loading page...",
  className,
}: {
  label?: string;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center justify-center p-8", className)}>
      <div className="inline-flex items-center gap-3 rounded-full border border-primary/10 bg-background px-4 py-3 text-sm text-muted-foreground shadow-sm">
        <SpinnerShell className="h-8 w-8" innerClassName="h-5 w-5">
          <Activity className="h-4 w-4 text-primary" />
        </SpinnerShell>
        <span>{label}</span>
      </div>
    </div>
  );
}

export function VideoCallLoadingState({
  title = "Connecting consultation...",
  subtitle = "Setting up secure audio and video.",
}: {
  title?: string;
  subtitle?: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="mb-4">
        <SpinnerShell className="h-16 w-16 bg-primary/5" innerClassName="h-9 w-9">
          <Video className="h-7 w-7 text-primary" />
        </SpinnerShell>
      </div>
      <p className="text-base font-semibold text-foreground">{title}</p>
      <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
    </div>
  );
}

export function PrescriptionLoadingState({
  label = "Syncing prescription...",
  compact = false,
}: {
  label?: string;
  compact?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 text-sm text-muted-foreground",
        compact && "text-xs sm:text-sm",
      )}
    >
      <SpinnerShell className="h-8 w-8 bg-primary/5" innerClassName="h-5 w-5">
        <Pill className="h-4 w-4 text-primary" />
      </SpinnerShell>
      <span>{label}</span>
    </span>
  );
}

export function TableLoadingState({
  label = "Loading records...",
}: {
  label?: string;
}) {
  return (
    <div className="flex justify-center py-12">
      <div className="inline-flex items-center gap-3 rounded-full border border-primary/10 bg-background px-4 py-3 text-sm text-muted-foreground shadow-sm">
        <SpinnerShell className="h-8 w-8" innerClassName="h-5 w-5">
          <Activity className="h-4 w-4 text-primary" />
        </SpinnerShell>
        <span>{label}</span>
      </div>
    </div>
  );
}

export function DialogLoadingState({
  icon = <Stethoscope className="h-7 w-7 text-primary" />,
  title = "Loading details...",
  subtitle = "Please wait while we prepare the information.",
}: {
  icon?: ReactNode;
  title?: string;
  subtitle?: string;
}) {
  return (
    <div className="py-12 text-center text-muted-foreground">
      <div className="mx-auto mb-3 flex justify-center">
        <SpinnerShell className="h-16 w-16 bg-primary/5" innerClassName="h-9 w-9">
        {icon}
        </SpinnerShell>
      </div>
      <p className="text-sm font-medium text-foreground">{title}</p>
      <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
    </div>
  );
}

export function InlineLoadingState({
  icon = <Activity className="h-4 w-4 text-primary" />,
  label = "Loading...",
}: {
  icon?: ReactNode;
  label?: string;
}) {
  return (
    <div className="inline-flex items-center gap-2 text-sm text-muted-foreground">
      <SpinnerShell className="h-7 w-7" innerClassName="h-4 w-4">
        {icon}
      </SpinnerShell>
      <span>{label}</span>
    </div>
  );
}
