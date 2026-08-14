import { useEffect, useState } from "react";
import { StatCard } from "@/components/dashboard/StatCard";
import {
  ArrowUpRight,
  Users,
  Calendar,
  CalendarCheck,
  CalendarX,
  IndianRupee,
  Pill,
  TestTube,
  WalletCards,
} from "lucide-react";
import { Link } from "react-router-dom";
import {
  fetchClinicAdminDashboard,
  fetchDashboardAppointmentChart,
  fetchDashboardRevenue,
  type DashboardAppointmentChartRow,
  type DashboardRevenueRow,
} from "@/features/dashboard/services/dashboardApi";
import {
  AppointmentStatusBarChartCard,
  MetricDonutChartCard,
} from "@/features/dashboard/components/DashboardCharts";
import { useAuth } from "@/contexts/AuthContext";
import { PageLoadingState } from "@/components/loading/BrandedLoaders";
import { fetchProviderWalletSummary } from "@/features/provider-wallet/services/providerWalletApi";
import {
  buildDashboardPath,
  getMonthToDateRange,
} from "@/features/dashboard/utils/dashboardLinks";

interface ClinicAdminData {
  appointments_today: number;
  completed_today: number;
  cancelled_today: number;
  treatment_revenue_today: number;
  medicine_revenue_today: number;
  total_active_patients: number;
  low_stock_medicines: number;
  pending_lab_tests: number;
}

interface MonthlyClinicData {
  appointments: number;
  completed: number;
  cancelled: number;
  revenue: number;
  dailyStatuses: Array<{
    name: string;
    approved: number;
    completed: number;
    cancelled: number;
  }>;
  revenueMix: Array<{ name: string; value: number; fill: string }>;
}

const toSafeNumber = (value: unknown): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value || 0));

const normalizeClinicAdminData = (
  stats: Partial<ClinicAdminData> | null | undefined,
): ClinicAdminData => ({
  appointments_today: toSafeNumber(stats?.appointments_today),
  completed_today: toSafeNumber(stats?.completed_today),
  cancelled_today: toSafeNumber(stats?.cancelled_today),
  treatment_revenue_today: toSafeNumber(stats?.treatment_revenue_today),
  medicine_revenue_today: toSafeNumber(stats?.medicine_revenue_today),
  total_active_patients: toSafeNumber(stats?.total_active_patients),
  low_stock_medicines: toSafeNumber(stats?.low_stock_medicines),
  pending_lab_tests: toSafeNumber(stats?.pending_lab_tests),
});

const getDateKey = (value: string) => String(value || "").slice(0, 10);

