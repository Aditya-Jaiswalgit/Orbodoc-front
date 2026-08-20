import { useAuth } from "@/contexts/AuthContext";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { DashboardWelcomeHeader } from "@/features/dashboard/components/DashboardWelcomeHeader";
import { RoleDashboardContent } from "@/features/dashboard/components/RoleDashboardContent";
import { useDashboardClinicState } from "@/features/dashboard/hooks/useDashboardClinicState";

export default function Dashboard() {
  const {
    user,
    role,
    activeClinicId,
    assignedClinics,
    refreshClinics,
    switchClinic,
  } = useAuth();
  const dashboardClinic = useDashboardClinicState({
    user,
    role,
    activeClinicId,
    assignedClinics,
    refreshClinics,
    switchClinic,
  });

  return (
    <DashboardLayout>
      <div className="dashboard-page-stack space-y-6">
        <DashboardWelcomeHeader
          user={user}
          clinicId={dashboardClinic.clinicId}
          clinicName={dashboardClinic.clinicName}
          clinicLogoUrl={dashboardClinic.clinicLogoUrl}
          clinicSelectorOptions={dashboardClinic.clinicSelectorOptions}
          isSwitchingClinic={dashboardClinic.isSwitchingClinic}
          normalizedRole={dashboardClinic.normalizedRole}
          shouldShowClinicSelector={dashboardClinic.shouldShowClinicSelector}
          onClinicChange={dashboardClinic.handleClinicChange}
          onLogoError={() => dashboardClinic.setClinicLogoUrl("")}
        />
        <div className="role-dashboard-responsive min-w-0">
          <RoleDashboardContent normalizedRole={dashboardClinic.normalizedRole} />
        </div>
      </div>
    </DashboardLayout>
  );
}
