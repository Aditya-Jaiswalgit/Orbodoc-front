import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import api from "@/utils/api";
import { suppressUnauthorizedRedirects } from "@/config/api";
import type { AuthContextType, Clinic } from "./authTypes";
import { isMultiPlanValue } from "./authUtils";
import { normalizeAppRole } from "@/constants/roles";
import {
  isTenDigitPhone,
  normalizePhoneInput,
  TEN_DIGIT_PHONE_MESSAGE,
} from "@/utils/phoneValidation";
import { fetchMyClinics } from "@/services/api/clinics/myClinics";

const AuthContext = createContext<AuthContextType | null>(null);

const getStoredAuthSnapshot = (): AuthContextType => {
  const storedUserRaw = sessionStorage.getItem("user");
  const storedClinicsRaw = sessionStorage.getItem("clinics");
  const storedPermissionsRaw = sessionStorage.getItem("permissions");
  const storedPlanRaw = sessionStorage.getItem("plan");
  const storedToken = sessionStorage.getItem("token");
  const storedActiveClinicId = sessionStorage.getItem("activeClinicId");

  const user = storedUserRaw ? JSON.parse(storedUserRaw) : null;
  const assignedClinics = storedClinicsRaw ? JSON.parse(storedClinicsRaw) : [];
  const permissions = storedPermissionsRaw ? JSON.parse(storedPermissionsRaw) : {};
  const plan = storedPlanRaw ? JSON.parse(storedPlanRaw) : null;
  const parsedClinicId = storedActiveClinicId
    ? Number.parseInt(storedActiveClinicId, 10)
    : NaN;
  const activeClinicId = Number.isFinite(parsedClinicId) ? parsedClinicId : null;
  const activeClinic =
    assignedClinics.find((clinic: Clinic) => Number(clinic.id) === Number(activeClinicId)) ||
    null;

  return {
    user,
    activeClinicId,
    assignedClinics,
    activeClinic,
    isMultiClinic: assignedClinics.length > 1,
    permissions,
    plan,
    isMultiPlan: isMultiPlanValue(plan),
    login: () => undefined,
    logout: () => undefined,
    switchClinic: async () => undefined,
    refreshClinics: async () => undefined,
    loginStaff: async () => undefined,
    loginPatient: async () => undefined,
    reloadFromStorage: () => undefined,
    token: storedToken,
    role: user?.role || user?.roleName || user?.role_name || null,
    isAuthenticated: !!user,
    isLoading: false,
  };
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<any>(() => {
    const saved = sessionStorage.getItem("user");
    return saved ? JSON.parse(saved) : null;
  });

  const [activeClinicId, setActiveClinicId] = useState<number | null>(() => {
    const savedClinicId = sessionStorage.getItem("activeClinicId");
    if (!savedClinicId) {
      return null;
    }
    const parsedClinicId = parseInt(savedClinicId, 10);
    return Number.isFinite(parsedClinicId) ? parsedClinicId : null;
  });

  const [assignedClinics, setAssignedClinics] = useState<Clinic[]>(() => {
    const saved = sessionStorage.getItem("clinics");
    return saved ? JSON.parse(saved) : [];
  });

  const [permissions, setPermissions] = useState<Record<string, any>>(() => {
    const saved = sessionStorage.getItem("permissions");
    return saved ? JSON.parse(saved) : {};
  });

  const [plan, setPlan] = useState<any>(() => {
    const saved = sessionStorage.getItem("plan");
    return saved ? JSON.parse(saved) : null;
  });

  const login = useCallback((data) => {
    const payload = data?.data || data;
    const rawUser = payload?.user || payload?.staff || payload?.patient || null;
    const token =
      payload?.token || payload?.accessToken || payload?.access_token || "";

    const normalizedRole = normalizeAppRole(
      rawUser?.role ?? rawUser?.roleName ?? rawUser?.role_name ?? "",
    );

    const normalizedClinics: Clinic[] = Array.isArray(rawUser?.clinics)
      ? rawUser.clinics
      : Array.isArray(payload?.clinics)
        ? payload.clinics
        : [];
    const fallbackClinicId =
      normalizedClinics.find((clinic) => Number(clinic.is_primary) === 1)?.id ??
      normalizedClinics[0]?.id ??
      null;

    const derivedClinicId =
      rawUser?.activeClinicId ??
      rawUser?.clinic_id ??
      rawUser?.clinicId ??
      payload?.activeClinicId ??
      payload?.clinic_id ??
      payload?.clinicId ??
      fallbackClinicId;

    const derivedRoleId =
      rawUser?.role_id ??
      rawUser?.roleId ??
      payload?.role_id ??
      payload?.roleId ??
      payload?.user?.role_id ??
      payload?.user?.roleId ??
      payload?.staff?.role_id ??
      payload?.staff?.roleId ??
      payload?.patient?.role_id ??
      payload?.patient?.roleId ??
      null;

    const normalizedUser = {
      ...rawUser,
      full_name:
        rawUser?.full_name ??
        rawUser?.fullName ??
        rawUser?.name ??
        "",
      fullName:
        rawUser?.fullName ??
        rawUser?.full_name ??
        rawUser?.name ??
        "",
      role: normalizedRole || rawUser?.role,
      role_id: rawUser?.role_id ?? rawUser?.roleId ?? derivedRoleId,
      roleId: rawUser?.roleId ?? rawUser?.role_id ?? derivedRoleId,
      activeClinicId: derivedClinicId,
      clinic_id: rawUser?.clinic_id ?? rawUser?.clinicId ?? derivedClinicId,
      clinicId: rawUser?.clinicId ?? rawUser?.clinic_id ?? derivedClinicId,
    };

    sessionStorage.setItem("token", token);
    sessionStorage.setItem("accessToken", token);
    sessionStorage.setItem("user", JSON.stringify(normalizedUser));
    sessionStorage.setItem("role", String(normalizedUser.role || ""));
    if (normalizedUser.role_id != null && String(normalizedUser.role_id).trim()) {
      sessionStorage.setItem(
        "rolePermissionRoleId",
        String(normalizedUser.role_id),
      );
    } else {
      sessionStorage.removeItem("rolePermissionRoleId");
    }
    const normalizedClinicId = String(
      normalizedUser.activeClinicId ??
        normalizedUser.clinicId ??
        normalizedUser.clinic_id ??
        "",
    ).trim();
    if (normalizedClinicId) {
      sessionStorage.setItem("activeClinicId", normalizedClinicId);
      sessionStorage.setItem("clinic_id", normalizedClinicId);
    } else {
      sessionStorage.removeItem("activeClinicId");
      sessionStorage.removeItem("clinic_id");
    }
    sessionStorage.setItem("clinics", JSON.stringify(normalizedClinics));
    sessionStorage.setItem(
      "permissions",
      JSON.stringify(payload?.permissions || {}),
    );
    sessionStorage.setItem("plan", JSON.stringify(payload?.plan || null));
    setUser(normalizedUser);
    setActiveClinicId(normalizedUser.activeClinicId);
    setAssignedClinics(normalizedClinics);
    setPermissions(payload?.permissions || {});
    setPlan(payload?.plan || null);
  }, []);

  const logout = useCallback(() => {
    sessionStorage.clear();
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("accessToken");
    sessionStorage.removeItem("user");
    sessionStorage.removeItem("role");
    sessionStorage.removeItem("clinic_id");
    setUser(null);
    setActiveClinicId(null);
    setAssignedClinics([]);
    setPermissions({});
    setPlan(null);
  }, []);

  const switchClinic = useCallback(async (clinicId: number) => {
    const res = await api.post("/auth/switch-clinic", { clinicId });
    const nextToken = String(res.data?.token || "").trim();
    const nextClinic =
      assignedClinics.find((clinic) => Number(clinic.id) === Number(clinicId)) ||
      null;

    // Requests started just before the token swap can complete with a stale
    // 401. Do not let those responses clear the newly switched session.
    suppressUnauthorizedRedirects();

    if (nextToken) {
      sessionStorage.setItem("token", nextToken);
      sessionStorage.setItem("accessToken", nextToken);
    }
    sessionStorage.setItem("activeClinicId", String(clinicId));
    sessionStorage.setItem("clinic_id", String(clinicId));

    if (nextClinic?.name) {
      sessionStorage.setItem("clinic_name", String(nextClinic.name));
    } else {
      sessionStorage.removeItem("clinic_name");
    }

    const nextLogo = String(
      nextClinic?.logo_url ||
        nextClinic?.logo ||
        nextClinic?.clinic_logo_url ||
        "",
    ).trim();
    if (nextLogo) {
      sessionStorage.setItem("clinic_logo_url", nextLogo);
    } else {
      sessionStorage.removeItem("clinic_logo_url");
    }

    setUser((currentUser) => {
      if (!currentUser) return currentUser;
      const nextUser = {
        ...currentUser,
        activeClinicId: clinicId,
        clinicId,
        clinic_id: clinicId,
        clinicName: nextClinic?.name || "",
        clinic_name: nextClinic?.name || "",
        clinicLogo: nextLogo,
        clinic_logo_url: nextLogo,
      };
      sessionStorage.setItem("user", JSON.stringify(nextUser));
      // Keep the in-memory user identity stable. PermissionProvider depends on
      // this object and would otherwise replace the protected route with its
      // loading screen on every clinic change. Active clinic has dedicated
      // state below and is enough to update all clinic-scoped consumers.
      return currentUser;
    });
    setActiveClinicId(clinicId);
  }, [assignedClinics]);

  const refreshClinics = useCallback(async () => {
    const clinics = await fetchMyClinics({ force: true });
    sessionStorage.setItem("clinics", JSON.stringify(clinics));
    setAssignedClinics(clinics as Clinic[]);
  }, []);

  const loginStaff = useCallback(
    async (email: string, password: string) => {
      try {
        const res = await api.post("/auth/staff/login", { email, password });
        login(res.data);
      } catch (err) {
        const e = err as {
          response?: { status?: number; data?: unknown };
          message?: string;
        };
        console.error("[Auth Debug] Staff login failed:", {
          status: e?.response?.status,
          data: e?.response?.data,
          message: e?.message,
        });
        throw err;
      }
    },
    [login],
  );

  const loginPatient = useCallback(
    async (phone: string, password: string) => {
      if (!isTenDigitPhone(phone)) {
        throw new Error(TEN_DIGIT_PHONE_MESSAGE);
      }
      const normalizedPhone = normalizePhoneInput(phone);
      console.log("[Auth Debug] Patient login request:", {
        phone: normalizedPhone,
      });
      try {
        const res = await api.post("/auth/patient/login", {
          phone: normalizedPhone,
          password,
        });
        console.log("[Auth Debug] Patient login response:", res.data);
        const payload = res.data?.data || res.data;
        const normalized = {
          token:
            payload?.accessToken || payload?.access_token || payload?.token,
          user: payload?.user || payload?.patient || null,
        };
        console.log("[Auth Debug] Patient normalized payload:", normalized);
        if (normalized.user && !normalized.user.clinics) {
          const clinicId =
            normalized.user.clinicId ?? normalized.user.clinic_id ?? null;
          normalized.user.clinics = clinicId
            ? [
                {
                  id: clinicId,
                  name: normalized.user.clinicName || "",
                  is_primary: 1,
                },
              ]
            : [];
          normalized.user.activeClinicId = clinicId;
        }
        login(normalized);
      } catch (err) {
        const e = err as {
          response?: { status?: number; data?: unknown };
          message?: string;
        };
        console.error("[Auth Debug] Patient login failed:", {
          status: e?.response?.status,
          data: e?.response?.data,
          message: e?.message,
        });
        throw err;
      }
    },
    [login],
  );

  const reloadFromStorage = useCallback(() => {
    const savedUser = sessionStorage.getItem("user");
    const savedActiveClinic = sessionStorage.getItem("activeClinicId");
    const savedClinics = sessionStorage.getItem("clinics");
    const savedPermissions = sessionStorage.getItem("permissions");
    const savedPlan = sessionStorage.getItem("plan");
    const parsedActiveClinic = savedActiveClinic
      ? parseInt(savedActiveClinic, 10)
      : NaN;
    setUser(savedUser ? JSON.parse(savedUser) : null);
    setActiveClinicId(Number.isFinite(parsedActiveClinic) ? parsedActiveClinic : null);
    setAssignedClinics(savedClinics ? JSON.parse(savedClinics) : []);
    setPermissions(savedPermissions ? JSON.parse(savedPermissions) : {});
    setPlan(savedPlan ? JSON.parse(savedPlan) : null);
  }, []);

  const isMultiClinic = assignedClinics.length > 1;
  const activeClinic = useMemo(
    () => assignedClinics.find((c) => Number(c.id) === Number(activeClinicId)),
    [assignedClinics, activeClinicId],
  );

  const value: AuthContextType = {
    user,
    activeClinicId,
    assignedClinics,
    activeClinic,
    isMultiClinic,
    permissions,
    plan,
    isMultiPlan: isMultiPlanValue(plan),
    login,
    logout,
    switchClinic,
    refreshClinics,
    token: sessionStorage.getItem("token"),
    role: user?.role || user?.roleName || user?.role_name || null,
    isAuthenticated: !!user,
    isLoading: false,
    loginStaff,
    loginPatient,
    reloadFromStorage,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    console.warn("useAuth fallback used without AuthProvider");
    return getStoredAuthSnapshot();
  }
  return ctx;
};
