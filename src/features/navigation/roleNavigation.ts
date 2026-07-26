import type { UserRole } from "@/types/clinic";
import {
  customRoleNav,
  roleDashboardPath,
  roleDisplayNames,
  roleNavConfig,
} from "./roleNavigationConfig";
import { normalizeRoleKey, prettifyRoleLabel } from "./navigationUtils";

export type { NavConfig, NavGroup, NavItem } from "./types";
export { isNavGroup } from "./navigationUtils";
export { roleDashboardPath, roleDisplayNames, roleNavConfig };

export function getDashboardPathByRole(role?: string | null) {
  if (!role) return "/dashboard";
  return roleDashboardPath[normalizeRoleKey(role) as UserRole] || "/dashboard";
}

export function getNavConfigByRole(role?: string | null) {
  const normalizedRole = normalizeRoleKey(role);
  return roleNavConfig[normalizedRole as UserRole] ?? customRoleNav;
}

export function getRoleDisplayName(role?: string | null) {
  const normalizedRole = normalizeRoleKey(role);
  return roleDisplayNames[normalizedRole as UserRole] ?? prettifyRoleLabel(role);
}