const buildMonthlyData = (
  appointmentRows: DashboardAppointmentChartRow[],
  revenueRows: DashboardRevenueRow[],
  now: Date,
): MonthlyClinicData => {
  const year = now.getFullYear();
  const month = now.getMonth();
  const todayKey = [
    year,
    String(month + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");
  const monthKey = todayKey.slice(0, 7);
  const dailyStatusTotals = new Map<
    string,
    { approved: number; completed: number; cancelled: number }
  >();
  let appointments = 0;
  let completed = 0;
  let cancelled = 0;

  appointmentRows.forEach((row) => {
    const dateKey = getDateKey(row.appointment_date);
    if (!dateKey.startsWith(monthKey)) return;

    const count = toSafeNumber(row.count);
    const status = String(row.status || "").trim().toLowerCase();
    appointments += count;

    const dateStatuses = dailyStatusTotals.get(dateKey) || {
      approved: 0,
      completed: 0,
      cancelled: 0,
    };

    if (status === "approved") dateStatuses.approved += count;

    if (status === "completed" || status === "complete") {
      completed += count;
      dateStatuses.completed += count;
    }
    if (status === "cancel" || status === "cancelled" || status === "canceled") {
      cancelled += count;
      dateStatuses.cancelled += count;
    }

    dailyStatusTotals.set(dateKey, dateStatuses);
  });

  const currentRevenueRows = revenueRows.filter(
    (row) => String(row.month || "").slice(0, 7) === monthKey,
  );
  const treatmentRevenue = currentRevenueRows
    .filter((row) => String(row.type).toLowerCase() === "treatment")
    .reduce((sum, row) => sum + toSafeNumber(row.revenue), 0);
  const medicineRevenue = currentRevenueRows
    .filter((row) => String(row.type).toLowerCase() === "medicine")
    .reduce((sum, row) => sum + toSafeNumber(row.revenue), 0);

  return {
    appointments,
    completed,
    cancelled,
    revenue: treatmentRevenue + medicineRevenue,
    dailyStatuses: Array.from(dailyStatusTotals.entries()).map(([date, statuses]) => ({
      name: new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short" }).format(
        new Date(`${date}T00:00:00`),
      ),
      ...statuses,
    })),
    revenueMix: [
      { name: "Treatment", value: treatmentRevenue, fill: "hsl(var(--primary))" },
      { name: "Medicine", value: medicineRevenue, fill: "hsl(var(--success))" },
    ],
  };
};

export function ClinicAdminDashboard() {
  const { user, activeClinicId } = useAuth();
  const [data, setData] = useState<ClinicAdminData | null>(null);
  const [monthlyData, setMonthlyData] = useState<MonthlyClinicData | null>(null);
  const [walletBalance, setWalletBalance] = useState(0);
  const [loading, setLoading] = useState(true);
  const clinicId =
    String(
      activeClinicId ??
        (user as { activeClinicId?: string | number | null } | null)?.activeClinicId ??
        (user as { clinicId?: string | number | null } | null)?.clinicId ??
        "1",
    ).trim() || "1";

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const now = new Date();
        const [dashboard, wallet, appointmentChart, revenueSummary] = await Promise.all([
          fetchClinicAdminDashboard(clinicId),
          fetchProviderWalletSummary({ clinicId }),
          fetchDashboardAppointmentChart(clinicId),
          fetchDashboardRevenue(clinicId, 1),
        ]);
        setData(normalizeClinicAdminData(dashboard?.stats));
        setWalletBalance(Number(wallet?.available_balance || 0));
        setMonthlyData(
          buildMonthlyData(
            appointmentChart?.appointmentStats || [],
            revenueSummary?.revenue || [],
            now,
          ),
        );
      } catch (error) {
        console.error("Error fetching clinic admin data:", error);
      } finally {
        setLoading(false);
      }
    };

    void fetchData();
  }, [activeClinicId, user]);

  if (loading && (!data || !monthlyData)) {
    return <PageLoadingState label="Loading clinic dashboard..." />;
  }

  if (!data || !monthlyData) {
    return (
      <div className="text-center p-8 text-muted-foreground">
        No data available
      </div>
    );
  }

  const monthLabel = new Intl.DateTimeFormat("en-IN", {
    month: "long",
    year: "numeric",
  }).format(new Date());
  const monthToDateRange = getMonthToDateRange();

  const operationLinks = [
    {
      label: "Active Patients",
      value: data.total_active_patients,
      to: buildDashboardPath("/patients", { clinic_id: clinicId, status: "active" }),
      icon: Users,
      iconClassName: "text-primary bg-primary/10",
    },
    {
      label: "Low Stock Medicines",
      value: data.low_stock_medicines,
      to: buildDashboardPath("/medicines", { clinic_id: clinicId, stock: "low" }),
      icon: Pill,
      iconClassName: "text-success bg-success/10",
    },
    {
      label: "Pending Lab Tests",
      value: data.pending_lab_tests,
      to: buildDashboardPath("/lab/tests", { clinic_id: clinicId, status: "pending" }),
      icon: TestTube,
      iconClassName: "text-warning bg-warning/10",
    },
    {
      label: "Wallet Overview",
      value: formatCurrency(walletBalance),
      to: buildDashboardPath("/wallet", { clinic_id: clinicId, view: "overview" }),
      icon: WalletCards,
      iconClassName: "text-cyan-700 bg-cyan-500/10",
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-foreground">Monthly Performance</h2>
        <p className="mt-1 text-sm text-muted-foreground">Month-to-date results for {monthLabel}</p>
      </div>
      <div className="dashboard-kpi-grid grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Appointments This Month"
          value={monthlyData.appointments.toString()}
          icon={<Calendar className="w-6 h-6" />}
          iconClassName="bg-cyan-500/10 text-cyan-700"
          to={buildDashboardPath("/appointments", monthToDateRange)}
        />
        <StatCard
          title="Completed This Month"
          value={monthlyData.completed.toString()}
          icon={<CalendarCheck className="w-6 h-6" />}
          iconClassName="bg-success/10 text-success"
          to={buildDashboardPath("/appointments", {
            ...monthToDateRange,
            status: "complete",
          })}
        />
        <StatCard
          title="Cancelled This Month"
          value={monthlyData.cancelled.toString()}
          icon={<CalendarX className="w-6 h-6" />}
          iconClassName="bg-destructive/10 text-destructive"
          to={buildDashboardPath("/appointments", {
            ...monthToDateRange,
            status: "cancel",
          })}
        />
        <StatCard
          title="Revenue This Month"
          value={formatCurrency(monthlyData.revenue)}
          icon={<IndianRupee className="w-6 h-6" />}
          iconClassName="bg-violet-500/10 text-violet-600"
          to={buildDashboardPath("/billing/treatment", {
            ...monthToDateRange,
          })}
        />
      </div>

      <div className="card-elevated p-6">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-foreground">Operations Overview</h2>
            <p className="mt-1 text-sm text-muted-foreground">Live clinic status and quick access.</p>
          </div>
          <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">Quick access</span>
        </div>
        <div className="dashboard-operation-grid grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {operationLinks.map((item, index) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.label}
                to={item.to}
                state={{ fromDashboard: true }}
                className="dashboard-operation-tile group relative overflow-hidden rounded-xl border border-transparent bg-secondary/50 p-4 text-center outline-none transition-all focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                style={{ animationDelay: `${index * 70}ms` }}
                aria-label={`Open ${item.label}`}
              >
                <span className="absolute right-2 top-2 opacity-0 transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100">
                  <ArrowUpRight className="h-4 w-4 text-primary" />
                </span>
                <span className={`mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-xl transition-transform duration-300 group-hover:-rotate-3 group-hover:scale-110 ${item.iconClassName}`}>
                  <Icon className="h-6 w-6" />
                </span>
                <p className="text-2xl font-bold text-foreground">{item.value}</p>
                <p className="text-sm text-muted-foreground">{item.label}</p>
              </Link>
            );
          })}
        </div>
      </div>

      <div className="dashboard-chart-grid grid min-w-0 grid-cols-1 gap-6 xl:grid-cols-2">
        <AppointmentStatusBarChartCard
          title="Daily Appointment Status This Month"
          data={monthlyData.dailyStatuses}
        />
        <MetricDonutChartCard
          title="Monthly Revenue Mix"
          data={monthlyData.revenueMix}
        />
      </div>
    </div>
  );
}
