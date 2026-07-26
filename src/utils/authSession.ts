export function getRoleFromSession() {
  try {
    const rawUser = sessionStorage.getItem("user");
    if (!rawUser) return null;
    const parsed = JSON.parse(rawUser) as {
      role?: string;
      roleName?: string;
      role_name?: string;
    };
    return parsed.role || parsed.roleName || parsed.role_name || null;
  } catch {
    return null;
  }
}

export function getApiErrorMessage(error: unknown, fallback: string) {
  if (typeof error === "object" && error !== null && "response" in error) {
    const response = (error as {
      response?: { status?: number; data?: { message?: string } };
    }).response;
    if (response?.status === 401) {
      return response?.data?.message || "Request failed: 401 Unauthorized";
    }
    if (response?.data?.message) return response.data.message;
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}
