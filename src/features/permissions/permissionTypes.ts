export type PermissionAction = "view" | "add" | "edit" | "delete" | "execute";

export interface ObjectPermissionFlags {
  view: boolean;
  add: boolean;
  edit: boolean;
  delete: boolean;
  execute: boolean;
}

export interface PermissionContextValue {
  isLoading: boolean;
  isReady: boolean;
  error: string | null;
  can: (objectName: string, action: PermissionAction) => boolean;
  canAccessObject: (objectName: string) => boolean;
  canAccessPath: (pathname: string) => boolean;
  getObjectPermissions: (objectName: string) => ObjectPermissionFlags;
  refreshPermissions: () => void;
}

export const defaultPermissions: ObjectPermissionFlags = {
  view: false,
  add: false,
  edit: false,
  delete: false,
  execute: false,
};
