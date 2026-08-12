import { apiRequest } from "@/services/api/client";

type ClinicDashboardStats = {
  appointments_today?: number;
  completed_today?: number;
  cancelled_today?: number;
  treatment_revenue_today?: number;
  medicine_revenue_today?: number;
  total_active_patients?: number;
  low_stock_medicines?: number;
  pending_lab_tests?: number;
};

type ClinicDashboardResponse = {
  stats?: ClinicDashboardStats;
};

const toNumber = (value: unknown) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

export async function fetchRoleDashboard<T>(roleSegment: string) {
  const normalizedRole = String(roleSegment || "")
    .trim()
    .toLowerCase()
    .replace(/_/g, "-");

  if (normalizedRole === "patient") {
    return apiRequest<T>("/patient/dashboard");
  }

  const payload = await apiRequest<ClinicDashboardResponse>("/dashboard");
  const stats = payload?.stats ?? {};

  switch (roleSegment) {
    case "doctor":
      return {
        today_appointments: toNumber(stats.appointments_today),
        upcoming_appointments: 0,
        pending_requests: toNumber(stats.pending_lab_tests),
        total_visits: toNumber(stats.completed_today),
      } as T;
    case "receptionist":
      return {
        total_patients: toNumber(stats.total_active_patients),
        today_appointments: toNumber(stats.appointments_today),
        upcoming_appointments: 0,
        pending_approvals: toNumber(stats.pending_lab_tests),
      } as T;
    case "pharmacist":
      return {
        total_sales: toNumber(stats.medicine_revenue_today),
        low_stock_items: toNumber(stats.low_stock_medicines),
        pending_orders: 0,
        total_medicines: 0,
      } as T;
    case "lab-technician":
      return {
        pending_tests: toNumber(stats.pending_lab_tests),
        completed_tests: toNumber(stats.completed_today),
        today_tests: toNumber(stats.appointments_today),
        urgent_tests: 0,
      } as T;
    case "accountant":
      return {
        today_revenue: toNumber(stats.treatment_revenue_today) + toNumber(stats.medicine_revenue_today),
        week_revenue: 0,
        month_revenue: 0,
        bills_generated: 0,
        pending_payments: 0,
        revenue_breakdown: {
          treatment: toNumber(stats.treatment_revenue_today),
          medicine: toNumber(stats.medicine_revenue_today),
        },
      } as T;
    default:
      return stats as T;
  }
}

export async function fetchClinicAdminDashboard(clinicId: string | number) {
  const id = encodeURIComponent(String(clinicId));
  return apiRequest<{
    stats: {
      appointments_today: number;
      completed_today: number;
      cancelled_today: number;
      treatment_revenue_today: number;
      medicine_revenue_today: number;
      total_active_patients: number;
      low_stock_medicines: number;
      pending_lab_tests: number;
    };
  }>(`/dashboard?clinic_id=${id}`);
}

export type DashboardAppointmentChartRow = {
  appointment_date: string;
  status: string;
  count: number | string;
};

export type DashboardRevenueRow = {
  month: string;
  revenue: number | string;
  collected: number | string;
  type: "treatment" | "medicine" | string;
};

export async function fetchDashboardAppointmentChart(
  clinicId: string | number,
) {
  const id = encodeURIComponent(String(clinicId));
  return apiRequest<{ appointmentStats: DashboardAppointmentChartRow[] }>(
    `/dashboard/appointments/chart?clinic_id=${id}`,
    { cache: "no-store" },
  );
}

export async function fetchDashboardRevenue(
  clinicId: string | number,
  months = 1,
) {
  const id = encodeURIComponent(String(clinicId));
  return apiRequest<{ revenue: DashboardRevenueRow[] }>(
    `/dashboard/revenue?clinic_id=${id}&months=${Math.max(1, Math.trunc(months))}`,
    { cache: "no-store" },
  );
}

export async function fetchSuperAdminDashboard() {
  return apiRequest<{
    stats: {
      total_clinics: number;
      active_clinics: number;
      active_staff: number;
      active_patients: number;
      treatment_revenue: number;
      medicine_revenue: number;
    };
  }>("/dashboard/super-admin");
}
