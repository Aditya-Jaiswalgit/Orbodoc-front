import { apiRequest } from "@/services/api/client";

export type MyClinic = {
  id: string | number;
  name?: string;
  [key: string]: unknown;
};

type MyClinicsPayload =
  | MyClinic[]
  | {
      clinics?: MyClinic[];
      data?: MyClinic[] | { clinics?: MyClinic[] };
    };

const CACHE_TTL_MS = 30_000;

let cachedClinics: MyClinic[] | null = null;
let cachedAt = 0;
let cachedToken = "";
let inFlightRequest: Promise<MyClinic[]> | null = null;

const getToken = () =>
  sessionStorage.getItem("token") ||
  sessionStorage.getItem("accessToken") ||
  "";

const normalizeClinics = (payload: MyClinicsPayload): MyClinic[] => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.clinics)) return payload.clinics;
  if (Array.isArray(payload?.data)) return payload.data;
  if (payload?.data && Array.isArray(payload.data.clinics)) {
    return payload.data.clinics;
  }
  return [];
};

export async function fetchMyClinics(options: { force?: boolean } = {}) {
  const token = getToken();
  const cacheIsFresh =
    cachedClinics !== null &&
    cachedToken === token &&
    Date.now() - cachedAt < CACHE_TTL_MS;

  if (!options.force && cacheIsFresh) return cachedClinics;
  if (inFlightRequest && cachedToken === token) {
    return inFlightRequest;
  }

  cachedToken = token;
  inFlightRequest = apiRequest<MyClinicsPayload>("/clinics/my-clinics")
    .then((payload) => {
      const clinics = normalizeClinics(payload);
      cachedClinics = clinics;
      cachedAt = Date.now();
      return clinics;
    })
    .finally(() => {
      inFlightRequest = null;
    });

  return inFlightRequest;
}

export function invalidateMyClinicsCache() {
  cachedClinics = null;
  cachedAt = 0;
  inFlightRequest = null;
}
