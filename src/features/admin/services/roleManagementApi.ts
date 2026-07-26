import { apiRequest } from "@/services/api/client";
import { normalizeAppRole } from "@/constants/roles";

export type PermissionField = "view" | "add" | "edit" | "delete" | "execute";

export interface SystemObject {
  sys_obj_id: string;
  object_name: string;
  system_object_name?: string | null;
  display_name?: string | null;
  module?: string | null;
  description?: string | null;
}

export interface UserRoleRecord {
  role_id: string;
  role_name: string;
  description?: string | null;
  is_system?: boolean;
  clinic_id?: string | null;
}

export interface RolePermissionRecord {
  permission_id: string;
  role_id: string;
  sys_obj_id: string;
  clinic_id?: string | null;
  object_name?: string | null;
  system_object_name?: string | null;
  display_name?: string | null;
  module?: string | null;
  description?: string | null;
  view: boolean;
  add: boolean;
  edit: boolean;
  delete: boolean;
  execute?: boolean;
}

export interface CreateRolePermissionPayload {
  role_id: string;
  sys_obj_id: string;
  view: boolean;
  add: boolean;
  edit: boolean;
  delete: boolean;
  execute?: boolean;
  user_id?: string | number | null;
  clinic_id?: string | number | null;
}

export interface PermissionMap {
  [objectName: string]: {
    view: boolean;
    add: boolean;
    edit: boolean;
    delete: boolean;
    execute?: boolean;
  };
}

type PermissionApiValue = {
  view?: boolean | number;
  can_view?: boolean | number;
  add?: boolean | number;
  can_add?: boolean | number;
  edit?: boolean | number;
  can_edit?: boolean | number;
  delete?: boolean | number;
  can_delete?: boolean | number;
  execute?: boolean | number;
  can_execute?: boolean | number;
};

type PermissionApiRecord = Record<string, PermissionApiValue>;

