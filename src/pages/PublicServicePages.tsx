import { LandingFooter, LandingSymptomSearch, LandingVideo } from "@/components/landing/LandingSections";
import { LandingHeader } from "@/components/landing/LandingHeader";
import { useLandingPage } from "@/hooks/useLandingPage";

type LandingPageState = ReturnType<typeof useLandingPage>;

function PublicPageHeader({ page }: { page: LandingPageState }) {
  return (
    <LandingHeader
      isAuthenticated={page.isAuthenticated}
      menuOpen={page.menuOpen}
      joinOpen={page.joinModalOpen}
      onCloseMenu={page.closeMenu}
      onCloseJoin={page.closeJoinModal}
      onToggleJoin={() => page.setJoinModalOpen((value) => !value)}
      onToggleMenu={page.toggleMenu}
      onScroll={page.scrollToSection}
      onLogin={() => page.handlePrimaryAction()}
      onDoctorRegister={page.handleSoloDoctorRegistration}
      onPatientRegister={page.handlePatientRegistration}
      onLabRegister={page.handleLabRegistration}
      onPlanSelect={page.handlePlanRegistration}
      onPrimaryAction={() => page.handlePrimaryAction()}
    />
  );
}

function PublicPageFooter({ page }: { page: LandingPageState }) {
  return (
    <LandingFooter
      year={new Date().getFullYear()}
      showScrollTop={page.showScrollTop}
      onScrollTop={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      onScroll={page.scrollToSection}
    />
  );
}

export function PublicVideoConsultationPage() {
  const page = useLandingPage();

  return (
    <div className="gradient-page min-h-screen overflow-x-clip bg-white font-sans text-[#0f172a]">
      <PublicPageHeader page={page} />
      <LandingVideo
        doctors={page.doctors}
        doctorStates={page.doctorStates}
        doctorCities={page.doctorCities}
        doctorSpecialties={page.doctorSpecialties}
        doctorSearchQuery={page.doctorSearchQuery}
        doctorStateId={page.doctorStateId}
        doctorCity={page.doctorCity}
        doctorSpecialty={page.doctorSpecialty}
        doctorLoading={page.doctorLoading}
        doctorError={page.doctorError}
        doctorCitiesLoading={page.doctorCitiesLoading}
        consultationModalOpen={page.consultationModalOpen}
        selectedConsultationDoctor={page.selectedConsultationDoctor}
        consultationForm={page.consultationForm}
        consultationLookupStatus={page.consultationLookupStatus}
        onConsultationModalOpenChange={(open) => open ? page.setConsultationModalOpen(true) : page.closeConsultationModal()}
        onConsultationFormChange={page.updateConsultationForm}
        consultationLookupLoading={page.consultationLookupLoading}
        consultationSlots={page.consultationSlots}
        consultationSlotsLoading={page.consultationSlotsLoading}
        consultationSubmitting={page.consultationSubmitting}
        consultationWalletBalance={page.consultationWalletBalance}
        consultationWalletLoading={page.consultationWalletLoading}
        consultationRechargeOpen={page.consultationRechargeOpen}
        consultationRechargeAmount={page.consultationRechargeAmount}
        consultationRechargeReference={page.consultationRechargeReference}
        consultationRecharging={page.consultationRecharging}
        consultationPricingSummary={page.consultationPricingSummary}
        consultationHasInsufficientWallet={page.consultationHasInsufficientWallet}
        consultationAvailableTalkMinutes={page.consultationAvailableTalkMinutes}
        consultationSuccess={page.consultationSuccess}
        onConsultationPhoneLookup={() => void page.lookupConsultationPatient()}
        onConsultationPreparePatient={() => void page.prepareConsultationPatient()}
        onConsultationSubmit={() => void page.submitConsultationFromLanding()}
        onConsultationRechargeOpenChange={page.setConsultationRechargeOpen}
        onConsultationRechargeAmountChange={page.setConsultationRechargeAmount}
        onConsultationRechargeReferenceChange={page.setConsultationRechargeReference}
        onConsultationRecharge={() => void page.rechargeConsultationWallet()}
        onConsultationSuccessClose={page.closeConsultationSuccess}
        onDoctorSearchQueryChange={page.setDoctorSearchQuery}
        onDoctorStateChange={(value) => { page.setDoctorStateId(value); page.setDoctorCity("all"); }}
        onDoctorCityChange={page.setDoctorCity}
        onDoctorSpecialtyChange={page.setDoctorSpecialty}
        onDoctorSearch={() => void page.fetchDoctors()}
        onDoctorRetry={() => void page.fetchDoctors()}
        onDoctorAction={page.handleDoctorAction}
      />
      <PublicPageFooter page={page} />
    </div>
  );
}

export function PublicLabTestsPage() {
  const page = useLandingPage();

  return (
    <div className="gradient-page min-h-screen overflow-x-clip bg-white font-sans text-[#0f172a]">
      <PublicPageHeader page={page} />
      <LandingSymptomSearch />
      <PublicPageFooter page={page} />
    </div>
  );
}
