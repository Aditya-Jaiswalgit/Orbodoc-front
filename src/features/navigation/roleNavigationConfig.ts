import type { UserRole } from "@/types/clinic";
import {
  Bell,
  Building2,
  Calendar,
  CalendarCheck2,
  CreditCard,
  Database,
  LayoutDashboard,
  PackageOpen,
  Pill,
  Settings,
  Shield,
  Share2,
  TestTube,
  Ticket,
  UserCheck,
  UserCog,
  UserPlus,
  Users,
  Video,
  WalletCards,
} from "lucide-react";
import type { NavConfig } from "./types";
import { dedupeNavConfig, isNavGroup } from "./navigationUtils";

export const roleDisplayNames: Record<UserRole, string> = {
  super_admin: "Super Admin",
  clinic_admin: "Clinic Admin",
  doctor: "Doctor",
  receptionist: "Receptionist",
  pharmacist: "Pharmacist",
  lab_technician: "Lab Technician",
  accountant: "Accountant",
  patient: "Patient",
};

export const roleDashboardPath: Record<UserRole, string> = {
  super_admin: "/dashboard",
  clinic_admin: "/dashboard",
  doctor: "/dashboard",
  receptionist: "/dashboard",
  pharmacist: "/dashboard",
  lab_technician: "/dashboard",
  accountant: "/dashboard",
  patient: "/dashboard",
};

const userRoleManagement = {
  label: "User & Role Management",
  icon: UserCog,
  objectName: "staff_users",
  items: [
    {
      label: "Create User",
      href: "/admin/user-role-management/create-user",
      icon: UserPlus,
      objectName: "staff_users",
    },
    {
      label: "Role Permissions",
      href: "/admin/user-role-management/role-permissions",
      icon: Shield,
      objectName: "staff_users",
    },
  ],
};

const sharedClinicNav = [
  { label: "Patients", href: "/patients", icon: Users, objectName: "patients" },
  { label: "Referrals", href: "/referrals", icon: Share2, objectName: "referrals" },
  { label: "Appointments", href: "/appointments", icon: Calendar, objectName: "appointments" },
  { label: "OPD Queue", href: "/opd-queue", icon: Ticket, objectName: "opd_queue" },
  { label: "Video Services", href: "/video-services", icon: Video, objectName: "video service" },
  { label: "Treatment Billing", href: "/billing/treatment", icon: CreditCard, objectName: "treatment_bills" },
  { label: "Medicine Billing", href: "/billing/medicine", icon: CreditCard, objectName: "medicine_bills" },
  { label: "Medicines", href: "/medicines", icon: Pill, objectName: "medicines" },
  { label: "Lab Tests", href: "/lab/tests", icon: TestTube, objectName: "lab_tests" },
  { label: "Lab Inventory", href: "/lab/catalog", icon: TestTube, objectName: "lab_tests" },
  { label: "Lab Reports", href: "/lab/reports", icon: TestTube, objectName: "lab_reports" },
] satisfies NavConfig;

const clinicAdminNav: NavConfig = [
  { label: "Admin Dashboard", href: roleDashboardPath.clinic_admin, icon: LayoutDashboard },
  { label: "Clinic Management", href: "/clinics", icon: Building2, objectName: "clinics" },
  ...sharedClinicNav,
  { label: "Notifications", href: "/admin/notifications", icon: Bell, objectName: "notifications" },
  { label: "Master Data", href: "/admin/master-data", icon: Database, objectName: "master_data" },
  { label: "Leaves & Attendance", href: "/leaves-attendance", icon: CalendarCheck2, objectName: "leaves_attendance" },
  userRoleManagement,
];

const doctorNav: NavConfig = [
  { label: "Doctor Dashboard", href: roleDashboardPath.doctor, icon: LayoutDashboard },
  ...sharedClinicNav,
  { label: "Leaves & Attendance", href: "/leaves-attendance", icon: CalendarCheck2, objectName: "leaves_attendance" },
  { label: "Notifications", href: "/admin/notifications", icon: Bell, objectName: "notifications" },
];

const receptionistNav: NavConfig = [
  { label: "Reception Dashboard", href: roleDashboardPath.receptionist, icon: LayoutDashboard },
  ...sharedClinicNav,
  { label: "Leaves & Attendance", href: "/leaves-attendance", icon: CalendarCheck2, objectName: "leaves_attendance" },
];

const roleSimpleNav: Record<
  Exclude<UserRole, "clinic_admin" | "doctor" | "receptionist">,
  NavConfig
