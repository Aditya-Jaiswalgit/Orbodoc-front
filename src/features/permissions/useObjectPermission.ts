import { useMemo } from "react";
import { usePermissionContext } from "@/features/permissions/PermissionContext";

export function useObjectPermission(objectName: string) {
  const { can, canAccessObject, getObjectPermissions } = usePermissionContext();

  return useMemo(() => {
    const permissions = getObjectPermissions(objectName);
    return {
      permissions,
      canAccess: canAccessObject(objectName),
      canView: can(objectName, "view"),
      canAdd: can(objectName, "add"),
      canEdit: can(objectName, "edit"),
      canDelete: can(objectName, "delete"),
      canExecute: can(objectName, "execute"),
    };
  }, [can, canAccessObject, getObjectPermissions, objectName]);
}

