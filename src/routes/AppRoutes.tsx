import { Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import type { ReactNode } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { getDashboardPathByRole } from "@/features/navigation/roleNavigation";
import { usePermissionContext } from "@/features/permissions/PermissionContext";
import Index from "@/pages/Index";
import ContactPage from "@/pages/Contact";
import Dashboard from "@/pages/Dashboard";
import RolePermissions from "@/features/admin/pages/RolePermissionsPage";
import AdminNotificationsPage from "@/features/admin/pages/AdminNotificationsPage";
import StaffLeaveApprovalsPage from "@/features/admin/pages/StaffLeaveApprovalsPage";
import OpdQueuePage from "@/features/opd/pages/OpdQueuePage";
import MedicinesPage from "@/pages/Medicines";
import LabReports from "@/pages/lab/Reports";
import LabCatalogPage from "@/pages/lab/Catalog";
import NotFound from "@/pages/NotFound";
import ViewProfile from "@/pages/profile/ViewProfile";
import ChangePassword from "@/pages/profile/ChangePassword";
import { AddClinicPage, ClinicsPage, DoctorsPage } from "@/features/admin";
import { PatientsPage } from "@/features/patient";
import { BookAppointmentPage } from "@/features/receptionist";
import SubscriptionsPage from "@/pages/subscriptions";
import SignupPage from "@/pages/Signup";
import SignInPage from "@/pages/SignIn";
import PlanSelectPage from "@/pages/auth/PlanSelect";
import ClinicRegisterPage from "@/pages/auth/ClinicRegister";
import PaymentRegistrationPage from "@/pages/auth/PaymentRegistration";
import AdminRegisterPage from "@/pages/auth/AdminRegister";
import SoloDoctorRegisterPage from "@/pages/auth/SoloDoctorRegister";
import PublicPatientRegisterPage from "@/pages/auth/PublicPatientRegister";
import LabRegisterPage from "@/pages/auth/LabRegister";
import MedicineBillsPage from "@/pages/billing/MedicineBills";
import TreatmentBills from "@/pages/billing/TreatmentBills";
import LabManagementPage from "@/pages/lab/Tests";
import LabProfileManagementPage from "@/features/lab/pages/LabProfileManagementPage";
import SuperAdminSubscriptionPlansPage from "@/features/super-admin/pages/SuperAdminSubscriptionPlansPage";
import PendingDoctorApprovalsPage from "@/features/super-admin/pages/PendingDoctorApprovals";
import VideoCallRoomPage from "@/pages/appointments/VideoCallRoomPage";
import PatientConsultationBookingPage from "@/pages/PatientConsultationBookingPage";
import VideoServicesPage from "@/pages/consultation/VideoServicesPage";
import PatientVideoServicesPage from "@/pages/consultation/PatientVideoServicesPage";
import { AppStartupLoader } from "@/components/loading/BrandedLoaders";
import { PublicLabTestsPage, PublicVideoConsultationPage } from "@/pages/PublicServicePages";
import FeatureDetailPage from "@/pages/FeatureDetailPage";
import FeaturesPage from "@/pages/Features";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ProviderWalletPage } from "@/features/provider-wallet/pages/ProviderWalletPage";
import ReferralsPage from "@/features/referrals/pages/ReferralsPage";
import SharedRecordsViewPage from "@/features/referrals/pages/SharedRecordsViewPage";
import MasterDataPage from "@/features/admin/pages/MasterDataPage";

const LoadingScreen = () => <AppStartupLoader />;

const ProtectedRoute = ({ children }: { children: ReactNode }) => {
  const { isAuthenticated, isLoading, role } = useAuth();
  const {
    isLoading: permissionLoading,
    isReady,
    canAccessPath,
  } = usePermissionContext();
  const location = useLocation();

  if (isLoading) {
    return <LoadingScreen />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/" state={{ from: location }} replace />;
  }

  if (permissionLoading || !isReady) {
    return <LoadingScreen />;
  }

  if (location.pathname === "/profile" || location.pathname === "/profile/password") {
    if (String(role || "").toLowerCase() === "super_admin") {
      return <Navigate to={getDashboardPathByRole(role)} replace />;
    }
    if (
      location.pathname === "/profile" &&
      String(role || "").trim().toLowerCase().replace(/[\s-]+/g, "_") === "lab_technician"
    ) {
      return <Navigate to="/lab/management" replace />;
    }
    return <>{children}</>;
  }

  if (!canAccessPath(location.pathname)) {
    const fallbackPath = getDashboardPathByRole(role);
    if (location.pathname === fallbackPath) {
      return <Navigate to="/" replace />;
    }
    return <Navigate to={fallbackPath} replace />;
  }

  return <>{children}</>;
};

