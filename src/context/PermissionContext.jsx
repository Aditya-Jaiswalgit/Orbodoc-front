import React, { createContext, useContext, useMemo } from "react";

const PermissionContext = createContext({});

const DEFAULT_PERMISSIONS = {
  can_view: false,
  can_add: false,
  can_edit: false,
  can_delete: false,
  can_execute: false,
};

export function PermissionProvider({ permissions, children }) {
  const value = useMemo(() => permissions || {}, [permissions]);
  return <PermissionContext.Provider value={value}>{children}</PermissionContext.Provider>;
}

export function usePermission(objectName, action) {
  const permissions = useContext(PermissionContext);
  return permissions?.[objectName]?.[action] ?? false;
}

export function useObjectPermissions(objectName) {
  const permissions = useContext(PermissionContext);
  return permissions?.[objectName] ?? DEFAULT_PERMISSIONS;
}

