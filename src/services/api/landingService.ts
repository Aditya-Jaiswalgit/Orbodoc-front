import { API_ROOT } from "@/config/api";

export type LandingDiscoveryTest = {
  id: number;
  test_name: string;
  test_code: string | null;
  description: string | null;
  min_price: number;
  min_discount_price: number;
  home_collection_available: number;
  clinic_count: number;
};

export type LandingDiscoveryClinicTest = {
  lab_test_id: number;
  test_name: string;
  test_code: string | null;
  description: string | null;
  price: number;
  discount_price: number;
  home_collection_available: number;
  is_available: number;
};

export type LandingDiscoveryClinic = {
  clinic_id: number;
  clinic_name: string;
  address: string | null;
  city: string | null;
  state: string | null;
  phone: string | null;
  tests: LandingDiscoveryClinicTest[];
};

export type LandingDiscoveryResponse = {
  matchedMappings: Array<{
    id: number;
    disease_name: string;
    symptom_keywords: string | null;
    recommended_test_ids: string;
    icd10_code: string | null;
  }>;
  recommendedTests: LandingDiscoveryTest[];
  clinics: LandingDiscoveryClinic[];
};

const HIDDEN_LANDING_LAB_CLINIC_IDS = new Set([2, 22]);

export async function fetchDiseaseLabDiscovery(params: {
  query: string;
  state?: string;
  city?: string;
}) {
  const searchParams = new URLSearchParams();
  searchParams.set("query", params.query);
  if (params.state) searchParams.set("state", params.state);
  if (params.city) searchParams.set("city", params.city);

  const response = await fetch(`${API_ROOT}/public/labs/disease-lab-discovery?${searchParams.toString()}`);
  const result = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(result?.message || "Failed to fetch disease lab discovery");
  }

  const data = (result?.data || {
    matchedMappings: [],
    recommendedTests: [],
    clinics: [],
  }) as LandingDiscoveryResponse;

  return {
    ...data,
    clinics: (Array.isArray(data.clinics) ? data.clinics : []).filter(
      (clinic) =>
        !HIDDEN_LANDING_LAB_CLINIC_IDS.has(Number(clinic.clinic_id)),
    ),
  };
}
