import { normalizeRoleName } from "@/features/admin/services/roleManagementApi";
import type { ObjectPermissionFlags } from "./permissionTypes";

export function normalizeObjectKey(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, " ");
}

export function normalizeObjectNameToken(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .replace(/_+/g, "_");
}

export function isSuperAdminRole(role: string | null | undefined) {
  return normalizeRoleName(role ?? "") === "super_admin";
}

export function mergeFlags(
  current: ObjectPermissionFlags,
  next: Partial<ObjectPermissionFlags>,
): ObjectPermissionFlags {
  return {
    view: current.view || Boolean(next.view),
    add: current.add || Boolean(next.add),
    edit: current.edit || Boolean(next.edit),
    delete: current.delete || Boolean(next.delete),
    execute: current.execute || Boolean(next.execute),
  };
}

function toBool(value: unknown) {
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value === 1;
  if (typeof value === "string") {
    return ["1", "true", "yes", "y"].includes(value.trim().toLowerCase());
  }
  return false;
}

export function toFlags(input: any): ObjectPermissionFlags {
  return {
    view: toBool(input?.view ?? input?.can_view),
    add: toBool(input?.add ?? input?.can_add),
    edit: toBool(input?.edit ?? input?.can_edit),
    delete: toBool(input?.delete ?? input?.can_delete),
    execute: toBool(input?.execute ?? input?.can_execute),
  };
}
