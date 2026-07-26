import {
  getNavConfigByRole,
  getRoleDisplayName,
  isNavGroup,
  roleNavConfig,
  type NavGroup,
  type NavItem,
} from "@/features/navigation/roleNavigation";
import { dedupeNav } from "@/components/layout/sidebar/helpers";

type PermissionApi = {
  canAccessObject: (objectName: string) => boolean;
  canAccessPath: (path: string) => boolean;
};

export type RoleMenuSection = {
  id: string;
  label: string;
  items: Array<NavItem | NavGroup>;
};

const roleSectionLabels: Record<string, string> = {
  clinic_admin: "Admin",
  doctor: "Doctor",
  patient: "Patient",
  receptionist: "Receptionist",
  super_admin: "Super Admin",
  pharmacist: "Pharmacist",
  lab_technician: "Lab",
  accountant: "Accounts",
};

function getSectionLabel(role: string) {
  return roleSectionLabels[role] || getRoleDisplayName(role);
}

function filterNavConfig(
  config: Array<NavItem | NavGroup>,
  normalizedRole: string,
  permissions: PermissionApi,
) {
  if (normalizedRole === "super_admin") {
    return dedupeNav(config);
  }

  const filtered = config
    .map((item) => {
      if (isNavGroup(item)) {
        const visibleChildren = item.items.filter((child) => {
          const childObjectName = child.objectName ?? child.label;
          return (
            (child.objectName ? false : permissions.canAccessPath(child.href)) ||
            permissions.canAccessObject(childObjectName) ||
            permissions.canAccessObject(item.objectName ?? item.label)
          );
        });

        const canShowGroup =
          permissions.canAccessObject(item.objectName ?? item.label) ||
          item.items.some((child) => permissions.canAccessPath(child.href)) ||
          visibleChildren.length > 0;

        return canShowGroup ? { ...item, items: visibleChildren } : null;
      }

      const isCustomRole = !Object.prototype.hasOwnProperty.call(
        roleNavConfig,
        normalizedRole,
      );
      if (isCustomRole && item.href === "/dashboard") {
        return item;
      }

      const itemObjectName = item.objectName ?? item.label;
      return (item.objectName ? false : permissions.canAccessPath(item.href)) ||
        permissions.canAccessObject(itemObjectName)
        ? item
        : null;
    })
    .filter(Boolean) as Array<NavItem | NavGroup>;

  return dedupeNav(filtered);
}

function getSuperAdminSections(permissions: PermissionApi) {
  const sectionRoles = [
    "super_admin",
    "clinic_admin",
    "doctor",
    "receptionist",
    "patient",
  ] as const;

  return sectionRoles
    .map((role) => ({
      id: role,
      label: getSectionLabel(role),
      items: filterNavConfig(roleNavConfig[role], role, permissions),
    }))
    .filter((section) => section.items.length > 0);
}

export function buildRoleMenuSections(
  role: string | null | undefined,
  permissions: PermissionApi,
): RoleMenuSection[] {
  const normalizedRole = String(role || "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");

  if (normalizedRole === "super_admin") {
    return getSuperAdminSections(permissions);
  }

  const items = filterNavConfig(
    getNavConfigByRole(normalizedRole),
    normalizedRole,
    permissions,
  );

  return [
    {
      id: normalizedRole || "general",
      label: getSectionLabel(normalizedRole || "general"),
      items,
    },
  ].filter((section) => section.items.length > 0);
}