const PublicRoute = ({ children }: { children: ReactNode }) => {
  const { isAuthenticated, isLoading, role } = useAuth();

  if (isLoading) {
    return <LoadingScreen />;
  }

  if (isAuthenticated) {
    return <Navigate to={getDashboardPathByRole(role)} replace />;
  }

  return <>{children}</>;
};

export const AppRoutes = () => (
  <Routes>
    <Route path="/" element={<Index />} />
    <Route path="/contact" element={<ContactPage />} />
    <Route path="/video-consultation" element={<PublicVideoConsultationPage />} />
    <Route path="/lab-tests" element={<PublicLabTestsPage />} />
    <Route path="/features" element={<FeaturesPage />} />
    <Route path="/features/:featureSlug" element={<FeatureDetailPage />} />
    <Route path="/shared-records/:token" element={<SharedRecordsViewPage />} />
    <Route path="/login" element={<PublicRoute><SignupPage /></PublicRoute>} />
    <Route path="/plans" element={<PublicRoute><PlanSelectPage /></PublicRoute>} />
    <Route path="/register/plan" element={<PublicRoute><PlanSelectPage /></PublicRoute>} />
    <Route path="/register/clinic" element={<PublicRoute><ClinicRegisterPage /></PublicRoute>} />
    <Route path="/register/payment" element={<PublicRoute><PaymentRegistrationPage /></PublicRoute>} />
    <Route path="/register/admin" element={<PublicRoute><AdminRegisterPage /></PublicRoute>} />
    <Route path="/register/solo-doctor" element={<PublicRoute><SoloDoctorRegisterPage /></PublicRoute>} />
    <Route path="/register/patient" element={<PublicRoute><PublicPatientRegisterPage /></PublicRoute>} />
    <Route path="/register/lab" element={<PublicRoute><LabRegisterPage /></PublicRoute>} />
    <Route path="/login/staff" element={<PublicRoute><Navigate to="/login" replace /></PublicRoute>} />
    <Route path="/login/patient" element={<PublicRoute><Navigate to="/login" replace /></PublicRoute>} />

    <Route element={<ProtectedRoute><DashboardLayout><Outlet /></DashboardLayout></ProtectedRoute>}>
    <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
    <Route path="/super-admin/dashboard" element={<Navigate to="/dashboard" replace />} />
    <Route path="/doctor/dashboard" element={<Navigate to="/dashboard" replace />} />
    <Route path="/receptionist/dashboard" element={<Navigate to="/dashboard" replace />} />
    <Route path="/pharmacist/dashboard" element={<Navigate to="/dashboard" replace />} />
    <Route path="/lab/dashboard" element={<Navigate to="/dashboard" replace />} />
    <Route path="/accountant/dashboard" element={<Navigate to="/dashboard" replace />} />
    <Route path="/doctors" element={<ProtectedRoute><DoctorsPage /></ProtectedRoute>} />
    <Route path="/patients" element={<ProtectedRoute><PatientsPage /></ProtectedRoute>} />
    <Route path="/referrals" element={<ProtectedRoute><ReferralsPage /></ProtectedRoute>} />
    <Route path="/appointments" element={<ProtectedRoute><BookAppointmentPage /></ProtectedRoute>} />
    <Route path="/opd-queue" element={<ProtectedRoute><OpdQueuePage /></ProtectedRoute>} />
    <Route path="/book-consultation" element={<ProtectedRoute><PatientConsultationBookingPage /></ProtectedRoute>} />
    <Route path="/book-lab-test" element={<Navigate to="/lab-tests" replace />} />
    <Route path="/video-services" element={<Navigate to="/video-services/calls" replace />} />
    <Route path="/video-services/calls" element={<ProtectedRoute><VideoServicesPage /></ProtectedRoute>} />
    <Route path="/video-services/consultancy" element={<ProtectedRoute><VideoServicesPage /></ProtectedRoute>} />
    <Route path="/video-services/billing" element={<ProtectedRoute><VideoServicesPage /></ProtectedRoute>} />
    <Route path="/patient/video-services" element={<Navigate to="/patient/video-services/calls" replace />} />
    <Route path="/patient/video-services/calls" element={<ProtectedRoute><PatientVideoServicesPage /></ProtectedRoute>} />
    <Route path="/patient/video-services/consultancy" element={<ProtectedRoute><PatientVideoServicesPage /></ProtectedRoute>} />
    <Route path="/patient/video-services/billing" element={<ProtectedRoute><PatientVideoServicesPage /></ProtectedRoute>} />
    <Route path="/video-call" element={<Navigate to="/video-services/calls" replace />} />
    <Route path="/video-consultancy" element={<Navigate to="/video-services/consultancy" replace />} />
    <Route path="/video-billing" element={<Navigate to="/video-services/billing" replace />} />
    <Route path="/appointments/video-call/:appointmentId" element={<ProtectedRoute><VideoCallRoomPage /></ProtectedRoute>} />
    <Route path="/doctor/prescriptions" element={<Navigate to="/appointments" replace />} />
    <Route path="/admin/user-role-management" element={<Navigate to="/admin/user-role-management/create-user" replace />} />
    <Route path="/admin/user-role-management/create-user" element={<ProtectedRoute><RolePermissions section="user-management" /></ProtectedRoute>} />
    <Route path="/admin/user-role-management/role-permissions" element={<ProtectedRoute><RolePermissions section="roles-permissions" /></ProtectedRoute>} />
    <Route path="/admin/master-data" element={<ProtectedRoute><MasterDataPage /></ProtectedRoute>} />
    <Route path="/leaves-attendance" element={<ProtectedRoute><StaffLeaveApprovalsPage /></ProtectedRoute>} />
    <Route path="/admin/leaves-attendance" element={<Navigate to="/leaves-attendance" replace />} />
    <Route path="/admin/notifications" element={<ProtectedRoute><AdminNotificationsPage /></ProtectedRoute>} />
    <Route path="/admin/subscription-plans" element={<ProtectedRoute><SuperAdminSubscriptionPlansPage /></ProtectedRoute>} />
    <Route path="/admin/pending-doctor-approvals" element={<ProtectedRoute><PendingDoctorApprovalsPage /></ProtectedRoute>} />
    <Route path="/profile" element={<ProtectedRoute><ViewProfile /></ProtectedRoute>} />
    <Route path="/profile/password" element={<ProtectedRoute><ChangePassword /></ProtectedRoute>} />
    <Route path="/change-password" element={<Navigate to="/profile/password" replace />} />
    <Route path="/settings/password" element={<Navigate to="/profile/password" replace />} />
    <Route path="/medicines" element={<ProtectedRoute><MedicinesPage /></ProtectedRoute>} />
    <Route path="/billing/medicine" element={<ProtectedRoute><MedicineBillsPage /></ProtectedRoute>} />
    <Route path="/billing/treatment" element={<ProtectedRoute><TreatmentBills /></ProtectedRoute>} />
    <Route path="/wallet" element={<ProtectedRoute><ProviderWalletPage /></ProtectedRoute>} />
    <Route path="/lab/tests" element={<ProtectedRoute><LabManagementPage /></ProtectedRoute>} />
    <Route path="/lab/management" element={<ProtectedRoute><LabProfileManagementPage /></ProtectedRoute>} />
    <Route path="/lab/catalog" element={<ProtectedRoute><LabCatalogPage /></ProtectedRoute>} />
    <Route path="/lab/reports" element={<ProtectedRoute><LabReports /></ProtectedRoute>} />
    <Route path="/clinics" element={<ProtectedRoute><ClinicsPage /></ProtectedRoute>} />
    <Route path="/dashboard/add-clinic" element={<ProtectedRoute><AddClinicPage /></ProtectedRoute>} />
    </Route>
    <Route path="/signin" element={<SignInPage />} />
    <Route path="/signup" element={<SignupPage />} />
    <Route path="/billings" element={<SubscriptionsPage />} />
    <Route path="*" element={<NotFound />} />
  </Routes>
);
