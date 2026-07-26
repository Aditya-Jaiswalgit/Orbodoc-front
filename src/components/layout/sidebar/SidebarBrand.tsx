import { Button } from "@/components/ui/button";
import { getRoleDisplayName } from "@/features/navigation/roleNavigation";
import { cn } from "@/lib/utils";
import { X } from "lucide-react";

type SidebarBrandProps = {
  clinicLogoPreviewUrl: string;
  clinicName: string;
  normalizedRole: string;
  onClose: () => void;
  onLogoError: () => void;
};

export function SidebarBrand({
  clinicLogoPreviewUrl,
  clinicName,
  normalizedRole,
  onClose,
  onLogoError,
}: SidebarBrandProps) {
  return (
    <div className="flex items-center justify-between border-b border-sidebar-border p-4 lg:p-6">
      <div className="flex min-w-0 flex-1 items-center gap-3 pr-2">
        {clinicLogoPreviewUrl ? (
          <div className="h-10 w-10 flex-shrink-0 overflow-hidden rounded-xl border border-sidebar-border bg-white">
            <img
              src={clinicLogoPreviewUrl}
              alt={clinicName}
              className="h-full w-full object-cover"
              onError={onLogoError}
            />
          </div>
        ) : (
          <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-teal-400/40 bg-white p-1.5 shadow-sm">
            <img
              src="/orbodoc.png"
              alt="Orbodoc Logo"
              className="h-full w-full object-contain"
              onError={(event) => {
                event.currentTarget.style.display = "none";
                const parent = event.currentTarget.parentElement;
                if (parent) {
                  const fallback = document.createElement("div");
                  fallback.className =
                    "gradient-primary flex h-10 w-10 items-center justify-center rounded-xl";
                  fallback.innerHTML =
                    '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="text-primary-foreground"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>';
                  parent.appendChild(fallback);
                  event.currentTarget.remove();
                }
              }}
            />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <h1 className="whitespace-normal break-words text-[15px] font-bold leading-snug text-sidebar-foreground">
            {normalizedRole === "super_admin" ? "City Care" : clinicName}
          </h1>
          <p className="truncate text-xs text-sidebar-foreground/60">
            {getRoleDisplayName(normalizedRole)}
          </p>
        </div>
      </div>
      <Button
        variant="ghost"
        size="icon"
        onClick={onClose}
        className="text-sidebar-foreground hover:bg-sidebar-accent lg:hidden"
      >
        <X className="h-5 w-5" />
      </Button>
    </div>
  );
}
