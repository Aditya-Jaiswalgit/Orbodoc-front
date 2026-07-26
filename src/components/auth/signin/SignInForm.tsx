import { useSignInForm } from "@/hooks/auth/useSignInForm";

const fieldClassName =
  "w-full rounded-xl border-[1.5px] bg-white py-2.5 text-sm text-[#0f1923] outline-none transition-all placeholder:text-[#b0bcc9] sm:py-3 sm:text-[15px]";

export function SignInForm() {
  const {
    showPass,
    setShowPass,
    loading,
    formData,
    errors,
    successMessage,
    generalError,
    handleChange,
    handleSubmit,
  } = useSignInForm();

  return (
    <div className="flex min-h-[100dvh] flex-col justify-start bg-[#f8fafb] px-4 py-4 sm:px-6 md:px-12 md:py-6 lg:min-h-screen lg:justify-center lg:py-10">
      <div className="mx-auto w-full max-w-[440px]">
        <div className="mb-8 sm:mb-9">
          <h1
            style={{ fontFamily: "'Fraunces', serif" }}
            className="mb-2 text-2xl font-bold leading-tight text-[#0f1923] sm:text-3xl md:text-[32px]"
          >
            Sign In
          </h1>
          <p className="text-sm text-[#6b7a8d] sm:text-[15px]">
            Don't have an account?{" "}
            <a href="/#pricing" className="font-medium text-[#059669] hover:underline">
              Choose a plan
            </a>
          </p>
        </div>

        {generalError && (
          <div className="mb-6 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600 sm:p-3.5 sm:text-[14px]">
            {generalError}
          </div>
        )}
        {successMessage && (
          <div className="mb-6 rounded-lg border border-[#059669] bg-[#d1fae5] p-3 text-sm text-[#065f46] sm:p-3.5 sm:text-[14px]">
            {successMessage}
          </div>
        )}

        <button
          type="button"
          className="mb-6 flex w-full items-center justify-center gap-2 rounded-xl border-[1.5px] border-[#e4eaf0] bg-white px-4 py-3 text-sm font-medium text-[#0f1923] transition-all hover:-translate-y-px hover:border-[#0f1923] hover:shadow-[0_4px_16px_rgba(0,0,0,0.06)] sm:gap-3 sm:px-5 sm:py-3.5 sm:text-[15px]"
        >
          <span className="hidden xs:inline">Continue with Google</span>
          <span className="text-xs xs:hidden">Google</span>
        </button>

        <div className="mb-6 flex items-center gap-3 sm:gap-4">
          <div className="h-px flex-1 bg-[#e4eaf0]" />
          <span className="px-2 text-xs font-medium text-[#6b7a8d] sm:text-[13px]">
            or sign in with email
          </span>
          <div className="h-px flex-1 bg-[#e4eaf0]" />
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#3a4a5c] sm:text-[13px]">
              Email Address
            </label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="Enter email"
              className={`${fieldClassName} px-4 ${errors.email ? "border-red-400" : "border-[#e4eaf0] focus:border-[#059669] focus:shadow-[0_0_0_3px_rgba(5,150,105,0.1)]"}`}
            />
            {errors.email && <p className="mt-1.5 text-xs text-red-500 sm:text-[12px]">{errors.email}</p>}
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="block text-xs font-medium text-[#3a4a5c] sm:text-[13px]">
                Password
              </label>
              <a href="/forgot-password" className="text-xs font-medium text-[#059669] hover:underline sm:text-[12px]">
                Forgot?
              </a>
            </div>
            <div className="relative">
              <input
                type={showPass ? "text" : "password"}
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Enter password"
                className={`${fieldClassName} px-4 pr-10 ${errors.password ? "border-red-400" : "border-[#e4eaf0] focus:border-[#059669] focus:shadow-[0_0_0_3px_rgba(5,150,105,0.1)]"}`}
              />
              <button
                type="button"
                onClick={() => setShowPass((value) => !value)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6b7a8d]"
              >
                {showPass ? "Hide" : "Show"}
              </button>
            </div>
            {errors.password && (
              <p className="mt-1.5 text-xs text-red-500 sm:text-[12px]">{errors.password}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="mt-2 w-full rounded-xl bg-gradient-to-r from-[#059669] to-[#0d9488] py-3.5 text-[15px] font-semibold text-white shadow-[0_4px_20px_rgba(5,150,105,0.3)] transition-all hover:-translate-y-0.5 hover:shadow-[0_8px_30px_rgba(5,150,105,0.4)] disabled:cursor-not-allowed disabled:opacity-70"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>
      </div>
    </div>
  );
}
