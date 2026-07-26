import type { AuthTab } from "@/types/auth/signup";

export function SignupTabs({
  activeTab,
  isPlanSignup,
  onSwitch,
}: {
  activeTab: AuthTab;
  isPlanSignup: boolean;
  onSwitch: (tab: AuthTab) => void;
}) {
  return (
    <div
      className={`mb-6 grid grid-cols-1 gap-1.5 rounded-2xl border border-[#d8e3ea] bg-white p-1.5 sm:mb-8 ${
        isPlanSignup ? "sm:grid-cols-3" : "sm:grid-cols-2"
      }`}
    >
      {isPlanSignup && (
        <button
          type="button"
          onClick={() => onSwitch("signup")}
          className={`rounded-xl px-3 py-2.5 text-[13px] font-semibold transition ${
            activeTab === "signup"
              ? "bg-[#059669] text-white shadow-sm"
              : "text-[#6b7a8d] hover:bg-[#f1f5f9]"
          }`}
        >
          Register Clinic
        </button>
      )}
      {(["staff", "patient"] as const).map((tab) => (
        <button
          key={tab}
          type="button"
          onClick={() => onSwitch(tab)}
          className={`rounded-xl px-3 py-2.5 text-[13px] font-semibold capitalize transition ${
            activeTab === tab
              ? "bg-[#059669] text-white shadow-sm"
              : "text-[#6b7a8d] hover:bg-[#f1f5f9]"
          }`}
        >
          {tab === "staff" ? "Staff Login" : "Patient Login"}
        </button>
      ))}
    </div>
  );
}
