import { AuthFonts } from "@/components/auth/AuthFonts";
import { AuthLeftPanel } from "@/components/auth/AuthLeftPanel";
import { AnimatedHomeLink } from "@/components/auth/AnimatedHomeLink";
import { RegistrationBrandLogo } from "@/components/auth/RegistrationBrandLogo";
import { PatientLoginForm } from "@/components/auth/signup/PatientLoginForm";
import { RegistrationForm } from "@/components/auth/signup/RegistrationForm";
import { SignupTabs } from "@/components/auth/signup/SignupTabs";
import { StaffLoginForm } from "@/components/auth/signup/StaffLoginForm";
import { useSignupPage } from "@/hooks/auth/useSignupPage";
import { CalendarClock, ClipboardList, IndianRupee, ShieldCheck } from "lucide-react";

const signupFeatureIcons = [CalendarClock, ClipboardList, IndianRupee, ShieldCheck];

const signupFeatures = [
  { text: "Appointments and consultation workflows", icon: <span>👥</span> },
  { text: "Patient records, prescriptions, and treatment history", icon: <span>📋</span> },
  { text: "Billing, receipts, dues, and clinic financial visibility", icon: <span>₹</span> },
  { text: "Role permissions, notifications, and audit-ready controls", icon: <span>🛡️</span> },
];

export default function SignupPage() {
  const page = useSignupPage();

  const handleStateChange = (stateId: string) => {
    const selectedState = page.indiaStates.find((state) => String(state.id) === stateId);
    page.setSelectedStateId(stateId);
    page.setRegistrationForm((previous) => ({
      ...previous,
      clinic_state: selectedState?.state_name || "",
      clinic_city: "",
    }));
  };

  const handleCityChange = (cityId: string) => {
    const selectedCity = page.indiaCities.find((city) => String(city.id) === cityId);
    page.setRegistrationForm((previous) => ({
      ...previous,
      clinic_city: selectedCity?.city_name || "",
    }));
  };

  return (
    <>
      <AuthFonts />
      <div className="solo-doctor-register grid min-h-screen min-h-[100dvh] items-stretch bg-[#f8fafb] lg:grid-cols-[1fr_0.92fr]">
        <div className="solo-doctor-register-left self-stretch [&>div]:h-full">
        <AuthLeftPanel
          logo={<RegistrationBrandLogo label={page.isHospitalSignup ? "Hospital Platform" : "Clinic Platform"} />}
          title={<em className="text-[#6ee7b7]">Feature Summary</em>}
          subtitle="End-to-end clinic operations in one platform for staff, doctors, and admins with secure workflows and faster daily execution."
          features={signupFeatures.map((feature, index) => {
            const FeatureIcon = signupFeatureIcons[index];
            return { ...feature, icon: <FeatureIcon className="h-4 w-4" /> };
          })}
        />
        </div>

        <div className="solo-doctor-register-right flex flex-col justify-start bg-[#f8fafb] px-4 py-3 sm:px-6 md:px-8 md:py-4 xl:px-12">
          <div className={`mx-auto w-full ${page.activeTab === "signup" ? "max-w-[760px]" : "max-w-[500px]"}`}>
            <div className="mb-3 flex flex-wrap items-center gap-3">
              <AnimatedHomeLink />
            </div>

            {!page.isPlanSignup && (
              <SignupTabs
                activeTab={page.activeTab}
                isPlanSignup={page.isPlanSignup}
                onSwitch={page.switchTab}
              />
            )}

            {page.activeTab === "signup" && page.isPlanSignup && (
              <RegistrationForm
                error={page.error}
                isDoctor={page.isDoctor}
                isHospital={page.isHospitalSignup}
                isLoading={page.isLoading}
                values={page.registrationForm}
                errors={page.registrationErrors}
                indiaStates={page.indiaStates}
                indiaCities={page.indiaCities}
                selectedStateId={page.selectedStateId}
                locationsLoading={page.locationsLoading}
                citiesLoading={page.citiesLoading}
                showPass={page.showPass}
                showConfirm={page.showConfirm}
                onToggleDoctor={page.setIsDoctor}
                onTogglePass={() => page.setShowPass((value) => !value)}
                onToggleConfirm={() => page.setShowConfirm((value) => !value)}
                onChange={page.handleRegistrationFieldChange}
                onStateChange={handleStateChange}
                onCityChange={handleCityChange}
                onSubmit={page.handleCombinedRegistration}
              />
            )}

            {page.activeTab === "staff" && (
              <StaffLoginForm
                error={page.error}
                isLoading={page.isLoading}
                values={page.staffForm}
                forgotState={page.forgotState}
                showPassword={page.showStaffPass}
                onTogglePassword={() => page.setShowStaffPass((value) => !value)}
                onChange={page.setStaffForm}
                onSubmit={page.handleStaffSubmit}
                onOpenForgot={page.forgotActions.open}
                onForgotChange={page.setForgotState}
                onForgotClose={page.forgotActions.close}
                onSendOtp={() => void page.forgotActions.sendOtp()}
                onVerifyOtp={() => void page.forgotActions.verifyOtp()}
                onResetPassword={() => void page.forgotActions.resetPassword()}
              />
            )}

            {page.activeTab === "patient" && (
              <PatientLoginForm
                error={page.error}
                isLoading={page.isLoading}
                values={page.patientForm}
                showPassword={page.showPatientPass}
                onTogglePassword={() => page.setShowPatientPass((value) => !value)}
                onChange={page.setPatientForm}
                onSubmit={page.handlePatientSubmit}
              />
            )}
          </div>
        </div>
      </div>
    </>
  );
}
