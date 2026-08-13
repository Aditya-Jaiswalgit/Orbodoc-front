import { useEffect, useState } from "react";
import { apiRequest } from "@/services/api/client";
import { fetchMyClinics } from "@/services/api/clinics/myClinics";
import { normalizeAppRole } from "@/constants/roles";

type DashboardClinicOption = {
  id: string | number;
  name?: string;
  is_primary?: number;
  logo_url?: string | null;
  logo?: string | null;
  clinic_logo_url?: string | null;
};

type DashboardUser = {
  roleName?: string;
  role?: string;
  activeClinicId?: string | number | null;
  clinicId?: string | number | null;
  clinic_id?: string | number | null;
  clinicName?: string;
  clinic_name?: string;
  clinicLogo?: string | null;
  clinic_logo_url?: string | null;
  clinics?: DashboardClinicOption[];
};

const normalizeClinicOptions = (payload: unknown): DashboardClinicOption[] => {
  const source = Array.isArray(payload)
    ? payload
    : Array.isArray((payload as { clinics?: unknown[] })?.clinics)
      ? (payload as { clinics: unknown[] }).clinics
      : Array.isArray((payload as { data?: unknown[] })?.data)
        ? (payload as { data: unknown[] }).data
        : [];

  return source
    .map((item) => {
      const clinic = item as {
        id?: string | number;
        clinic_id?: string | number;
        name?: string;
        clinic_name?: string;
        is_primary?: number;
        logo_url?: string | null;
        logo?: string | null;
        clinic_logo_url?: string | null;
      };
      const id = clinic.id ?? clinic.clinic_id ?? "";
      return {
        id,
        name: clinic.name ?? clinic.clinic_name ?? `Clinic ${id}`,
        is_primary: clinic.is_primary,
        logo_url: clinic.logo_url,
        logo: clinic.logo,
        clinic_logo_url: clinic.clinic_logo_url,
      };
    })
    .filter((clinic) => String(clinic.id).trim());
};

interface UseDashboardClinicStateParams {
  user: DashboardUser | null;
  role?: string | null;
  activeClinicId: string | number | null;
  assignedClinics: DashboardClinicOption[];
  refreshClinics: () => Promise<void>;
  switchClinic: (clinicId: number) => Promise<void>;
}

export const useDashboardClinicState = ({
  user,
  role,
  activeClinicId,
  assignedClinics,
  refreshClinics,
  switchClinic,
}: UseDashboardClinicStateParams) => {
  const [clinicName, setClinicName] = useState("");
  const [clinicLogoUrl, setClinicLogoUrl] = useState("");
  const [isSwitchingClinic, setIsSwitchingClinic] = useState(false);
  const [dashboardClinicOptions, setDashboardClinicOptions] = useState<DashboardClinicOption[]>([]);
  const normalizedRole = normalizeAppRole(
    role || user?.roleName || user?.role || "",
  );
  const clinicId = String(
    activeClinicId ??
      user?.activeClinicId ??
      user?.clinicId ??
      user?.clinic_id ??
      sessionStorage.getItem("activeClinicId") ??
      sessionStorage.getItem("clinic_id") ??
      "",
  ).trim();
  const userClinics = Array.isArray(user?.clinics) ? user.clinics : [];
  const fallbackClinic = clinicId
    ? [{ id: clinicId, name: user?.clinicName || user?.clinic_name || `Clinic ${clinicId}`, is_primary: 1 }]
    : [];
  const dashboardClinics = assignedClinics.length
    ? assignedClinics
    : userClinics.length
      ? userClinics
      : fallbackClinic;
  const clinicSelectorOptions = dashboardClinicOptions.length
    ? dashboardClinicOptions
    : dashboardClinics;
  const shouldShowClinicSelector = normalizedRole === "clinic_admin";
  const selectedClinic = clinicSelectorOptions.find(
    (clinic) => String(clinic.id) === clinicId,
  );
  const clinicNameFromSession = String(
    selectedClinic?.name ?? user?.clinicName ?? user?.clinic_name ?? "",
  ).trim();
  const clinicLogoFromSession = String(
    selectedClinic?.logo_url ??
      selectedClinic?.logo ??
      selectedClinic?.clinic_logo_url ??
      user?.clinicLogo ??
      user?.clinic_logo_url ??
      "",
  ).trim();

  useEffect(() => {
    let mounted = true;
    if (
      normalizedRole === "super_admin" ||
      normalizedRole === "patient" ||
      !clinicId
    ) {
      setClinicName("");
      setClinicLogoUrl("");
      return;
    }
    if (clinicNameFromSession) {
      setClinicName(clinicNameFromSession);
      setClinicLogoUrl(clinicLogoFromSession);
      return;
    }
    const loadClinic = async () => {
      try {
        const result = await apiRequest<{ clinic?: DashboardClinicOption }>(
          `/clinics/${encodeURIComponent(clinicId)}`,
        );
        const clinic = result.clinic;
        if (!mounted || !clinic) return;
        setClinicName(String(clinic.name ?? ""));
        setClinicLogoUrl(String(clinic.logo_url ?? clinic.logo ?? clinic.clinic_logo_url ?? "").trim());
      } catch {
        if (!mounted) return;
        setClinicName("");
        setClinicLogoUrl("");
      }
    };
    void loadClinic();
    return () => {
      mounted = false;
    };
  }, [clinicId, normalizedRole, clinicLogoFromSession, clinicNameFromSession]);

  useEffect(() => {
    if (normalizedRole !== "clinic_admin") {
      setDashboardClinicOptions([]);
      return;
    }
    let mounted = true;
    const loadMyClinics = async () => {
      try {
        const clinics = normalizeClinicOptions(await fetchMyClinics());
        if (!mounted) return;
        setDashboardClinicOptions(clinics);
        if (!clinics.length && !assignedClinics.length) void refreshClinics().catch(() => undefined);
      } catch {
        if (!mounted) return;
        setDashboardClinicOptions([]);
        if (!assignedClinics.length) void refreshClinics().catch(() => undefined);
      }
    };
    void loadMyClinics();
    return () => {
      mounted = false;
    };
  }, [assignedClinics.length, normalizedRole, refreshClinics]);

  const handleClinicChange = async (nextClinicId: string) => {
    const parsedClinicId = Number(nextClinicId);
    if (!Number.isFinite(parsedClinicId) || parsedClinicId <= 0) return;
    if (String(parsedClinicId) === String(clinicId)) return;
    setIsSwitchingClinic(true);
    try {
      await switchClinic(parsedClinicId);
    } finally {
      setIsSwitchingClinic(false);
    }
  };

  return {
    clinicId,
    clinicName,
    clinicLogoUrl,
    clinicSelectorOptions,
    handleClinicChange,
    isSwitchingClinic,
    normalizedRole,
    setClinicLogoUrl,
    shouldShowClinicSelector,
  };
};
