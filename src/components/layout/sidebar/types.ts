import type { NavGroup, NavItem } from "@/features/navigation/roleNavigation";

export interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export type SidebarNavEntry = NavItem | NavGroup;
