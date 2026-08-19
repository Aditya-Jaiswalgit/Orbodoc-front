import { API_ROOT } from "@/config/api";

export const PATIENT_WALLET_BALANCE_EVENT = "orbodoc:patient-wallet-balance";

let cachedBalance: { token: string; value: number; expiresAt: number } | null = null;
let pendingRequest: { token: string; promise: Promise<number> } | null = null;

export const fetchPatientWalletBalance = (
  token: string,
  { force = false }: { force?: boolean } = {},
) => {
  if (!force && cachedBalance?.token === token && cachedBalance.expiresAt > Date.now()) {
    return Promise.resolve(cachedBalance.value);
  }
  if (!force && pendingRequest?.token === token) return pendingRequest.promise;

  const promise = fetch(`${API_ROOT}/wallet/balance`, {
    headers: { Authorization: `Bearer ${token}` },
  })
    .then(async (response) => {
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result?.success) {
        throw new Error(result?.message || "Unable to load wallet balance");
      }
      const value = Number(result?.data?.balance || 0);
      cachedBalance = { token, value, expiresAt: Date.now() + 30_000 };
      return value;
    })
    .finally(() => {
      if (pendingRequest?.promise === promise) pendingRequest = null;
    });

  pendingRequest = { token, promise };
  return promise;
};

export const updatePatientWalletBalance = (value: number, token?: string) => {
  const normalizedValue = Number(value || 0);
  const cacheToken = token || cachedBalance?.token;
  if (cacheToken) {
    cachedBalance = {
      token: cacheToken,
      value: normalizedValue,
      expiresAt: Date.now() + 30_000,
    };
  }
  window.dispatchEvent(
    new CustomEvent(PATIENT_WALLET_BALANCE_EVENT, { detail: normalizedValue }),
  );
};
