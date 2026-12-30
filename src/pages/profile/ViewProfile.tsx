import { Button } from "@/components/ui/button";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ProfileFormCard } from "@/pages/profile/view-profile/ProfileFormCard";
import { ProfileHeader } from "@/pages/profile/view-profile/ProfileHeader";
import { ProfileSummaryCard } from "@/pages/profile/view-profile/ProfileSummaryCard";
import { useViewProfile } from "@/pages/profile/view-profile/useViewProfile";
import { PatientDocumentsCard } from "@/components/patients/PatientDocumentsCard";
import { DoctorConsultationFeesCard } from "@/components/doctors/DoctorConsultationFeesCard";

export default function ViewProfile() {
  const profile = useViewProfile();

  if (profile.isLoading) {
    return (
      <DashboardLayout>
        <div className="flex min-h-[400px] items-center justify-center">
          <div className="text-center">
            <div className="mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
            <p className="text-muted-foreground">Loading profile...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (!profile.profileData) {
    return (
      <DashboardLayout>
        <div className="py-12 text-center">
          <p className="text-muted-foreground">Failed to load profile data</p>
          <Button onClick={profile.refetchProfile} className="mt-4">
            Retry
          </Button>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <ProfileHeader
          isEditing={profile.isEditing}
          isSaving={profile.isSaving}
          onCancel={profile.handleCancel}
          onEdit={() => profile.setIsEditing(true)}
          onSave={profile.handleUpdate}
        />

        <div className="grid grid-cols-1 gap-6">
          {!profile.isEditing ? <ProfileSummaryCard
            avatarSrc={profile.avatarSrc}
            canManageVideoCalling={profile.canManageVideoCalling}
            isDoctorRole={profile.isDoctorRole}
            isIndependentDoctor={profile.isIndependentDoctor}
            isPatientRole={profile.isPatientRole}
            isProfessionalRole={profile.isProfessionalRole}
            isUpdatingVideoCalling={profile.isUpdatingVideoCalling}
            profileData={profile.profileData}
            onVideoCallingChange={profile.handleVideoCallingChange}
          /> : null}
          {profile.isEditing ? <ProfileFormCard
            cities={profile.cities}
            avatarSrc={profile.avatarSrc}
            citiesLoading={profile.citiesLoading}
            countries={profile.countries}
            fileInputRef={profile.fileInputRef}
            formData={profile.formData}
            fieldErrors={profile.fieldErrors}
            isDoctorRole={profile.isDoctorRole}
            isEditing={profile.isEditing}
            isIndependentDoctor={profile.isIndependentDoctor}
            isPatientRole={profile.isPatientRole}
            isProfessionalRole={profile.isProfessionalRole}
            isSaving={profile.isSaving}
            isUploadingPhoto={profile.isUploadingPhoto}
            locationsLoading={profile.locationsLoading}
            photoError={profile.photoError}
            profileData={profile.profileData}
            onChange={profile.handleChange}
            onFieldChange={profile.handleFieldChange}
            onCityChange={profile.handleCityChange}
            onPhotoUpload={profile.handleProfilePhotoUpload}
            onPhotoRemove={profile.handleProfilePhotoRemove}
            onStateChange={profile.handleStateChange}
            selectedStateId={profile.selectedStateId}
            states={profile.states}
          /> : null}
        </div>

        {profile.isPatientRole && profile.profileData?.id ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <PatientDocumentsCard
              patientId={profile.profileData.id}
              patientName={String(profile.profileData.full_name || "Patient")}
              title="My Medical History, Prescriptions & Reports"
            />
          </div>
        ) : null}

        {(profile.isDoctorRole || profile.isIndependentDoctor || Number(profile.profileData?.is_doctor || 0) === 1) &&
        profile.profileData?.id ? (
          <DoctorConsultationFeesCard
            doctorId={profile.profileData.id}
            clinicId={profile.profileData?.clinic_id ?? null}
            baseFee={profile.profileData?.consultation_fee ?? 0}
          />
        ) : null}

      </div>
    </DashboardLayout>
  );
}
