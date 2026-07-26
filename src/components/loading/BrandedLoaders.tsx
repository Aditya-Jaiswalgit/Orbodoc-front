import type { ReactNode } from "react";
import { Activity, FileText, Pill, Stethoscope, Video } from "lucide-react";

import { useAuth } from "@/contexts/AuthContext";
import { useClinicBranding } from "@/components/layout/sidebar/useClinicBranding";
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

function LogoBadge({
  clinicLogoPreviewUrl,
  clinicName,
}: {
  clinicLogoPreviewUrl: string;
  clinicName: string;
}) {
  if (clinicLogoPreviewUrl) {
    return (
      <SpinnerShell className="h-24 w-24 shadow-lg shadow-primary/10" innerClassName="h-14 w-14">
        <div className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-white">
          <img
            src={clinicLogoPreviewUrl}
            alt={clinicName}
            className="h-10 w-10 object-contain"
          />
        </div>
      </SpinnerShell>
    );
  }

  return (
    <SpinnerShell className="h-24 w-24 shadow-lg shadow-primary/10" innerClassName="h-14 w-14">
      <div className="flex h-full w-full items-center justify-center rounded-full bg-gradient-to-br from-primary/15 via-background to-primary/5">
        <img
          src="/gpt_image-removebg-preview.png"
          alt="Clinic loading"
          className="h-10 w-10 object-contain"
        />
      </div>
    </SpinnerShell>
  );
}

export function AppStartupLoader() {
  const { user } = useAuth();
  const roleName = String(
    (user as { role?: string; roleName?: string; role_name?: string } | null)
      ?.role ??
      (user as { role?: string; roleName?: string; role_name?: string } | null)
        ?.roleName ??
      (user as { role?: string; roleName?: string; role_name?: string } | null)
        ?.role_name ??
      sessionStorage.getItem("role") ??
      "",
  )
    .trim()
    .toLowerCase();

  const { clinicLogoPreviewUrl, clinicName } = useClinicBranding({
    normalizedRole: roleName || "patient",
    user: (user as Record<string, unknown> | null) ?? null,
  });

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-slate-50 via-white to-emerald-50/40 px-6">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(16,185,129,0.08),transparent_30%),radial-gradient(circle_at_bottom_right,rgba(59,130,246,0.08),transparent_30%)]" />
      <div className="relative flex w-full max-w-sm flex-col items-center text-center">
        <LogoBadge
          clinicLogoPreviewUrl={clinicLogoPreviewUrl}
          clinicName={clinicName}
        />
        <h2 className="mt-6 text-xl font-semibold text-slate-900">
          {roleName === "super_admin" ? "Clinic Management" : clinicName}
        </h2>
        <p className="mt-2 text-sm text-slate-500">
          Preparing clinic dashboard...
        </p>
        <div className="mt-5 flex items-center gap-2 rounded-full border border-primary/10 bg-white/90 px-4 py-2 text-sm text-slate-600 shadow-sm">
          <Stethoscope className="h-4 w-4 animate-pulse text-primary" />
          <span>Loading secure workspace</span>
        </div>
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
