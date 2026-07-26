import { API_ROOT } from "@/config/api";
import type { SignInApiResponse, SignInPayload } from "@/types/auth/signIn";

const API_BASE_URL = `${API_ROOT}/auth`;

export async function submitSignIn(
  data: SignInPayload,
): Promise<SignInApiResponse> {
  try {
    const response = await fetch(`${API_BASE_URL}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        errors: result.errors || [
          { field: "general", message: result.message || "Sign in failed" },
        ],
      };
    }

    if (result.token) {
      sessionStorage.setItem("token", result.token);
    }

    return { success: true, message: result.message, token: result.token };
  } catch {
    return {
      success: false,
      errors: [
        { field: "general", message: "Network error. Please try again." },
      ],
    };
  }
}
