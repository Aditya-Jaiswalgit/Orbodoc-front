import { API_ROOT } from "@/config/api";
const API_BASE = API_ROOT.replace(/\/$/, "");
const MAX_RETRIES_ON_429 = 0;
const MIN_RETRY_DELAY_MS = 800;
const GET_DEDUPE_WINDOW_MS = 2_000;

const inFlightGetRequests = new Map<string, Promise<unknown>>();
const recentGetResponses = new Map<string, { expiresAt: number; value: unknown }>();
let rateLimitedUntil = 0;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function getMethod(init: RequestInit): string {
  return (init.method || "GET").toUpperCase();
}

function getRetryDelayMs(response: Response, attempt: number): number {
  const retryAfterHeader = response.headers.get("retry-after");
  if (retryAfterHeader) {
    const seconds = Number(retryAfterHeader);
    if (!Number.isNaN(seconds) && seconds > 0) {
      return Math.max(seconds * 1000, MIN_RETRY_DELAY_MS);
    }
  }
  return MIN_RETRY_DELAY_MS * (attempt + 1);
}

async function waitForRateLimitCooldown() {
  const waitMs = rateLimitedUntil - Date.now();
  if (waitMs > 0) {
    throw new Error(
      `Rate limited. Please wait ${Math.ceil(waitMs / 1000)}s and try again.`,
    );
  }
}

const getAuthToken = () =>
    sessionStorage.getItem("token") ||
    sessionStorage.getItem("accessToken") ||
    "";

export function getAuthHeaders(headers?: HeadersInit): HeadersInit {
  const token = getAuthToken();
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...headers,
  };
}

export async function apiRequest<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const method = getMethod(init);
  const dedupeKey = method === "GET" ? `${method}:${getAuthToken()}:${path}` : null;

  if (dedupeKey) {
    const cached = recentGetResponses.get(dedupeKey);
    if (cached && cached.expiresAt > Date.now()) return cached.value as T;
    if (cached) recentGetResponses.delete(dedupeKey);
  }

  if (dedupeKey && inFlightGetRequests.has(dedupeKey)) {
    return inFlightGetRequests.get(dedupeKey) as Promise<T>;
  }

  const run = async (): Promise<T> => {
    let attempt = 0;

    while (true) {
      await waitForRateLimitCooldown();

      const response = await fetch(`${API_BASE}${path}`, {
        ...init,
        headers: getAuthHeaders(init.headers),
        credentials: "include",
      });

      const raw = await response.text();
      const payload = (
        raw
          ? (() => {
              try {
                return JSON.parse(raw);
              } catch {
                return null;
              }
            })()
          : null
      ) as {
        success?: boolean;
        message?: string;
        error?: string;
        data?: unknown;
      } | null;

      if (response.status === 429 && attempt < MAX_RETRIES_ON_429) {
        const retryDelayMs = getRetryDelayMs(response, attempt);
        rateLimitedUntil = Math.max(
          rateLimitedUntil,
          Date.now() + retryDelayMs,
        );
        attempt += 1;
        await sleep(retryDelayMs);
        continue;
      }

      if (response.status === 429) {
        const retryDelayMs = Math.max(
          getRetryDelayMs(response, attempt),
          30000,
        );
        rateLimitedUntil = Math.max(
          rateLimitedUntil,
          Date.now() + retryDelayMs,
        );
        throw new Error(
          `Too many requests. Please wait ${Math.ceil(retryDelayMs / 1000)}s and retry.`,
        );
      }

      if (!response.ok) {
        if (response.status === 401) {
          const message = String(
            payload?.message || payload?.error || raw || "",
          ).toLowerCase();
          if (
            message.includes("token expired") ||
            message.includes("invalid token") ||
            message.includes("login again")
          ) {
            sessionStorage.removeItem("token");
            sessionStorage.removeItem("accessToken");
            sessionStorage.removeItem("user");
            sessionStorage.removeItem("role");
            sessionStorage.removeItem("token");
            sessionStorage.removeItem("user");
            sessionStorage.removeItem("activeClinicId");
            sessionStorage.removeItem("clinics");
            sessionStorage.removeItem("permissions");
            sessionStorage.removeItem("plan");
            if (
              typeof window !== "undefined" &&
              window.location.pathname !== "/login"
            ) {
              window.location.href = "/login";
            }
          }
        }
        const cleanRaw =
          raw && /<!doctype\s+html|<html[\s>]/i.test(raw)
            ? ""
            : raw;
        throw new Error(
          payload?.message ||
            payload?.error ||
            cleanRaw ||
            `Request failed (${response.status}${response.statusText ? ` ${response.statusText}` : ""})`,
        );
      }

      if (method !== "GET") recentGetResponses.clear();

      if (payload && typeof payload === "object" && "data" in payload) {
        return payload.data as T;
      }

      return (payload ?? (raw as unknown)) as T;
    }
  };

  const requestPromise = run();

  if (dedupeKey) {
    inFlightGetRequests.set(dedupeKey, requestPromise as Promise<unknown>);
  }

  try {
    const result = await requestPromise;
    if (dedupeKey) {
      recentGetResponses.set(dedupeKey, {
        expiresAt: Date.now() + GET_DEDUPE_WINDOW_MS,
        value: result,
      });
    }
    return result;
  } finally {
    if (dedupeKey) {
      inFlightGetRequests.delete(dedupeKey);
    }
  }
}
