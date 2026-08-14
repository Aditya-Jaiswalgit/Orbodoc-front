import { useEffect, useState } from "react";
import { StatCard } from "@/components/dashboard/StatCard";
import {
  buildDashboardPath,
  getTodayDateKey,
  getUpcomingDateRange,
} from "@/features/dashboard/utils/dashboardLinks";
import { Calendar, Clock, AlertCircle, Activity, WalletCards } from "lucide-react";
import { fetchRoleDashboard } from "@/features/dashboard/services/dashboardApi";
import {
  MetricBarChartCard,
  MetricDonutChartCard,
} from "@/features/dashboard/components/DashboardCharts";
import { PageLoadingState } from "@/components/loading/BrandedLoaders";
import { useAuth } from "@/contexts/AuthContext";
import { fetchProviderWalletSummary } from "@/features/provider-wallet/services/providerWalletApi";

interface DoctorData {
  today_appointments: number;
  upcoming_appointments: number;
  pending_requests: number;
  total_visits: number;
}

export function DoctorDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState<DoctorData | null>(null);
  const [walletBalance, setWalletBalance] = useState(0);
  const [loading, setLoading] = useState(true);

  const isIndependentDoctor =
    String((user as { doctor_type?: string } | null)?.doctor_type || "")
      .trim()
      .toLowerCase() === "independent_doctor";

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [dashboard, wallet] = await Promise.all([
          fetchRoleDashboard<DoctorData>("doctor"),
          isIndependentDoctor ? fetchProviderWalletSummary() : Promise.resolve(null),
        ]);
        setData(dashboard);
        setWalletBalance(Number(wallet?.available_balance || 0));
      } catch (error) {
        console.error("Error fetching doctor data:", error);
      } finally {
        setLoading(false);
      }
    };

    void fetchData();
  }, [isIndependentDoctor]);

  if (loading) {
    return <PageLoadingState label="Loading doctor dashboard..." />;
  }

  if (!data) {
    return (
      <div className="text-center p-8 text-muted-foreground">
        No data available
      </div>
    );
  }

  const doctorFlowData = [
    { name: "Today", value: data.today_appointments ?? 0 },
    { name: "Upcoming", value: data.upcoming_appointments ?? 0 },
    { name: "Pending", value: data.pending_requests ?? 0 },
    { name: "Visits", value: data.total_visits ?? 0 },
  ];

  const doctorMixData = [
    { name: "Today", value: data.today_appointments ?? 0 },
    { name: "Pending", value: data.pending_requests ?? 0 },
    { name: "Upcoming", value: data.upcoming_appointments ?? 0 },
  ];

  return (
    <div className="space-y-6">
      <div className="dashboard-kpi-grid grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Today's Appointments"
          value={String(data.today_appointments ?? 0)}
          icon={<Calendar className="w-6 h-6" />}
          iconClassName="bg-primary/10 text-primary"
          to={buildDashboardPath("/appointments", { date: getTodayDateKey() })}
        />
        <StatCard
          title="Upcoming Appointments"
          value={String(data.upcoming_appointments ?? 0)}
          icon={<Clock className="w-6 h-6" />}
          iconClassName="bg-success/10 text-success"
          to={buildDashboardPath("/appointments", getUpcomingDateRange())}
        />
        <StatCard
          title="Pending Requests"
          value={String(data.pending_requests ?? 0)}
          icon={<AlertCircle className="w-6 h-6" />}
          iconClassName="bg-warning/10 text-warning"
          to={buildDashboardPath("/appointments", { status: "pending" })}
        />
        <StatCard
          title={isIndependentDoctor ? "Wallet Balance" : "Total Visits"}
          value={
            isIndependentDoctor
              ? new Intl.NumberFormat("en-IN", {
                  style: "currency",
                  currency: "INR",
                  maximumFractionDigits: 2,
                }).format(walletBalance)
              : String(data.total_visits ?? 0)
          }
          icon={
            isIndependentDoctor ? (
              <WalletCards className="w-6 h-6" />
            ) : (
              <Activity className="w-6 h-6" />
            )
          }
          iconClassName={
            isIndependentDoctor
              ? "bg-cyan-500/10 text-cyan-700"
              : "bg-accent text-accent-foreground"
          }
          to={
            isIndependentDoctor
              ? "/wallet"
              : buildDashboardPath("/appointments", { status: "complete" })
          }
        />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <MetricBarChartCard
          title="Appointments Snapshot"
          data={doctorFlowData}
        />
        <MetricDonutChartCard title="Workload Split" data={doctorMixData} />
      </div>

      <div className="card-elevated p-6">
        <h2 className="mb-4 text-lg font-semibold text-foreground">
          Quick Overview
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-lg bg-secondary/50 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">
                  Appointments Today
                </p>
                <p className="mt-1 text-3xl font-bold text-foreground">
                  {data.today_appointments}
                </p>
              </div>
              <Calendar className="h-12 w-12 text-primary/20" />
            </div>
          </div>
          <div className="rounded-lg bg-secondary/50 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">
                  {isIndependentDoctor ? "Available Wallet Balance" : "Pending Requests"}
                </p>
                <p className="mt-1 text-3xl font-bold text-foreground">
                  {isIndependentDoctor
                    ? new Intl.NumberFormat("en-IN", {
                        style: "currency",
                        currency: "INR",
                        maximumFractionDigits: 2,
                      }).format(walletBalance)
                    : data.pending_requests}
                </p>
              </div>
              {isIndependentDoctor ? (
                <WalletCards className="h-12 w-12 text-cyan-700/20" />
              ) : (
                <AlertCircle className="h-12 w-12 text-warning/20" />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
