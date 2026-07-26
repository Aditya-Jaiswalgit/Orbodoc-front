import { useState } from "react";
import { submitSignIn } from "@/services/api/auth/signInService";
import type { SignInFieldErrors, SignInPayload } from "@/types/auth/signIn";
import {
  validatePasswordLength,
  validateRequiredEmail,
  REQUIRED_PASSWORD_MESSAGE,
} from "@/validation";

const defaultForm: SignInPayload = {
  email: "",
  password: "",
};

export function useSignInForm() {
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState(defaultForm);
  const [errors, setErrors] = useState<SignInFieldErrors>({});
  const [successMessage, setSuccessMessage] = useState("");
  const [generalError, setGeneralError] = useState("");

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = event.target;
    setFormData((previous) => ({ ...previous, [name]: value }));
    setErrors((previous) => ({ ...previous, [name]: "" }));
    if (generalError) setGeneralError("");
  };

  const validateForm = () => {
    const nextErrors: SignInFieldErrors = {};
    const emailError = validateRequiredEmail(formData.email);
    const passwordError = formData.password
      ? ""
      : validatePasswordLength("", 1) || REQUIRED_PASSWORD_MESSAGE;

    if (emailError) nextErrors.email = emailError;
    if (passwordError) nextErrors.password = passwordError;

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSuccessMessage("");
    setGeneralError("");

    if (!validateForm()) return;

    setLoading(true);
    const result = await submitSignIn(formData);
    setLoading(false);

    if (result.success) {
      setSuccessMessage(result.message || "Sign in successful!");
      window.setTimeout(() => {
        window.location.href = "/dashboard";
      }, 1500);
      return;
    }

    const errorMap: SignInFieldErrors = {};
    (result.errors || []).forEach((error) => {
      if (error.field === "general") {
        setGeneralError(error.message);
      } else {
        errorMap[error.field] = error.message;
      }
    });
    setErrors(errorMap);
  };

  return {
    showPass,
    setShowPass,
    loading,
    formData,
    errors,
    successMessage,
    generalError,
    handleChange,
    handleSubmit,
  };
}
