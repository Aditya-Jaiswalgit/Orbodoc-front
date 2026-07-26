import { AccountantDashboard } from "@/features/accountant/pages/AccountantDashboardPage";
import { ClinicAdminDashboard } from "@/features/clinic-admin/pages/ClinicAdminDashboardPage";
import { CustomRoleDashboard } from "@/features/custom-role/pages/CustomRoleDashboardPage";
import { DoctorDashboard } from "@/features/doctor/pages/DoctorDashboardPage";
import { LabTechnicianDashboard } from "@/features/lab-technician/pages/LabTechnicianDashboardPage";
import { PatientDashboard } from "@/features/patient/pages/PatientDashboardPage";
import { PharmacistDashboard } from "@/features/pharmacist/pages/PharmacistDashboardPage";
import { ReceptionistDashboard } from "@/features/receptionist/pages/ReceptionistDashboardPage";
import { SuperAdminDashboard } from "@/features/super-admin/pages/SuperAdminDashboardPage";

interface RoleDashboardContentProps {
  normalizedRole: string;
}

export const RoleDashboardContent = ({ normalizedRole }: RoleDashboardContentProps) => {
  switch (normalizedRole) {
    case "super_admin":
      return <SuperAdminDashboard />;
    case "clinic_admin":
      return <ClinicAdminDashboard />;
    case "doctor":
      return <DoctorDashboard />;
    case "patient":
      return <PatientDashboard />;
    case "pharmacist":
      return <PharmacistDashboard />;
    case "receptionist":
      return <ReceptionistDashboard />;
    case "accountant":
      return <AccountantDashboard />;
    case "lab_technician":
      return <LabTechnicianDashboard />;
    default:
      return <CustomRoleDashboard />;
  }
};