> = {
  super_admin: [
    { label: "Super Admin Dashboard", href: roleDashboardPath.super_admin, icon: LayoutDashboard },
    { label: "Clinic Management", href: "/clinics", icon: Settings, objectName: "clinics" },
    userRoleManagement,
    { label: "Subscription Plans", href: "/admin/subscription-plans", icon: PackageOpen },
    { label: "Master Data", href: "/admin/master-data", icon: Database, objectName: "master_data" },
  { label: "Leaves & Attendance", href: "/leaves-attendance", icon: CalendarCheck2, objectName: "leaves_attendance" },
    { label: "Pending Doctor Approvals", href: "/admin/pending-doctor-approvals", icon: UserCheck },
  ],
  pharmacist: [
    { label: "Pharmacist Dashboard", href: roleDashboardPath.pharmacist, icon: LayoutDashboard },
    { label: "Medicine Billing", href: "/billing/medicine", icon: CreditCard, objectName: "medicine_bills" },
    { label: "Medicines", href: "/medicines", icon: Pill, objectName: "medicines" },
    { label: "Leaves & Attendance", href: "/leaves-attendance", icon: CalendarCheck2, objectName: "leaves_attendance" },
  ],
  lab_technician: [
    { label: "Lab Dashboard", href: roleDashboardPath.lab_technician, icon: LayoutDashboard },
    { label: "Lab Management", href: "/lab/management", icon: Building2, objectName: "Lab_profile" },
    { label: "Lab Tests", href: "/lab/tests", icon: TestTube, objectName: "lab_tests" },
    { label: "Lab Inventory", href: "/lab/catalog", icon: TestTube, objectName: "lab_tests" },
    { label: "Lab Reports", href: "/lab/reports", icon: TestTube, objectName: "lab_reports" },
    { label: "Treatment Billing", href: "/billing/treatment", icon: CreditCard, objectName: "treatment_bills" },
    { label: "Medicine Billing", href: "/billing/medicine", icon: CreditCard, objectName: "medicine_bills" },
    { label: "Patients", href: "/patients", icon: Users, objectName: "patients" },
    { 
  label: "Clinic Management",
  href: "/clinics",
  icon: Building2,
  objectName: "clinics",
},
{
  label: "Notifications",
  href: "/admin/notifications",
  icon: Bell,
  objectName: "notifications",
},
    { label: "Leaves & Attendance", href: "/leaves-attendance", icon: CalendarCheck2, objectName: "leaves_attendance" },
  ],
  accountant: [
    { label: "Accounts Dashboard", href: roleDashboardPath.accountant, icon: LayoutDashboard },
    { label: "Treatment Billing", href: "/billing/treatment", icon: CreditCard, objectName: "treatment_bills" },
    { label: "Medicine Billing", href: "/billing/medicine", icon: CreditCard, objectName: "medicine_bills" },
    { label: "Medicines", href: "/medicines", icon: Pill, objectName: "medicines" },
    { label: "Leaves & Attendance", href: "/leaves-attendance", icon: CalendarCheck2, objectName: "leaves_attendance" },
  ],
  patient: [
    { label: "Patient Dashboard", href: roleDashboardPath.patient, icon: LayoutDashboard },
    { label: "Book Appointment", href: "/book-consultation?mode=in_person", icon: Calendar, objectName: "appointments" },
    { label: "Patients", href: "/patients", icon: Users, objectName: "patients" },
    { label: "My Referrals", href: "/referrals", icon: Share2, objectName: "referrals" },
    { label: "Appointments", href: "/appointments", icon: Calendar, objectName: "appointments" },
  { label: "OPD Queue", href: "/opd-queue", icon: Ticket, objectName: "opd_queue" },
    { label: "Treatment Billing", href: "/billing/treatment", icon: CreditCard, objectName: "treatment_bills" },
    { label: "Medicine Billing", href: "/billing/medicine", icon: CreditCard, objectName: "medicine_bills" },
    { label: "Video Services", href: "/patient/video-services", icon: Video, objectName: "video service" },
    { label: "Lab Tests", href: "/lab/tests", icon: TestTube, objectName: "lab_tests" },
    { label: "Notifications", href: "/admin/notifications", icon: Bell, objectName: "notifications" },
  ],
};

const superAdminNav: NavConfig = [
  ...roleSimpleNav.super_admin,
  ...clinicAdminNav.filter((item) => isNavGroup(item) || item.href !== roleDashboardPath.clinic_admin),
  ...doctorNav.filter((item) => isNavGroup(item) || item.href !== roleDashboardPath.doctor),
  ...receptionistNav.filter((item) => isNavGroup(item) || item.href !== roleDashboardPath.receptionist),
  ...roleSimpleNav.pharmacist.filter((item) => isNavGroup(item) || item.href !== roleDashboardPath.pharmacist),
  ...roleSimpleNav.lab_technician.filter((item) => isNavGroup(item) || item.href !== roleDashboardPath.lab_technician),
  ...roleSimpleNav.accountant.filter((item) => isNavGroup(item) || item.href !== roleDashboardPath.accountant),
  ...roleSimpleNav.patient.filter((item) => isNavGroup(item) || item.href !== roleDashboardPath.patient),
].filter((item, index, arr) => {
  const normalizedLabel = item.label.trim().toLowerCase();
  const itemKey = !isNavGroup(item) ? `${item.href}:${item.objectName ?? item.label}` : normalizedLabel;
  return index === arr.findIndex((candidate) =>
    (!isNavGroup(candidate) && !isNavGroup(item) && `${candidate.href}:${candidate.objectName ?? candidate.label}` === itemKey) ||
    candidate.label.trim().toLowerCase() === normalizedLabel,
  );
});

export const roleNavConfig: Record<UserRole, NavConfig> = {
  clinic_admin: clinicAdminNav,
  doctor: doctorNav,
  receptionist: receptionistNav,
  super_admin: superAdminNav,
  pharmacist: roleSimpleNav.pharmacist,
  lab_technician: roleSimpleNav.lab_technician,
  accountant: roleSimpleNav.accountant,
  patient: roleSimpleNav.patient,
};

export const customRoleNav: NavConfig = dedupeNavConfig([
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  ...[
    ...clinicAdminNav,
    ...doctorNav,
    ...receptionistNav,
    ...roleSimpleNav.pharmacist,
    ...roleSimpleNav.lab_technician,
    ...roleSimpleNav.accountant,
    ...roleSimpleNav.patient,
  ].filter((item) => isNavGroup(item) || item.href !== "/dashboard"),
]);
