import { useEffect, useState } from "react";
import { StatCard } from "@/components/dashboard/StatCard";
import {
  buildDashboardPath,
  getTodayDateKey,
  getUpcomingDateRange,
} from "@/features/dashboard/utils/dashboardLinks";
import { Users, Calendar, Clock, AlertCircle } from "lucide-react";
import { fetchRoleDashboard } from "@/features/dashboard/services/dashboardApi";
import {
  MetricBarChartCard,
  MetricDonutChartCard,
} from "@/features/dashboard/components/DashboardCharts";
import { PageLoadingState } from "@/components/loading/BrandedLoaders";

interface ReceptionistData {
  total_patients: number;
  today_appointments: number;
  upcoming_appointments: number;
  pending_approvals: number;
}

const toSafeNumber = (value: unknown): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const normalizeReceptionistData = (
  stats: Partial<ReceptionistData> | null | undefined,
): ReceptionistData => ({
  total_patients: toSafeNumber(stats?.total_patients),
  today_appointments: toSafeNumber(stats?.today_appointments),
  upcoming_appointments: toSafeNumber(stats?.upcoming_appointments),
  pending_approvals: toSafeNumber(stats?.pending_approvals),
});

export function ReceptionistDashboard() {
  const [data, setData] = useState<ReceptionistData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const dashboard =
          await fetchRoleDashboard<ReceptionistData>("receptionist");
        setData(normalizeReceptionistData(dashboard));
      } catch (error) {
        console.error("Error fetching receptionist data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  if (loading) {
    return <PageLoadingState label="Loading receptionist dashboard..." />;
  }

  if (!data) {
    return (
      <div className="text-center p-8 text-muted-foreground">
        No data available
      </div>
    );
  }

  const appointmentsData = [
    { name: "Today", value: data.today_appointments ?? 0 },
    { name: "Upcoming", value: data.upcoming_appointments ?? 0 },
    { name: "Approvals", value: data.pending_approvals ?? 0 },
    { name: "Patients", value: data.total_patients ?? 0 },
  ];

  const statusMixData = [
    { name: "Today", value: data.today_appointments ?? 0 },
    { name: "Upcoming", value: data.upcoming_appointments ?? 0 },
    { name: "Pending", value: data.pending_approvals ?? 0 },
  ];

  return (
    <div className="space-y-6">
      {/* Stats Grid */}
      <div className="dashboard-kpi-grid grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Patients"
          value={String(data.total_patients ?? 0)}
          icon={<Users className="w-6 h-6" />}
          iconClassName="bg-primary/10 text-primary"
          to={buildDashboardPath("/patients", { status: "all" })}
        />
        <StatCard
          title="Today's Appointments"
          value={String(data.today_appointments ?? 0)}
          icon={<Calendar className="w-6 h-6" />}
          iconClassName="bg-success/10 text-success"
          to={buildDashboardPath("/appointments", { date: getTodayDateKey() })}
        />
        <StatCard
          title="Upcoming"
          value={String(data.upcoming_appointments ?? 0)}
          icon={<Clock className="w-6 h-6" />}
          iconClassName="bg-warning/10 text-warning"
          to={buildDashboardPath("/appointments", getUpcomingDateRange())}
        />
        <StatCard
          title="Pending Approvals"
          value={String(data.pending_approvals ?? 0)}
          icon={<AlertCircle className="w-6 h-6" />}
          iconClassName="bg-accent text-accent-foreground"
          to={buildDashboardPath("/appointments", { status: "pending" })}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <MetricBarChartCard title="Desk Activity" data={appointmentsData} />
        <MetricDonutChartCard
          title="Appointment Status Mix"
          data={statusMixData}
        />
      </div>

      {/* Quick Overview */}
      <div className="card-elevated p-6">
        <h2 className="text-lg font-semibold text-foreground mb-4">
          Quick Overview
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 bg-secondary/50 rounded-lg">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">
                  Today's Schedule
                </p>
                <p className="text-3xl font-bold text-foreground mt-1">
                  {data.today_appointments ?? 0}
                </p>
              </div>
              <Calendar className="w-12 h-12 text-primary/20" />
            </div>
          </div>
          <div className="p-4 bg-secondary/50 rounded-lg">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">
                  Pending Approvals
                </p>
                <p className="text-3xl font-bold text-foreground mt-1">
                  {data.pending_approvals ?? 0}
                </p>
              </div>
              <AlertCircle className="w-12 h-12 text-warning/20" />
            </div>
          </div>
        </div>
      </div>

      {/* Appointment Status */}
      <div className="card-elevated p-6">
        <h3 className="text-lg font-semibold text-foreground mb-4">
          Appointment Status
        </h3>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Today's Appointments</span>
            <span className="font-semibold text-foreground">
              {data.today_appointments ?? 0}
            </span>
          </div>
          <div className="h-2 bg-secondary rounded-full overflow-hidden">
            <div
              className="h-full bg-success rounded-full"
              style={{ width: "70%" }}
            />
          </div>

          <div className="flex items-center justify-between mt-4">
            <span className="text-muted-foreground">Upcoming Appointments</span>
            <span className="font-semibold text-foreground">
              {data.upcoming_appointments}
            </span>
          </div>
          <div className="h-2 bg-secondary rounded-full overflow-hidden">
            <div
              className="h-full bg-primary rounded-full"
              style={{ width: "50%" }}
            />
          </div>

          <div className="flex items-center justify-between mt-4">
            <span className="text-muted-foreground">Pending Approvals</span>
            <span className="font-semibold text-foreground">
              {data.pending_approvals}
            </span>
          </div>
          <div className="h-2 bg-secondary rounded-full overflow-hidden">
            <div
              className="h-full bg-warning rounded-full"
              style={{ width: "30%" }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
