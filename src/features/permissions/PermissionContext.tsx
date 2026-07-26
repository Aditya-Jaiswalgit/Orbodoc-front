import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useAuth } from "@/contexts/AuthContext";
import {
  fetchPermissionMapByRole,
  fetchSystemObjects,
  normalizeRoleName,
} from "@/features/admin/services/roleManagementApi";
import { objectNameAliases } from "./permissionAliases";
import {
  defaultPermissions,
  type ObjectPermissionFlags,
  type PermissionAction,
  type PermissionContextValue,
} from "./permissionTypes";
import {
  isSuperAdminRole,
  mergeFlags,
  normalizeObjectKey,
  normalizeObjectNameToken,
  toFlags,
} from "./permissionUtils";
import {
  getObjectNamesForPath,
  getRequiredActionForPath,
} from "@/features/permissions/routeObjectMap";

export type {
  ObjectPermissionFlags,
  PermissionAction,
  PermissionContextValue,
} from "./permissionTypes";

const PermissionContext = createContext<PermissionContextValue | undefined>(undefined);

export function PermissionProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated, permissions: authPermissions, role, user } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [permissionByObject, setPermissionByObject] = useState<Record<string, ObjectPermissionFlags>>({});
  const [displayNameToObjectName, setDisplayNameToObjectName] = useState<Record<string, string>>({});
  const [refreshTick, setRefreshTick] = useState(0);

  const refreshPermissions = useCallback(() => {
    setRefreshTick((prev) => prev + 1);
  }, []);

  useEffect(() => {
    const onPermissionUpdated = () => {
      refreshPermissions();
    };

    window.addEventListener("rbac:permissions-updated", onPermissionUpdated);
    return () => {
      window.removeEventListener("rbac:permissions-updated", onPermissionUpdated);
    };
  }, [refreshPermissions]);

  useEffect(() => {
    let mounted = true;

    const buildObjectPermissionMap = (source: Record<string, any>) => {
      const nextMap: Record<string, ObjectPermissionFlags> = {};
      Object.entries(source || {}).forEach(([objectName, flags]) => {
        const key = normalizeObjectKey(objectName);
        nextMap[key] = mergeFlags(
          nextMap[key] ?? defaultPermissions,
          toFlags(flags),
        );
      });
      return nextMap;
    };

    const getFallbackPermissionMap = () => {
      const authMap =
        authPermissions && typeof authPermissions === "object"
          ? buildObjectPermissionMap(authPermissions)
          : {};
      if (Object.keys(authMap).length > 0) {
        return authMap;
      }

      if (typeof window === "undefined") {
        return {};
      }

      const rawCandidates = [
        sessionStorage.getItem("rolePermissions"),
        sessionStorage.getItem("permissions"),
      ];

      for (const raw of rawCandidates) {
        if (!raw) continue;
        try {
          const parsed = JSON.parse(raw) as Record<string, any>;
          const built = buildObjectPermissionMap(parsed);
          if (Object.keys(built).length > 0) {
            return built;
          }
        } catch {
          // ignore malformed cached permissions
        }
      }

      return {};
    };

    const loadPermissions = async () => {
      if (!isAuthenticated || !role) {
        if (!mounted) return;
        setPermissionByObject({});
        setIsReady(true);
        setIsLoading(false);
        setError(null);
        return;
      }

      setIsLoading(true);
      setIsReady(false);
      setError(null);

      try {
        const fallbackPermissionMap = getFallbackPermissionMap();
        const storedUser =
          typeof window === "undefined"
            ? null
            : (() => {
                try {
                  const raw = sessionStorage.getItem("user");
                  return raw ? (JSON.parse(raw) as { role_id?: string; roleId?: string }) : null;
                } catch {
                  return null;
                }
              })();

        const resolvedRoleId = String(
          (user as { role_id?: string; roleId?: string } | null)?.role_id ??
          (user as { role_id?: string; roleId?: string } | null)?.roleId ??
          storedUser?.role_id ??
          storedUser?.roleId ??
          sessionStorage.getItem("rolePermissionRoleId") ??
          "",
        ).trim();

        if (!resolvedRoleId) {
          if (!mounted) return;
          setPermissionByObject(getFallbackPermissionMap());
          setDisplayNameToObjectName({});
          setIsReady(true);
          setError(null);
          return;
        }

        const permissionMap = await fetchPermissionMapByRole(resolvedRoleId);
        const systemObjects = await fetchSystemObjects().catch(() => []);

        const fetchedPermissionMap = buildObjectPermissionMap(permissionMap || {});
        const nextMap =
          Object.keys(fetchedPermissionMap).length > 0
            ? fetchedPermissionMap
            : fallbackPermissionMap;

        const nextDisplayNameMap: Record<string, string> = {};
        systemObjects.forEach((item) => {
          const objectName = String(item.object_name || "").trim();
          const displayName = String(item.display_name ?? item.system_object_name ?? "").trim();
          if (!objectName || !displayName) {
            return;
          }
          nextDisplayNameMap[normalizeObjectKey(displayName)] = objectName;
        });

        if (!mounted) return;
        setPermissionByObject(nextMap);
        setDisplayNameToObjectName(nextDisplayNameMap);

        sessionStorage.setItem("rolePermissions", JSON.stringify(permissionMap || {}));
        sessionStorage.setItem("rolePermissionRoleId", resolvedRoleId);

        setIsReady(true);
      } catch (err) {
        if (!mounted) return;
        setPermissionByObject(getFallbackPermissionMap());
        setDisplayNameToObjectName({});
        setError(err instanceof Error ? err.message : "Failed to load permissions");
        setIsReady(true);
      } finally {
        if (mounted) {
          setIsLoading(false);
        }
      }
    };

    loadPermissions();
    return () => {
      mounted = false;
    };
  }, [authPermissions, isAuthenticated, role, user, refreshTick]);

  const getObjectPermissions = useCallback(
    (objectName: string): ObjectPermissionFlags => {
      const fallbackMap: Record<string, ObjectPermissionFlags> = {};
      if (Object.keys(permissionByObject).length === 0 && typeof window !== "undefined") {
        try {
          const raw = sessionStorage.getItem("rolePermissions");
          const parsed = raw ? (JSON.parse(raw) as Record<string, any>) : {};
          Object.entries(parsed || {}).forEach(([key, flags]) => {
            fallbackMap[normalizeObjectKey(key)] = toFlags(flags);
          });
        } catch {
          // ignore cache parse failures
        }
      }

      const labelKey = normalizeObjectKey(objectName);
      const mappedObjectName = displayNameToObjectName[labelKey] || "";
      const aliasCandidates = objectNameAliases[labelKey] || [];
      const tokenCandidates = [normalizeObjectNameToken(objectName)];
      const keys = [
        labelKey,
        mappedObjectName ? normalizeObjectKey(mappedObjectName) : "",
        ...aliasCandidates.map(normalizeObjectKey),
        ...tokenCandidates.map(normalizeObjectKey),
      ].filter(Boolean);

      for (const key of keys) {
        if (permissionByObject[key]) {
          return permissionByObject[key];
        }
        if (fallbackMap[key]) {
          return fallbackMap[key];
        }
      }

      return defaultPermissions;
    },
    [displayNameToObjectName, permissionByObject],
  );

  const can = useCallback(
    (objectName: string, action: PermissionAction) => {
      if (isSuperAdminRole(role)) {
        return true;
      }
      const permission = getObjectPermissions(objectName);
      return permission[action];
    },
    [getObjectPermissions, role],
  );

  const canAccessObject = useCallback(
    (objectName: string) => {
      if (isSuperAdminRole(role)) {
        return true;
      }
      const permission = getObjectPermissions(objectName);
      return permission.view;
    },
    [getObjectPermissions, role],
  );

  const canAccessPath = useCallback(
    (pathname: string) => {
      if (isSuperAdminRole(role)) {
        return true;
      }
      const normalizedPath =
        pathname.trim().toLowerCase().replace(/\/+$/, "") || "/";
      const normalizedRole = normalizeRoleName(role);
      if (
        normalizedPath.startsWith("/appointments/video-call/") &&
        ["clinic_admin", "doctor", "patient"].includes(normalizedRole)
      ) {
        return true;
      }
      if (
        normalizedPath === "/dashboard" ||
        normalizedPath.endsWith("/dashboard")
      ) {
        return true;
      }
      const objectNames = getObjectNamesForPath(pathname);
      if (objectNames.length === 0) {
        return true;
      }
      const requiredAction = getRequiredActionForPath(pathname);
      return objectNames.some((name) => can(name, requiredAction ?? "view"));
    },
    [can, role],
  );

  const value = useMemo<PermissionContextValue>(
    () => ({
      isLoading,
      isReady,
      error,
      can,
      canAccessObject,
      canAccessPath,
      getObjectPermissions,
      refreshPermissions,
    }),
    [can, canAccessObject, canAccessPath, error, getObjectPermissions, isLoading, isReady, refreshPermissions],
  );

  return <PermissionContext.Provider value={value}>{children}</PermissionContext.Provider>;
}

export function usePermissionContext() {
  const context = useContext(PermissionContext);
  if (!context) {
    throw new Error("usePermissionContext must be used within PermissionProvider");
  }
  return context;
}

export function useOptionalPermissionContext() {
  return useContext(PermissionContext);
}
