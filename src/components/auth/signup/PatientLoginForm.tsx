import { PasswordInput } from "@/components/auth/PasswordInput";
import type { PatientLoginForm as PatientValues } from "@/types/auth/signup";
import { useState } from "react";
import {
  isTenDigitPhone,
  normalizePhoneInput,
  TEN_DIGIT_PHONE_MESSAGE,
} from "@/utils/phoneValidation";

const inputClassName =
  "w-full rounded-xl border-[1.5px] border-[#e4eaf0] bg-white px-4 py-3 text-[15px] text-[#0f1923] outline-none transition-all placeholder:text-[#b0bcc9] focus:border-[#059669] focus:shadow-[0_0_0_3px_rgba(5,150,105,0.1)]";

export function PatientLoginForm({
  error,
  isLoading,
  values,
  showPassword,
  onTogglePassword,
  onChange,
  onSubmit,
}: {
  error: string;
  isLoading: boolean;
  values: PatientValues;
  showPassword: boolean;
  onTogglePassword: () => void;
  onChange: (values: PatientValues) => void;
  onSubmit: (event: React.FormEvent) => void;
}) {
  const [fieldErrors, setFieldErrors] = useState<{ phone?: string; password?: string }>({});
  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const phone = values.phone.replace(/\D/g, "");
    const nextErrors = {
      phone: !phone
        ? "Phone number is required."
        : !isTenDigitPhone(phone)
          ? TEN_DIGIT_PHONE_MESSAGE
          : undefined,
      password: !values.password ? "Password is required." : undefined,
    };
    setFieldErrors(nextErrors);
    if (nextErrors.phone || nextErrors.password) return;
    onSubmit(event);
  };

  return (
    <>
      <div className="mb-9">
        <h1 style={{ fontFamily: "'Fraunces', serif" }} className="mb-2 text-2xl font-bold leading-tight text-[#0f1923] sm:text-[32px]">
          Patient Login
        </h1>
        <p className="text-[15px] text-[#6b7a8d]">Access your consultations, lab reports and treatment records.</p>
      </div>
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        {error && <p className="text-[12px] text-red-500">{error}</p>}
        <div>
          <label className="mb-1.5 block text-[13px] font-medium text-[#3a4a5c]">Phone Number <span className="text-red-500">*</span></label>
          <input type="tel" value={values.phone} maxLength={10} onChange={(event) => { const phone = normalizePhoneInput(event.target.value); setFieldErrors((current) => ({ ...current, phone: phone && !isTenDigitPhone(phone) ? TEN_DIGIT_PHONE_MESSAGE : undefined })); onChange({ ...values, phone }); }} placeholder="9876543210" aria-invalid={Boolean(fieldErrors.phone)} className={`${inputClassName} ${fieldErrors.phone ? "border-red-500 focus:border-red-500 focus:shadow-[0_0_0_3px_rgba(239,68,68,0.12)]" : ""}`} />
          {fieldErrors.phone ? <p className="mt-1 text-[12px] text-red-500">{fieldErrors.phone}</p> : null}
        </div>
        <div>
          <label className="mb-1.5 block text-[13px] font-medium text-[#3a4a5c]">Password <span className="text-red-500">*</span></label>
          <PasswordInput isVisible={showPassword} onToggle={onTogglePassword} value={values.password} onChange={(event) => { setFieldErrors((current) => ({ ...current, password: undefined })); onChange({ ...values, password: event.target.value }); }} placeholder="Password@123" className={`${inputClassName} ${fieldErrors.password ? "border-red-500 focus:border-red-500 focus:shadow-[0_0_0_3px_rgba(239,68,68,0.12)]" : ""}`} />
          {fieldErrors.password ? <p className="mt-1 text-[12px] text-red-500">{fieldErrors.password}</p> : null}
        </div>
        <button type="submit" disabled={isLoading} className="mt-1 w-full rounded-xl bg-gradient-to-r from-[#059669] to-[#0d9488] py-3.5 text-[15px] font-semibold text-white shadow-[0_4px_20px_rgba(5,150,105,0.3)] disabled:opacity-70">
          {isLoading ? "Signing in..." : "Open Patient Portal"}
        </button>
      </form>
    </>
  );
}
