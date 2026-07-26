import { PasswordInput } from "@/components/auth/PasswordInput";
import type { ForgotPasswordState, StaffLoginForm as StaffValues } from "@/types/auth/signup";
import { useState } from "react";

const inputClassName =
  "w-full rounded-xl border-[1.5px] border-[#e4eaf0] bg-white px-4 py-3 text-[15px] text-[#0f1923] outline-none transition-all placeholder:text-[#b0bcc9] focus:border-[#059669] focus:shadow-[0_0_0_3px_rgba(5,150,105,0.1)]";

export function StaffLoginForm({
  error,
  isLoading,
  values,
  forgotState,
  showPassword,
  onTogglePassword,
  onChange,
  onSubmit,
  onOpenForgot,
  onForgotChange,
  onForgotClose,
  onSendOtp,
  onVerifyOtp,
  onResetPassword,
}: {
  error: string;
  isLoading: boolean;
  values: StaffValues;
  forgotState: ForgotPasswordState;
  showPassword: boolean;
  onTogglePassword: () => void;
  onChange: (values: StaffValues) => void;
  onSubmit: (event: React.FormEvent) => void;
  onOpenForgot: () => void;
  onForgotChange: (updates: Partial<ForgotPasswordState>) => void;
  onForgotClose: () => void;
  onSendOtp: () => void;
  onVerifyOtp: () => void;
  onResetPassword: () => void;
}) {
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const email = values.email.trim();
    const nextErrors = {
      email: !email ? "Email is required." : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? "Please enter a valid email address." : undefined,
      password: !values.password ? "Password is required." : undefined,
    };
    setFieldErrors(nextErrors);
    if (nextErrors.email || nextErrors.password) return;
    onSubmit(event);
  };

  return (
    <>
      <div className="mb-9">
        <h1 style={{ fontFamily: "'Fraunces', serif" }} className="mb-2 text-2xl font-bold leading-tight text-[#0f1923] sm:text-[32px]">
          Staff Login
        </h1>
        <p className="text-[15px] text-[#6b7a8d]">Admin, doctor, reception, lab and accounts users.</p>
      </div>
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        {error && <p className="text-[12px] text-red-500">{error}</p>}
        <div>
          <label className="mb-1.5 block text-[13px] font-medium text-[#3a4a5c]">Email <span className="text-red-500">*</span></label>
          <input type="email" value={values.email} onChange={(event) => { setFieldErrors((current) => ({ ...current, email: undefined })); onChange({ ...values, email: event.target.value }); }} placeholder="superadmin@arogya.clinic" aria-invalid={Boolean(fieldErrors.email)} className={`${inputClassName} ${fieldErrors.email ? "border-red-500 focus:border-red-500 focus:shadow-[0_0_0_3px_rgba(239,68,68,0.12)]" : ""}`} />
          {fieldErrors.email ? <p className="mt-1 text-[12px] text-red-500">{fieldErrors.email}</p> : null}
        </div>
        <div>
          <label className="mb-1.5 block text-[13px] font-medium text-[#3a4a5c]">Password <span className="text-red-500">*</span></label>
          <PasswordInput isVisible={showPassword} onToggle={onTogglePassword} value={values.password} onChange={(event) => { setFieldErrors((current) => ({ ...current, password: undefined })); onChange({ ...values, password: event.target.value }); }} placeholder="Password@123" className={`${inputClassName} ${fieldErrors.password ? "border-red-500 focus:border-red-500 focus:shadow-[0_0_0_3px_rgba(239,68,68,0.12)]" : ""}`} />
          {fieldErrors.password ? <p className="mt-1 text-[12px] text-red-500">{fieldErrors.password}</p> : null}
          <div className="mt-1.5 text-right">
            <button type="button" className="text-[12px] text-[#059669] hover:underline" onClick={onOpenForgot}>
              Forgot password?
            </button>
          </div>
        </div>
        <button type="submit" disabled={isLoading} className="mt-1 w-full rounded-xl bg-gradient-to-r from-[#059669] to-[#0d9488] py-3.5 text-[15px] font-semibold text-white shadow-[0_4px_20px_rgba(5,150,105,0.3)] disabled:opacity-70">
          {isLoading ? "Signing in..." : "Sign In"}
        </button>
      </form>

      {forgotState.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="flex w-full max-w-md flex-col gap-3 rounded-2xl border border-[#d8e7df] bg-[#f8fcfa] p-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <p className="text-[14px] font-semibold text-[#0f1923]">Forgot Password</p>
              <button type="button" className="text-[12px] text-[#6b7a8d] hover:text-[#0f1923]" onClick={onForgotClose}>Close</button>
            </div>
            <p className="text-[12px] text-[#6b7a8d]">Step {forgotState.step} of 3</p>
            {forgotState.error && <p className="text-[12px] text-red-500">{forgotState.error}</p>}
            {forgotState.message && <p className="text-[12px] text-[#047857]">{forgotState.message}</p>}

            {forgotState.step === 1 && (
              <>
                <input type="email" value={forgotState.email} onChange={(event) => onForgotChange({ email: event.target.value })} className="rounded-lg border border-[#e4eaf0] bg-white px-3 py-2.5 text-[14px] outline-none focus:border-[#059669]" />
                <button type="button" onClick={onSendOtp} disabled={forgotState.loading} className="w-full rounded-lg border border-[#c9ddd2] py-2.5 text-[13px] font-medium text-[#0f1923] hover:bg-[#ecf7f1] disabled:opacity-70">
                  {forgotState.loading ? "Sending OTP..." : "Send OTP"}
                </button>
              </>
            )}

            {forgotState.step === 2 && (
              <>
                <input value={forgotState.otp} onChange={(event) => onForgotChange({ otp: event.target.value })} className="rounded-lg border border-[#e4eaf0] bg-white px-3 py-2.5 text-[14px] outline-none focus:border-[#059669]" />
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" onClick={() => onForgotChange({ step: 1 })} className="w-full rounded-lg border border-[#c9ddd2] py-2.5 text-[13px] font-medium text-[#0f1923] hover:bg-[#ecf7f1]">Back</button>
                  <button type="button" onClick={onVerifyOtp} disabled={forgotState.loading} className="w-full rounded-lg bg-gradient-to-r from-[#059669] to-[#0d9488] py-2.5 text-[13px] font-semibold text-white disabled:opacity-70">
                    {forgotState.loading ? "Verifying..." : "Verify OTP"}
                  </button>
                </div>
              </>
            )}

            {forgotState.step === 3 && (
              <>
                {!forgotState.token && <input value={forgotState.token} onChange={(event) => onForgotChange({ token: event.target.value })} className="rounded-lg border border-[#e4eaf0] bg-white px-3 py-2.5 text-[14px] outline-none focus:border-[#059669]" />}
                <PasswordInput isVisible={forgotState.showNewPassword} onToggle={() => onForgotChange({ showNewPassword: !forgotState.showNewPassword })} value={forgotState.newPassword} onChange={(event) => onForgotChange({ newPassword: event.target.value })} className="rounded-lg border border-[#e4eaf0] bg-white px-3 py-2.5 text-[14px] outline-none focus:border-[#059669]" />
                <PasswordInput isVisible={forgotState.showConfirmPassword} onToggle={() => onForgotChange({ showConfirmPassword: !forgotState.showConfirmPassword })} value={forgotState.confirmPassword} onChange={(event) => onForgotChange({ confirmPassword: event.target.value })} className="rounded-lg border border-[#e4eaf0] bg-white px-3 py-2.5 text-[14px] outline-none focus:border-[#059669]" />
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" onClick={() => onForgotChange({ step: 2 })} className="w-full rounded-lg border border-[#c9ddd2] py-2.5 text-[13px] font-medium text-[#0f1923] hover:bg-[#ecf7f1]">Back</button>
                  <button type="button" onClick={onResetPassword} disabled={forgotState.loading} className="w-full rounded-lg bg-gradient-to-r from-[#059669] to-[#0d9488] py-2.5 text-[13px] font-semibold text-white disabled:opacity-70">
                    {forgotState.loading ? "Resetting..." : "Reset Password"}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
