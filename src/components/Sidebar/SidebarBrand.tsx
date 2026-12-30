import { Button } from "@/components/ui/button";
import { getRoleDisplayName } from "@/features/navigation/roleNavigation";
import { isHospitalEntity } from "@/utils/facilityHelper";
import { Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";

type SidebarBrandProps = {
  clinicLogoPreviewUrl: string;
  clinicName: string;
  displayTitle: string;
  entityType?: string | null;
  normalizedRole: string;
  onClose: () => void;
  onLogoError: () => void;
  onToggle?: () => void;
  sidebarExpanded?: boolean;
};

export function SidebarBrand({
  clinicLogoPreviewUrl,
  clinicName,
  displayTitle,
  entityType,
  normalizedRole,
  onClose,
  onLogoError,
  onToggle,
  sidebarExpanded = true,
}: SidebarBrandProps) {
  const roleLabel =
    normalizedRole === "clinic_admin" && isHospitalEntity(entityType)
      ? "Hospital Admin"
      : getRoleDisplayName(normalizedRole);

  return (
    <div
      className={cn(
        "sidebar-brand flex items-center border-b border-sidebar-border px-4 py-4",
        sidebarExpanded ? "justify-between" : "flex-col justify-center gap-3 px-2",
      )}
    >
      <div
        className={cn(
          "flex min-w-0 flex-1 items-center gap-3 pr-2",
          !sidebarExpanded && "flex-none justify-center pr-0",
        )}
      >
        {clinicLogoPreviewUrl ? (
          <div className="sidebar-brand-logo flex h-11 w-11 flex-shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-white p-1 shadow-[0_8px_24px_-12px_rgba(45,212,191,0.75)]">
            <img
              src={clinicLogoPreviewUrl}
              alt={clinicName}
              className="h-full w-full object-contain"
              onError={onLogoError}
            />
          </div>
        ) : (
          <div className="sidebar-brand-logo flex h-11 w-11 flex-shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-white p-1.5 shadow-[0_8px_24px_-12px_rgba(45,212,191,0.75)]">
            <img
              src="/orbodoc.png"
              alt="Orbodoc Logo"
              className="h-full w-full object-contain"
            />
          </div>
        )}

          <div className={cn("min-w-0 flex-1", !sidebarExpanded && "hidden")}>
          <h1 className="whitespace-normal break-words text-[15px] font-bold leading-snug text-sidebar-foreground" title={displayTitle}>
            {displayTitle || (normalizedRole === "super_admin" ? "Facility Management" : clinicName)}
          </h1>
          <p className="truncate text-xs text-sidebar-foreground/60">
            {roleLabel}
          </p>
        </div>
      </div>

      <Button
        variant="ghost"
        size="icon"
        onClick={onToggle}
        aria-label={sidebarExpanded ? "Collapse sidebar" : "Open sidebar"}
        className={cn(
          "hidden text-sidebar-foreground hover:bg-sidebar-accent lg:inline-flex",
          sidebarExpanded ? "ml-auto" : "mx-auto",
        )}
      >
        <Menu className="h-5 w-5" />
      </Button>

      <Button
        variant="ghost"
        size="icon"
        onClick={onClose}
        aria-label="Close sidebar"
        className="text-sidebar-foreground hover:bg-sidebar-accent lg:hidden"
      >
        <X className="h-5 w-5" />
      </Button>
    </div>
  );
}
