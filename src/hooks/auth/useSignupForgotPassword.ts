import { useState } from "react";
import {
  resetAuthPassword,
  sendStaffOtp,
  verifyStaffOtp,
} from "@/services/api/auth/signupService";
import type { ForgotPasswordState } from "@/types/auth/signup";

const defaultForgotState: ForgotPasswordState = {
  open: false,
  loading: false,
  message: "",
  error: "",
  email: "",
  otp: "",
  token: "",
  newPassword: "",
  confirmPassword: "",
  step: 1,
  showNewPassword: false,
  showConfirmPassword: false,
};

export function useSignupForgotPassword(staffEmail: string) {
  const [forgotState, setForgotState] = useState(defaultForgotState);

  const updateForgotState = (updates: Partial<ForgotPasswordState>) =>
    setForgotState((previous) => ({ ...previous, ...updates }));

  return {
    forgotState,
    setForgotState: updateForgotState,
    forgotActions: {
      open: () =>
        updateForgotState({ ...defaultForgotState, open: true, email: staffEmail || "" }),
      close: () => updateForgotState(defaultForgotState),
      sendOtp: async () => {
        if (!forgotState.email.trim()) {
          return updateForgotState({ error: "Email is required", message: "" });
        }
        updateForgotState({ loading: true, error: "", message: "" });
        try {
          const result = await sendStaffOtp(forgotState.email.trim());
          updateForgotState({
            loading: false,
            message: result?.message || "OTP sent successfully",
            step: 2,
          });
        } catch (forgotError) {
          updateForgotState({
            loading: false,
            error:
              forgotError instanceof Error
                ? forgotError.message
                : "Failed to send OTP",
          });
        }
      },
      verifyOtp: async () => {
        if (!forgotState.email.trim() || !forgotState.otp.trim()) {
          return updateForgotState({
            error: "Email and OTP are required",
            message: "",
          });
        }
        updateForgotState({ loading: true, error: "", message: "" });
        try {
          const result = await verifyStaffOtp(
            forgotState.email.trim(),
            forgotState.otp.trim(),
          );
          const token = String(
            result?.data?.token ||
              result?.data?.resetToken ||
              result?.token ||
              result?.resetToken ||
              "",
          );
          if (!token) throw new Error("OTP verified, but reset token was not returned");
          updateForgotState({
            loading: false,
            token,
            message: "OTP verified. Set new password now.",
            step: 3,
          });
        } catch (forgotError) {
          updateForgotState({
            loading: false,
            error:
              forgotError instanceof Error
                ? forgotError.message
                : "OTP verification failed",
          });
        }
      },
      resetPassword: async () => {
        if (!forgotState.token.trim()) {
          return updateForgotState({ error: "Reset token is required", message: "" });
        }
        if (!forgotState.newPassword.trim() || !forgotState.confirmPassword.trim()) {
          return updateForgotState({
            error: "New password and confirm password are required",
            message: "",
          });
        }
        if (forgotState.newPassword !== forgotState.confirmPassword) {
          return updateForgotState({ error: "Passwords do not match", message: "" });
        }
        updateForgotState({ loading: true, error: "", message: "" });
        try {
          await resetAuthPassword(
            forgotState.token.trim(),
            forgotState.newPassword.trim(),
          );
          updateForgotState({
            ...defaultForgotState,
            message: "Password reset successful. Please sign in.",
          });
        } catch (forgotError) {
          updateForgotState({
            loading: false,
            error:
              forgotError instanceof Error
                ? forgotError.message
                : "Failed to reset password",
          });
        }
      },
    },
  };
}
