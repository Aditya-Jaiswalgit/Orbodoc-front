import { useEffect, useState } from "react";
import { toast } from "sonner";
import { fetchClinicOptions } from "@/features/medicines/services/medicinesApi";
import type { ClinicOption } from "@/features/medicines/types";

type StoredUser = {
  activeClinicId?: number | string;
  clinic_id?: number | string;
  clinicId?: number | string;
  role_name?: string;
  roleName?: string;
};

const parseJson = <T,>(value: string | null, fallback: T): T => {
  if (!value) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
};

const getStoredClinicOptions = () =>
  parseJson<unknown[]>(sessionStorage.getItem("clinics"), [])
    .map((clinic) => ({
      id: String((clinic as { id?: string | number })?.id ?? "").trim(),
      name: String((clinic as { name?: string })?.name ?? "Clinic"),
    }))
    .filter((clinic): clinic is ClinicOption => Boolean(clinic.id));

export function useMedicineSession() {
  const [token, setToken] = useState("");
  const [clinicId, setClinicId] = useState(1);
  const [clinicOptions, setClinicOptions] = useState<ClinicOption[]>([]);
  const [roleName, setRoleName] = useState("");
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    const storedToken =
      sessionStorage.getItem("token") || sessionStorage.getItem("authToken") || "";

    if (!storedToken) {
      toast.error("Please login to view medicines");
      setAuthLoading(false);
      return;
    }

    const user = parseJson<StoredUser | null>(sessionStorage.getItem("user"), null);
    const nextClinicId =
      Number(sessionStorage.getItem("activeClinicId")) ||
      Number(user?.activeClinicId) ||
      Number(user?.clinic_id) ||
      Number(user?.clinicId) ||
      1;

    setToken(storedToken);
    setClinicId(nextClinicId);
    setRoleName(String(user?.roleName || user?.role_name || "").trim().toLowerCase());
    setClinicOptions(getStoredClinicOptions());
    setAuthLoading(false);
  }, []);

  useEffect(() => {
    if (!token || clinicOptions.length > 0) return;

    void fetchClinicOptions(token, roleName).then((options) => {
      if (!options.length) return;
      setClinicOptions(options);
      if (!options.some((clinic) => Number(clinic.id) === clinicId)) {
        setClinicId(Number(options[0].id) || 1);
      }
    });
  }, [clinicId, clinicOptions.length, roleName, token]);

  return {
    authLoading,
    clinicId,
    clinicOptions,
    roleName,
    setClinicId,
    token,
  };
}
