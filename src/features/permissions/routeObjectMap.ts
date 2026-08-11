import { isNavGroup, roleNavConfig } from "@/features/navigation/roleNavigation";
import type { PermissionAction } from "@/features/permissions/PermissionContext";

const normalizePath = (path: string) => {
  const trimmed = path.trim().toLowerCase();
  if (!trimmed) {
    return "/";
  }
  const withoutTrailingSlash = trimmed.replace(/\/+$/, "");
  return withoutTrailingSlash || "/";
};

const routeObjectMap = new Map<string, Set<string>>();

const addRouteObject = (path: string, objectName: string) => {
  const normalizedPath = normalizePath(path);
  const cleanedObjectName = objectName.trim();
  if (!normalizedPath || !cleanedObjectName) {
    return;
  }

  if (!routeObjectMap.has(normalizedPath)) {
    routeObjectMap.set(normalizedPath, new Set<string>());
  }
  routeObjectMap.get(normalizedPath)?.add(cleanedObjectName);
};

Object.values(roleNavConfig).forEach((navItems) => {
  navItems.forEach((item) => {
    if (isNavGroup(item)) {
      item.items.forEach((groupItem) => {
        addRouteObject(groupItem.href, groupItem.objectName ?? groupItem.label);
        addRouteObject(groupItem.href, item.objectName ?? item.label);
      });
      return;
    }

    addRouteObject(item.href, item.objectName ?? item.label);
  });
});

[
  ["/dashboard", "Admin Dashboard"],
  ["/dashboard", "Doctor Dashboard"],
  ["/dashboard", "Reception Dashboard"],
  ["/dashboard", "Super Admin Dashboard"],
  ["/dashboard", "Pharmacist Dashboard"],
  ["/dashboard", "Lab Dashboard"],
  ["/dashboard", "Accounts Dashboard"],
  ["/dashboard", "Patient Dashboard"],
  ["/doctors", "Doctors"],
  ["/doctors", "staff_users"],
  ["/wallet", "dashboard"],
  ["/video-services", "video service"],
  ["/video-services/calls", "video service"],
  ["/video-services/consultancy", "video service"],
  ["/video-services/billing", "video service"],
  ["/patient/video-services", "video service"],
  ["/patient/video-services/calls", "video service"],
  ["/patient/video-services/consultancy", "video service"],
  ["/patient/video-services/billing", "video service"],
  ["/profile", "My Profile"],
  ["/profile/password", "Change Password"],
].forEach(([path, label]) => addRouteObject(path, label));

const pathRequiredActionMap = new Map<string, PermissionAction>([
  ["/profile/password", "edit"],
]);

export function getObjectNamesForPath(pathname: string) {
  const normalizedPath = normalizePath(pathname);
  if (normalizedPath.startsWith("/appointments/video-call/")) {
    return ["video service"];
  }
  const direct = routeObjectMap.get(normalizedPath);

  if (direct && direct.size > 0) {
    return [...direct];
  }

  return [];
}

export function getRequiredActionForPath(pathname: string): PermissionAction | null {
  const normalizedPath = normalizePath(pathname);
  if (normalizedPath.startsWith("/appointments/video-call/")) {
    return "execute";
  }
  return pathRequiredActionMap.get(normalizedPath) ?? null;
}
