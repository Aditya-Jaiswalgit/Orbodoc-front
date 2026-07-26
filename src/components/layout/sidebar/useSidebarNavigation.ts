import { useMemo, useState } from "react";
import { useLocation } from "react-router-dom";

import {
  getDashboardPathByRole,
  type NavGroup,
  type NavItem,
} from "@/features/navigation/roleNavigation";
import { buildRoleMenuSections } from "@/utils/roleMenuMapper";
import { Building2 } from "lucide-react";

type PermissionApi = {
  can: (objectName: string, action: string) => boolean;
  canAccessObject: (objectName: string) => boolean;
  canAccessPath: (path: string) => boolean;
};

const labManagementItem: NavItem = {
  label: "Lab Management",
  href: "/lab/management",
  icon: Building2,
  objectName: "Lab_profile",
};

const hasLabManagementItem = (items: Array<NavItem | NavGroup>) =>
  items.some((item) =>
    "href" in item
      ? item.href === labManagementItem.href
      : item.items.some((child) => child.href === labManagementItem.href),
  );

export function useSidebarNavigation(
  role: string | null | undefined,
  permissions: PermissionApi,
  activeEntityType?: string | null,
) {
  const location = useLocation();
  const [expandedGroups, setExpandedGroups] = useState<string[]>([]);

  const normalizedRole = String(role || "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
  const menuSections = useMemo(() => {
    const sections = buildRoleMenuSections(normalizedRole, permissions);
    const normalizedEntityType = String(activeEntityType || "").trim().toLowerCase();
    const isLabEntity = normalizedEntityType === "lab";
    const shouldShowLabManagement =
      isLabEntity ||
      (normalizedRole === "lab_technician" && !normalizedEntityType);

    if (shouldShowLabManagement) {
      if (sections.some((section) => hasLabManagementItem(section.items))) {
        return sections;
      }

      if (!sections.length) {
        return [{ id: normalizedRole || "lab", label: "Lab", items: [labManagementItem] }];
      }

      return sections.map((section, index) => {
        if (index !== 0) return section;
        const [firstItem, ...remainingItems] = section.items;
        return {
          ...section,
          items: firstItem
            ? [firstItem, labManagementItem, ...remainingItems]
            : [labManagementItem],
        };
      });
    }

    if (normalizedRole !== "lab_technician") {
      return sections;
    }
    return sections
      .map((section) => ({
        ...section,
        items: section.items.filter(
          (item) => !("href" in item) || item.href !== "/lab/management",
        ),
      }))
      .filter((section) => section.items.length > 0);
  }, [activeEntityType, normalizedRole, permissions]);

  const userNameJumpPath =
    normalizedRole === "super_admin"
      ? getDashboardPathByRole(role)
      : normalizedRole === "lab_technician"
        ? "/lab/management"
        : "/profile";

  const toggleGroup = (label: string) => {
    setExpandedGroups((previous) =>
      previous.includes(label)
        ? previous.filter((groupLabel) => groupLabel !== label)
        : [...previous, label],
    );
  };

  const isActive = (href: string) =>
    href.includes("?")
      ? location.pathname + location.search === href
      : location.pathname === href;

  const isGroupActive = (items: NavItem[]) => items.some((item) => isActive(item.href));

  return {
    expandedGroups,
    isActive,
    isGroupActive,
    normalizedRole,
    toggleGroup,
    userNameJumpPath,
    menuSections,
    canChangePassword: permissions.can("Change Password", "edit"),
    canViewProfile: permissions.canAccessObject("My Profile"),
  };
}
