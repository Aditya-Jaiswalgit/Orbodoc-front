import React from "react";
import { usePermission } from "@/context/PermissionContext";

export default function PermissionButton({
  object,
  action = "can_view",
  objectName,
  children,
  fallback = null,
  ...props
}) {
  const targetObject = object || objectName;
  const allowed = usePermission(targetObject, action);
  if (!allowed) return fallback;

  return (
    <button type="button" {...props}>
      {children}
    </button>
  );
}