function isPermissionApiRecord(value: unknown): value is PermissionApiRecord {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function asArray<T = any>(value: any): T[] {
  if (Array.isArray(value)) return value as T[];
  if (Array.isArray(value?.data)) return value.data as T[];
  if (Array.isArray(value?.rows)) return value.rows as T[];
  return [];
}

function mapSystemObject(item, fallback?: Partial<SystemObject>): SystemObject {
  const resolvedDisplayName =
    item?.display_name ??
    item?.system_object_name ??
    fallback?.display_name ??
    fallback?.system_object_name ??
    null;

  return {
    sys_obj_id: String(
      item?.sys_obj_id ??
        item?.id ??
        item?.object_id ??
        fallback?.sys_obj_id ??
        "",
    ),
    object_name: String(
      item?.object_name ??
        item?.name ??
        item?.menu_name ??
        fallback?.object_name ??
        "",
    ).trim(),
    system_object_name:
      resolvedDisplayName == null ? null : String(resolvedDisplayName).trim(),
    display_name:
      resolvedDisplayName == null ? null : String(resolvedDisplayName).trim(),
    module:
      item?.module == null
        ? (fallback?.module ?? null)
        : String(item.module).trim(),
    description:
      item?.description == null
        ? (fallback?.description ?? null)
        : String(item.description),
  };
}

function toBoolean(value: unknown) {
  if (typeof value === "boolean") {
    return value;
  }

  if (typeof value === "number") {
    return value === 1;
  }

  if (typeof value === "string") {
    return ["true", "1", "yes", "y"].includes(value.toLowerCase());
  }

  return false;
}

export function normalizeRoleName(role: string) {
  return normalizeAppRole(role);
}

export function prettifyRoleName(role: string) {
  return role.replace(/_/g, " ").replace(/\b\w/g, (char) => char.toUpperCase());
}

export function normalizeMenuName(name: string) {
  return name.trim().toLowerCase().replace(/\s+/g, " ");
}

export async function fetchSystemObjects() {
  const payload = await apiRequest<any>("/system_object/list");
  return asArray(payload)
    .map((item) => mapSystemObject(item))
    .filter((item) => item.sys_obj_id && item.object_name);
}

export async function fetchSystemObjectById(systemObjectId: string) {
  const data = await apiRequest<any>(
    `/system_object/${encodeURIComponent(systemObjectId)}`,
  );
  const mapped = mapSystemObject(data);
  if (!mapped.sys_obj_id || !mapped.object_name) {
    throw new Error("Invalid system object data");
  }
  return mapped;
}

export async function fetchSystemObjectsByName(name: string) {
  const payload = await apiRequest<any>(
    `/system_object/name/${encodeURIComponent(name)}`,
  );
  return asArray(payload)
    .map((item) => mapSystemObject(item))
    .filter((item) => item.sys_obj_id && item.object_name);
}

export async function fetchSystemObjectsByModule(moduleName: string) {
  const payload = await apiRequest<any>(
    `/system_object/module/${encodeURIComponent(moduleName)}`,
  );
  return asArray(payload)
    .map((item) => mapSystemObject(item))
    .filter((item) => item.sys_obj_id && item.object_name);
}

export async function createSystemObject(payload: {
  object_name: string;
  system_object_name?: string | null;
  display_name?: string | null;
  module?: string | null;
  description?: string | null;
}) {
  const displayName =
    payload.display_name ?? payload.system_object_name ?? null;
  const data = await apiRequest<any>("/system_object/add", {
    method: "POST",
    body: JSON.stringify({
      object_name: payload.object_name,
      display_name: displayName,
      module: payload.module ?? null,
      description: payload.description ?? null,
    }),
  });

  return {
    ...mapSystemObject(data, payload),
  };
}

export async function updateSystemObject(
  systemObjectId: string,
  payload: {
    object_name?: string;
    system_object_name?: string | null;
    display_name?: string | null;
    module?: string | null;
    description?: string | null;
  },
) {
  const displayName =
    payload.display_name ?? payload.system_object_name ?? null;
  const data = await apiRequest<any>(
    `/system_object/update/${systemObjectId}`,
    {
      method: "PUT",
      body: JSON.stringify({
        object_name: payload.object_name,
        display_name: displayName,
        module: payload.module ?? null,
        description: payload.description ?? null,
      }),
    },
  );

  return {
    ...mapSystemObject(data, { ...payload, sys_obj_id: systemObjectId }),
  };
}

export async function deleteSystemObject(systemObjectId: string) {
  const data = await apiRequest<any>(
    `/system_object/delete/${encodeURIComponent(systemObjectId)}`,
    {
      method: "DELETE",
    },
  );
  return mapSystemObject(data, { sys_obj_id: systemObjectId });
}

export async function fetchUserRoles(clinicId?: string | number | null) {
  const query =
    clinicId == null || !String(clinicId).trim()
      ? ""
      : `?clinic_id=${encodeURIComponent(String(clinicId))}`;
  const payload = await apiRequest<any>(`/user_role/list${query}`);
  return asArray(payload)
    .map((item) => ({
      role_id: String(item.role_id ?? item.id ?? ""),
      role_name: String(item.role_name ?? item.role ?? item.name ?? "").trim(),
      description:
        item.description == null ? null : String(item.description).trim(),
      is_system: toBoolean(item.is_system),
      clinic_id: item.clinic_id == null ? null : String(item.clinic_id).trim(),
    }))
    .filter((item) => item.role_id && item.role_name);
}

export async function createUserRole(payload: {
  role_name: string;
  clinic_id?: string | number | null;
}) {
  const data = await apiRequest<any>("/user_role/add", {
    method: "POST",
    body: JSON.stringify({
      role_name: payload.role_name,
      clinic_id:
        payload.clinic_id == null || !String(payload.clinic_id).trim()
          ? null
          : Number(payload.clinic_id),
    }),
  });

  return {
    role_id: String(data.role_id ?? data.id ?? ""),
    role_name: String(data.role_name ?? data.role ?? payload.role_name).trim(),
    description:
      data.description == null ? null : String(data.description).trim(),
    is_system: toBoolean(data.is_system),
    clinic_id:
      data.clinic_id == null
        ? payload.clinic_id == null
          ? null
          : String(payload.clinic_id).trim()
        : String(data.clinic_id).trim(),
  } satisfies UserRoleRecord;
}

export async function updateUserRole(
  roleId: string,
  payload: { role_name: string },
) {
  const data = await apiRequest<any>(`/user_role/update/${roleId}`, {
    method: "PUT",
    body: JSON.stringify({
      role_name: payload.role_name,
    }),
  });

  return {
    role_id: String(data.role_id ?? roleId),
    role_name: String(data.role_name ?? data.role ?? payload.role_name).trim(),
    description:
      data.description == null ? null : String(data.description).trim(),
    is_system: toBoolean(data.is_system),
  } satisfies UserRoleRecord;
}

export async function fetchRolePermissions(clinicId: string | number) {
  const payload = await apiRequest<any>(
    `/role_per/list?clinic_id=${encodeURIComponent(String(clinicId))}`,
  );
  return asArray(payload).map(
    (item) =>
      ({
        permission_id: String(item.permission_id ?? item.id ?? ""),
        role_id: String(item.role_id ?? ""),
        sys_obj_id: String(item.sys_obj_id ?? ""),
        clinic_id:
          item.clinic_id == null ? null : String(item.clinic_id).trim(),
        object_name:
          item.object_name == null ? null : String(item.object_name).trim(),
        system_object_name:
          item.system_object_name == null
            ? item.display_name == null
              ? null
              : String(item.display_name).trim()
            : String(item.system_object_name).trim(),
        display_name:
          item.display_name == null ? null : String(item.display_name).trim(),
        module: item.module == null ? null : String(item.module).trim(),
        description:
          item.description == null ? null : String(item.description),
        view: toBoolean(item.view ?? item.can_view),
        add: toBoolean(item.add ?? item.can_add),
        edit: toBoolean(item.edit ?? item.can_edit),
        delete: toBoolean(item.delete ?? item.can_delete),
        execute: toBoolean(item.execute ?? item.can_execute),
      }) satisfies RolePermissionRecord,
  );
}
export async function createRolePermission(
  payload: CreateRolePermissionPayload,
): Promise<RolePermissionRecord> {
  const apiPayload = {
    role_id: payload.role_id,
    sys_obj_id: payload.sys_obj_id,
    can_view: payload.view ? 1 : 0,
    can_add: payload.add ? 1 : 0,
    can_edit: payload.edit ? 1 : 0,
    can_delete: payload.delete ? 1 : 0,
    can_execute: payload.execute ? 1 : 0,
    user_id:
      payload.user_id == null || !String(payload.user_id).trim()
        ? null
        : Number(payload.user_id),
    clinic_id:
      payload.clinic_id == null || !String(payload.clinic_id).trim()
        ? null
        : Number(payload.clinic_id),
  };

  const data = await apiRequest<any>("/role_per/add", {
    method: "POST",
    body: JSON.stringify(apiPayload),
  });

  return {
    permission_id: String(data.permission_id ?? data.id ?? ""),
    role_id: String(data.role_id ?? payload.role_id),
    sys_obj_id: String(data.sys_obj_id ?? payload.sys_obj_id),
    view: toBoolean(data.view ?? data.can_view ?? payload.view),
    add: toBoolean(data.add ?? data.can_add ?? payload.add),
    edit: toBoolean(data.edit ?? data.can_edit ?? payload.edit),
    delete: toBoolean(data.delete ?? data.can_delete ?? payload.delete),
    execute: toBoolean(data.execute ?? data.can_execute ?? payload.execute),
  } satisfies RolePermissionRecord;
}

export async function updateRolePermission(
  permissionId: string,
  payload: Partial<Omit<RolePermissionRecord, "permission_id">>,
): Promise<RolePermissionRecord> {
  const apiPayload: Record<string, 0 | 1> = {};
  if (typeof payload.view === "boolean")
    apiPayload.can_view = payload.view ? 1 : 0;
  if (typeof payload.add === "boolean")
    apiPayload.can_add = payload.add ? 1 : 0;
  if (typeof payload.edit === "boolean")
    apiPayload.can_edit = payload.edit ? 1 : 0;
  if (typeof payload.delete === "boolean")
    apiPayload.can_delete = payload.delete ? 1 : 0;
  if (typeof payload.execute === "boolean")
    apiPayload.can_execute = payload.execute ? 1 : 0;

  const data = await apiRequest<any>(`/role_per/update/${permissionId}`, {
    method: "PUT",
    body: JSON.stringify(apiPayload),
  });

  return {
    permission_id: String(data.permission_id ?? permissionId),
    role_id: String(data.role_id ?? payload.role_id ?? ""),
    sys_obj_id: String(data.sys_obj_id ?? payload.sys_obj_id ?? ""),
    view: toBoolean(data.view ?? data.can_view ?? payload.view),
    add: toBoolean(data.add ?? data.can_add ?? payload.add),
    edit: toBoolean(data.edit ?? data.can_edit ?? payload.edit),
    delete: toBoolean(data.delete ?? data.can_delete ?? payload.delete),
    execute: toBoolean(data.execute ?? data.can_execute ?? payload.execute),
  } satisfies RolePermissionRecord;
}

export async function fetchPermissionMapByRole(roleId: string) {
  const payload = await apiRequest<PermissionApiRecord | { data?: unknown }>(
    `/role_per/permission/${roleId}`,
  );
  const data = isPermissionApiRecord(payload)
    ? payload
    : isPermissionApiRecord(payload?.data)
      ? payload.data
      : {};

  return Object.entries(data || {}).reduce<PermissionMap>(
    (acc, [key, value]) => {
      acc[key] = {
        view: toBoolean(value?.view ?? value?.can_view),
        add: toBoolean(value?.add ?? value?.can_add),
        edit: toBoolean(value?.edit ?? value?.can_edit),
        delete: toBoolean(value?.delete ?? value?.can_delete),
        execute: toBoolean(value?.execute ?? value?.can_execute),
      };
      return acc;
    },
    {},
  );
}
