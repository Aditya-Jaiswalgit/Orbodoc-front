import {
  BarChart3,
  BellRing,
  CalendarClock,
  FlaskConical,
  MessageCircleMore,
  Pill,
  ShieldCheck,
  TestTubes,
  UserCog,
  UsersRound,
  Video,
  WalletCards,
  type LucideIcon,
} from "lucide-react";

export const navItems = [
  { label: "Home", target: "home" },
  { label: "Video Consultancy", target: "video-consultation" },
  { label: "Lab Tests", target: "symptom-search" },
  { label: "Pricing", target: "pricing" },
  { label: "Features", target: "features" },
  { label: "Contact", target: "contact" },
] as const;

export const dashboardMetrics = [
  { label: "Appointments Today", value: "186", delta: "+12%" },
  { label: "Bills Pending", value: "24", delta: "-8%" },
  { label: "WhatsApp Delivered", value: "97%", delta: "+4%" },
  { label: "Lab Queue", value: "42", delta: "Live" },
] as const;

export const heroHighlights: Array<{
  title: string;
  description: string;
  icon: LucideIcon;
}> = [
  {
    title: "Role-based control",
    description: "Give admins, doctors, receptionists, pharmacists, and lab staff the right access without confusion.",
    icon: ShieldCheck,
  },
  {
    title: "Live notifications",
    description: "Send appointment alerts, queue updates, billing reminders, and system notices from one place.",
    icon: BellRing,
  },
  {
    title: "WhatsApp ready",
    description: "Keep patients informed with reminder flows and faster communication through WhatsApp integration.",
    icon: MessageCircleMore,
  },
] as const;

export const featureCards: Array<{
  slug: string;
  title: string;
  description: string;
  icon: LucideIcon;
  highlights: readonly string[];
}> = [
  { slug: "smart-appointment-desk", title: "Smart Appointment Desk", description: "Manage booking, rescheduling, queue flow, and check-in from a clean front-desk workspace.", icon: CalendarClock, highlights: ["Book and reschedule appointments quickly", "Coordinate check-ins and live patient queues", "Manage doctor availability from one workspace"] },
  { slug: "video-consultancy", title: "Video Consultancy", description: "Let patients discover doctors, book secure video consultations, manage slots, and connect for remote care.", icon: Video, highlights: ["Secure browser-based video consultations", "Doctor discovery, slots, and online booking", "Connected consultation records and billing"] },
  { slug: "custom-roles-access", title: "Custom Roles & Access", description: "Create custom staff roles and decide exactly which pages, actions, and clinic data each role can access.", icon: UsersRound, highlights: ["Create roles around your real team structure", "Control page-level and action-level access", "Keep clinic and branch data appropriately scoped"] },
  { slug: "lab-test-discovery", title: "Lab Test Discovery", description: "Help patients search tests and diagnostic centres by test name, location, availability, and pricing.", icon: TestTubes, highlights: ["Search tests by name, symptom, or disease", "Compare nearby diagnostic centres", "Show availability and transparent test pricing"] },
  { slug: "lab-booking-reports", title: "Lab Booking & Reports", description: "Manage bookings, sample collection, technician assignment, result uploads, and patient reports in one workflow.", icon: FlaskConical, highlights: ["Coordinate bookings and sample collection", "Assign technicians and monitor progress", "Upload reports directly to patient records"] },
  { slug: "billing-receipts", title: "Billing & Receipts", description: "Track invoices, collections, dues, and patient payments with better financial visibility.", icon: WalletCards, highlights: ["Create clear treatment and medicine bills", "Track collections, balances, and pending dues", "Generate consistent patient receipts"] },
  { slug: "pharmacy-dispensing", title: "Pharmacy & Dispensing", description: "Handle prescriptions, medicine movement, and pharmacy operations without juggling tools.", icon: Pill, highlights: ["Turn prescriptions into dispensing workflows", "Maintain medicine and stock visibility", "Connect pharmacy billing with patient history"] },
  { slug: "smart-notifications", title: "Smart Notifications", description: "Send appointment reminders, confirmations, lab report updates, billing alerts, and staff announcements through WhatsApp, email, and live in-system notifications from one place.", icon: BellRing, highlights: ["Automate important patient reminders", "Notify teams about operational updates", "Coordinate WhatsApp, email, and in-app alerts"] },
  { slug: "role-permission-rules", title: "Role & Permission Rules", description: "Secure access for clinic admins, doctors, receptionists, accountants, pharmacists, and lab teams.", icon: UserCog, highlights: ["Use healthcare-ready role templates", "Grant view, create, edit, and delete permissions", "Protect sensitive workflows by responsibility"] },
  { slug: "reports-performance", title: "Reports & Performance", description: "Review appointments, revenue, patient growth, and operational trends with visual dashboards.", icon: BarChart3, highlights: ["Track care and business metrics visually", "Understand revenue and appointment trends", "Spot operational issues earlier"] },
  { slug: "patient-records", title: "Patient Records", description: "Maintain patient profiles, consultation history, prescriptions, lab reports, and treatment details together.", icon: ShieldCheck, highlights: ["Keep a connected longitudinal patient profile", "Access prescriptions, reports, and consultations", "Give authorized teams consistent clinical context"] },
] as const;

export const fallbackPricingPlans = [
  {
    name: "Starter",
    price: "Rs 999",
    period: "/month",
    summary: "For single clinics launching a reliable digital workflow.",
    featured: false,
    features: ["Appointments and patient records", "Basic billing and receipts", "Core user setup", "Dashboard reporting"],
  },
  {
    name: "Professional",
    price: "Rs 2,499",
    period: "/month",
    summary: "For clinics that want operations, communication, and visibility in one system.",
    featured: true,
    features: ["Everything in Starter", "WhatsApp-ready communication", "Role permissions and notifications", "Pharmacy, lab, and queue modules"],
  },
  {
    name: "Enterprise",
    price: "Custom",
    period: "",
    summary: "For larger clinics, advanced workflows, and multi-branch rollout support.",
    featured: false,
    features: ["Everything in Professional", "Custom onboarding", "Advanced permissions", "Priority support and scale planning"],
  },
] as const;

export const symptomSearchPopularTerms = [
  "Fever",
  "Diabetes",
  "Thyroid",
  "Chest pain",
  "Anemia",
  "Dengue",
] as const;
