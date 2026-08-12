import { useEffect, useMemo, useState } from "react";

import { API_ROOT } from "@/config/api";
import { apiRequest } from "@/services/api/client";

type BrandingArgs = {
  activeClinic?: {
    id?: string | number | null;
    name?: string | null;
    logo_url?: string | null;
    logo?: string | null;
    clinic_logo_url?: string | null;
  } | null;
  activeClinicId?: string | number | null;
  normalizedRole: string;
  user: Record<string, unknown> | null;
};

type ClinicBrandingRecord = NonNullable<BrandingArgs["activeClinic"]>;
type ClinicListResponse = {
  clinics?: ClinicBrandingRecord[];
  data?: ClinicBrandingRecord[] | { clinics?: ClinicBrandingRecord[] };
};
type ClinicDetailResponse = ClinicBrandingRecord & {
  clinic?: ClinicBrandingRecord;
  data?: ClinicBrandingRecord | { clinic?: ClinicBrandingRecord };
};

export function useClinicBranding({
  activeClinic,
  activeClinicId,
  normalizedRole,
  user,
}: BrandingArgs) {
  const [clinicName, setClinicName] = useState("Clinic Management");
  const [clinicLogoUrl, setClinicLogoUrl] = useState("");
  const [clinicLogoPreviewUrl, setClinicLogoPreviewUrl] = useState("");

  const userFromSession = useMemo(() => {
    const raw = sessionStorage.getItem("user");
    if (!raw) return null;
    try {
      return JSON.parse(raw) as Record<string, unknown>;
    } catch {
      return null;
    }
  }, []);

  const clinicId = String(
    activeClinicId ??
      activeClinic?.id ??
      user?.clinicId ??
      user?.clinic_id ??
      userFromSession?.clinicId ??
      userFromSession?.clinic_id ??
      sessionStorage.getItem("clinic_id") ??
      "",
  ).trim();

  const clinicNameFromSession = String(
    activeClinic?.name ??
      user?.clinicName ??
      user?.clinic_name ??
      userFromSession?.clinicName ??
      userFromSession?.clinic_name ??
      sessionStorage.getItem("clinic_name") ??
      "",
  ).trim();

  const clinicLogoFromSession = String(
    activeClinic?.logo_url ??
      activeClinic?.logo ??
      activeClinic?.clinic_logo_url ??
      user?.clinicLogo ??
      user?.clinic_logo_url ??
      userFromSession?.clinicLogo ??
      userFromSession?.clinic_logo_url ??
      userFromSession?.logo_url ??
      sessionStorage.getItem("clinic_logo_url") ??
      sessionStorage.getItem("clinicLogo") ??
      "",
  ).trim();

  useEffect(() => {
    let mounted = true;
    if (normalizedRole === "super_admin" || !clinicId) {
      setClinicName("Clinic Management");
      setClinicLogoUrl("");
      return;
    }

    setClinicName(clinicNameFromSession || "Clinic Management");
    setClinicLogoUrl(clinicLogoFromSession);

    const loadClinic = async () => {
      try {
        const listResult = await apiRequest<ClinicListResponse>("/clinics/my-clinics");
        const nestedClinicList =
          listResult.data && !Array.isArray(listResult.data)
            ? listResult.data.clinics
            : undefined;
        const clinicList = Array.isArray(listResult?.clinics)
          ? listResult.clinics
          : Array.isArray(nestedClinicList)
            ? nestedClinicList
            : Array.isArray(listResult?.data)
              ? listResult.data
              : [];
        let clinic = clinicList.find(
          (item) => String(item?.id ?? "") === String(clinicId),
        );

        if (!clinic) {
          const result = await apiRequest<ClinicDetailResponse>(
            `/clinics/${encodeURIComponent(clinicId)}`,
          );
          const nestedDetail = result.data;
          clinic =
            result?.clinic ??
            (nestedDetail && "clinic" in nestedDetail
              ? nestedDetail.clinic
              : nestedDetail) ??
            result;
        }

        if (!mounted || !clinic) return;
        const resolvedName = String(clinic.name ?? clinicNameFromSession ?? "Clinic Management");
        const resolvedLogo = String(
          Object.prototype.hasOwnProperty.call(clinic, "logo_url")
            ? clinic.logo_url ?? ""
            : clinic.logo ?? clinic.clinic_logo_url ?? clinicLogoFromSession ?? "",
        ).trim();
        setClinicName(resolvedName);
        setClinicLogoUrl(resolvedLogo);
        sessionStorage.setItem("clinic_name", resolvedName);
        if (resolvedLogo) {
          sessionStorage.setItem("clinic_logo_url", resolvedLogo);
        } else {
          sessionStorage.removeItem("clinic_logo_url");
        }
      } catch {
        // Keep the login/session branding when the refresh request is unavailable.
      }
    };

    void loadClinic();
    const refreshBranding = () => void loadClinic();
    const refreshVisibleBranding = () => {
      if (document.visibilityState === "visible") refreshBranding();
    };
    const refreshInterval = window.setInterval(refreshBranding, 60_000);
    window.addEventListener("focus", refreshBranding);
    window.addEventListener("orbodoc:clinic-branding-updated", refreshBranding);
    document.addEventListener("visibilitychange", refreshVisibleBranding);

    return () => {
      mounted = false;
      window.clearInterval(refreshInterval);
      window.removeEventListener("focus", refreshBranding);
      window.removeEventListener("orbodoc:clinic-branding-updated", refreshBranding);
      document.removeEventListener("visibilitychange", refreshVisibleBranding);
    };
  }, [clinicId, clinicLogoFromSession, clinicNameFromSession, normalizedRole]);

  useEffect(() => {
    const raw = String(clinicLogoUrl || "").trim();
    if (!raw) {
      setClinicLogoPreviewUrl("");
      return;
    }

    if (/^https?:\/\//i.test(raw) || /^(data:image\/|blob:)/i.test(raw)) {
      setClinicLogoPreviewUrl(raw);
      return;
    }

    const token = sessionStorage.getItem("token");
    if (!token) {
      setClinicLogoPreviewUrl("");
      return;
    }

    let cancelled = false;
    let objectUrl = "";

    const loadPreview = async () => {
      try {
        const response = await fetch(`${API_ROOT}/clinics/view-logo`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ logo_url: raw }),
        });
        if (!response.ok) {
          throw new Error("Failed to load clinic logo");
        }
        const blob = await response.blob();
        objectUrl = URL.createObjectURL(blob);
        if (!cancelled) setClinicLogoPreviewUrl(objectUrl);
      } catch {
        if (!cancelled) setClinicLogoPreviewUrl("");
      }
    };

    void loadPreview();
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [clinicLogoUrl]);

  return {
    clinicName,
    clinicLogoPreviewUrl,
    setClinicLogoPreviewUrl,
  };
}
