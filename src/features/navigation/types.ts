import type { LucideIcon } from "lucide-react";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  objectName?: string;
}

export interface NavGroup {
  label: string;
  icon: LucideIcon;
  objectName?: string;
  items: NavItem[];
}

export type NavConfig = Array<NavItem | NavGroup>;
