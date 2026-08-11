import { useEffect, useState } from "react";
import { StatCard } from "@/components/dashboard/StatCard";
import {
  ArrowUpRight,
  Users,
  Stethoscope,
  Calendar,
  UserCog,
  Pill,
  TestTube,
  WalletCards,
} from "lucide-react";
import { Link } from "react-router-dom";
import { fetchClinicAdminDashboard } from "@/features/dashboard/services/dashboardApi";
import {
  MetricBarChartCard,
  MetricDonutChartCard,
} from "@/features/dashboard/components/DashboardCharts";
import { useAuth } from "@/contexts/AuthContext";
import { PageLoadingState } from "@/components/loading/BrandedLoaders";
import { fetchProviderWalletSummary } from "@/features/provider-wallet/services/providerWalletApi";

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

export function ClinicAdminDashboard() {
  const { user, activeClinicId } = useAuth();
  const [data, setData] = useState<ClinicAdminData | null>(null);
  const [walletBalance, setWalletBalance] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const clinicId =
          String(
            activeClinicId ??
              (user as { activeClinicId?: string | number | null } | null)?.activeClinicId ??
              (user as { clinicId?: string | number | null } | null)?.clinicId ??
              "1",
          ).trim() || "1";

        const [dashboard, wallet] = await Promise.all([
          fetchClinicAdminDashboard(clinicId),
          fetchProviderWalletSummary(),
        ]);
        setData(normalizeClinicAdminData(dashboard?.stats));
        setWalletBalance(Number(wallet?.available_balance || 0));
      } catch (error) {
        console.error("Error fetching clinic admin data:", error);
      } finally {
        setLoading(false);
      }
    };

    void fetchData();
  }, [activeClinicId, user]);

  if (loading && !data) {
    return <PageLoadingState label="Loading clinic dashboard..." />;
  }

  if (!data) {
    return (
      <div className="text-center p-8 text-muted-foreground">
        No data available
      </div>
    );
  }

  const totalRevenueToday =
    Number(data.treatment_revenue_today || 0) +
    Number(data.medicine_revenue_today || 0);

  const keyMetricsData = [
    { name: "Appointments", value: data.appointments_today },
    { name: "Completed", value: data.completed_today },
    { name: "Cancelled", value: data.cancelled_today },
    { name: "Revenue", value: totalRevenueToday },
  ];

  const operationsMixData = [
    { name: "Active Patients", value: data.total_active_patients },
    { name: "Low Stock Meds", value: data.low_stock_medicines },
    { name: "Pending Lab", value: data.pending_lab_tests },
    { name: "Completed", value: data.completed_today },
  ];

  const operationLinks = [
    {
      label: "Completed Today",
      value: data.completed_today,
      to: "/appointments",
      icon: UserCog,
      iconClassName: "text-primary bg-primary/10",
    },
    {
      label: "Low Stock Medicines",
      value: data.low_stock_medicines,
      to: "/medicines",
      icon: Pill,
      iconClassName: "text-success bg-success/10",
    },
    {
      label: "Pending Lab Tests",
      value: data.pending_lab_tests,
      to: "/lab/tests",
      icon: TestTube,
      iconClassName: "text-warning bg-warning/10",
    },
    {
      label: "Wallet Overview",
      value: formatCurrency(walletBalance),
      to: "/wallet",
      icon: WalletCards,
      iconClassName: "text-cyan-700 bg-cyan-500/10",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="dashboard-kpi-grid grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Active Patients"
          value={data.total_active_patients.toString()}
          icon={<Users className="w-6 h-6" />}
          iconClassName="bg-primary/10 text-primary"
          to="/patients"
        />
        <StatCard
          title="Today's Appointments"
          value={data.appointments_today.toString()}
          icon={<Stethoscope className="w-6 h-6" />}
          iconClassName="bg-success/10 text-success"
          to="/appointments"
        />
        <StatCard
          title="Pending Lab Tests"
          value={data.pending_lab_tests.toString()}
          icon={<Calendar className="w-6 h-6" />}
          iconClassName="bg-warning/10 text-warning"
          to="/lab/tests"
        />
        <StatCard
          title="Wallet Balance"
          value={formatCurrency(walletBalance)}
          icon={<WalletCards className="w-6 h-6" />}
          iconClassName="bg-cyan-500/10 text-cyan-700"
          to="/wallet"
        />
      </div>

      <div className="card-elevated p-6">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-foreground">Operations Overview</h2>
            <p className="mt-1 text-sm text-muted-foreground">Select any tile to manage that workflow.</p>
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
        <MetricBarChartCard title="Operational Metrics" data={keyMetricsData} />
        <MetricDonutChartCard title="Operations Mix" data={operationsMixData} />
      </div>
    </div>
  );
}
