import { useEffect, useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";

type SidebarDrawerProps = {
  ariaLabel?: string;
  children: ReactNode;
  className?: string;
  onClose: () => void;
  open: boolean;
  panelId?: string;
};

export function SidebarDrawer({
  ariaLabel,
  children,
  className,
  onClose,
  open,
  panelId,
}: SidebarDrawerProps) {
  const generatedId = useId();
  const drawerId = panelId || `sidebar-drawer-${generatedId}`;
  const panelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);
    panelRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose, open]);

  if (typeof document === "undefined") {
    return null;
  }

  return createPortal(
    <>
      <button
        type="button"
        aria-label="Close sidebar overlay"
        aria-hidden={!open}
        tabIndex={open ? 0 : -1}
        className={cn(
          "fixed inset-0 z-[70] bg-black/55 backdrop-blur-[1px] transition-opacity duration-300 lg:hidden",
          open
            ? "pointer-events-auto opacity-100"
            : "pointer-events-none opacity-0",
        )}
        onClick={onClose}
      />

      <div
        ref={panelRef}
        id={drawerId}
        data-state={open ? "open" : "closed"}
        role="dialog"
        aria-modal="true"
        aria-label={ariaLabel}
        tabIndex={-1}
        className={cn(
          "fixed inset-y-0 left-0 z-[80] flex h-screen w-72 max-w-[86vw] transform flex-col overflow-hidden border-r border-sidebar-border bg-sidebar shadow-2xl transition-transform duration-300 ease-out supports-[height:100dvh]:h-dvh lg:hidden",
          open ? "translate-x-0" : "-translate-x-full",
          className,
        )}
      >
        {children}
      </div>
    </>,
    document.body,
  );
}
