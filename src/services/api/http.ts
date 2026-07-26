import { API_ROOT } from "@/config/api";

export type RequestBody = BodyInit | Record<string, unknown> | unknown[];

const getAuthToken = () =>
  localStorage.getItem("token") ||
  sessionStorage.getItem("token") ||
  localStorage.getItem("auth_token") ||
  sessionStorage.getItem("auth_token");

export const getJsonHeaders = () => {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  const token = getAuthToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
};

export const buildApiUrl = (path: string) =>
  path.startsWith("http") ? path : `${API_ROOT}${path}`;

export const apiFetch = async <T>(
  path: string,
  options: RequestInit = {},
): Promise<T> => {
  const response = await fetch(buildApiUrl(path), {
    ...options,
    headers: {
      ...getJsonHeaders(),
      ...(options.headers || {}),
    },
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(errorText || `API Error: ${response.status}`);
  }

  return response.json();
};

export const apiFetchRaw = (path: string, options: RequestInit = {}) =>
  fetch(buildApiUrl(path), {
    ...options,
    headers: {
      ...getJsonHeaders(),
      ...(options.headers || {}),
    },
  });
