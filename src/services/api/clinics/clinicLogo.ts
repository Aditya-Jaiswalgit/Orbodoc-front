import { API_ROOT } from "@/config/api";

const LOGO_CACHE_TTL_MS = 5 * 60_000;

const blobCache = new Map<string, { blob: Blob; cachedAt: number }>();
const inFlightRequests = new Map<string, Promise<Blob>>();

const getToken = () =>
  sessionStorage.getItem("token") ||
  sessionStorage.getItem("accessToken") ||
  "";

export async function fetchClinicLogoBlob(logoUrl: string): Promise<Blob> {
  const normalizedUrl = String(logoUrl || "").trim();
  if (!normalizedUrl) throw new Error("Clinic logo URL is required");

  const token = getToken();
  if (!token) throw new Error("No authentication token found");

  const cacheKey = `${token}:${normalizedUrl}`;
  const cached = blobCache.get(cacheKey);
  if (cached && Date.now() - cached.cachedAt < LOGO_CACHE_TTL_MS) {
    return cached.blob;
  }

  const inFlight = inFlightRequests.get(cacheKey);
  if (inFlight) return inFlight;

  const request = fetch(`${API_ROOT}/clinics/view-logo`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ logo_url: normalizedUrl }),
  })
    .then(async (response) => {
      if (!response.ok) throw new Error("Failed to load clinic logo");
      const blob = await response.blob();
      blobCache.set(cacheKey, { blob, cachedAt: Date.now() });
      return blob;
    })
    .finally(() => {
      inFlightRequests.delete(cacheKey);
    });

  inFlightRequests.set(cacheKey, request);
  return request;
}
