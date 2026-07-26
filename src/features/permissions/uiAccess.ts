import * as React from "react";
import { getObjectNamesForPath } from "@/features/permissions/routeObjectMap";
import { useOptionalPermissionContext, type PermissionAction } from "@/features/permissions/PermissionContext";

function getCurrentPathname() {
  if (typeof window === "undefined") {
    return "/";
  }
  return window.location.pathname || "/";
}

export function getTextFromNode(node: React.ReactNode): string {
  if (node == null || typeof node === "boolean") {
    return "";
  }
  if (typeof node === "string" || typeof node === "number") {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node.map(getTextFromNode).join(" ");
  }
  if (React.isValidElement(node)) {
    return getTextFromNode(node.props?.children);
  }
  return "";
}

export function inferActionFromLabel(label: string): PermissionAction | null {
  const text = label.trim().toLowerCase();
  if (!text) {
    return null;
  }

  if (/\b(add|create|import|new)\b/.test(text)) {
    return "add";
  }

  if (/\b(edit|update|modify|save)\b/.test(text)) {
    return "edit";
  }

  if (/\b(delete|remove)\b/.test(text)) {
    return "delete";
  }

  if (/\b(export|download|upload|print|send)\b/.test(text)) {
    return "execute";
  }

  return null;
}

export function useRouteActionAccess(action: PermissionAction | null, objectName?: string) {
  const context = useOptionalPermissionContext();
  const pathname = getCurrentPathname();
  const objects = objectName ? [objectName] : getObjectNamesForPath(pathname);

  if (!context || !action) {
    return true;
  }

  if (objects.length === 0) {
    return true;
  }

  return objects.some((name) => context.can(name, action));
}

export function useRouteReadAccess(objectName?: string) {
  const context = useOptionalPermissionContext();
  const pathname = getCurrentPathname();
  const objects = objectName ? [objectName] : getObjectNamesForPath(pathname);

  if (!context) {
    return true;
  }

  if (objects.length === 0) {
    return true;
  }

  return objects.some((name) => context.can(name, "view"));
}
