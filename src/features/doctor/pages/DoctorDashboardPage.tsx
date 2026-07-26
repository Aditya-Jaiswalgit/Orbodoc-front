import { useEffect, useState } from "react";
import { StatCard } from "@/components/dashboard/StatCard";
import { Calendar, Clock, AlertCircle, Activity } from "lucide-react";
import { fetchRoleDashboard } from "@/features/dashboard/services/dashboardApi";
import {
  MetricBarChartCard,
  MetricDonutChartCard,
} from "@/features/dashboard/components/DashboardCharts";
import { PageLoadingState } from "@/components/loading/BrandedLoaders";

interface DoctorData {
  today_appointments: number;
  upcoming_appointments: number;
  pending_requests: number;
  total_visits: number;
}

export function DoctorDashboard() {
  const [data, setData] = useState<DoctorData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const dashboard = await fetchRoleDashboard<DoctorData>("doctor");
        setData(dashboard);
      } catch (error) {
        console.error("Error fetching doctor data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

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
      {/* Stats Grid */}
      <div className="dashboard-kpi-grid grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Today's Appointments"
          value={String(data.today_appointments ?? 0)}
          icon={<Calendar className="w-6 h-6" />}
          iconClassName="bg-primary/10 text-primary"
          to="/appointments"
        />
        <StatCard
          title="Upcoming Appointments"
          value={String(data.upcoming_appointments ?? 0)}
          icon={<Clock className="w-6 h-6" />}
          iconClassName="bg-success/10 text-success"
          to="/appointments"
        />
        <StatCard
          title="Pending Requests"
          value={String(data.pending_requests ?? 0)}
          icon={<AlertCircle className="w-6 h-6" />}
          iconClassName="bg-warning/10 text-warning"
          to="/appointments"
        />
        <StatCard
          title="Total Visits"
          value={String(data.total_visits ?? 0)}
          icon={<Activity className="w-6 h-6" />}
          iconClassName="bg-accent text-accent-foreground"
          to="/appointments"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <MetricBarChartCard
          title="Appointments Snapshot"
          data={doctorFlowData}
        />
        <MetricDonutChartCard title="Workload Split" data={doctorMixData} />
      </div>

      {/* Quick Stats */}
      <div className="card-elevated p-6">
        <h2 className="text-lg font-semibold text-foreground mb-4">
          Quick Overview
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 bg-secondary/50 rounded-lg">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">
                  Appointments Today
                </p>
                <p className="text-3xl font-bold text-foreground mt-1">
                  {data.today_appointments}
                </p>
              </div>
              <Calendar className="w-12 h-12 text-primary/20" />
            </div>
          </div>
          <div className="p-4 bg-secondary/50 rounded-lg">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">
                  Pending Requests
                </p>
                <p className="text-3xl font-bold text-foreground mt-1">
                  {data.pending_requests}
                </p>
              </div>
              <AlertCircle className="w-12 h-12 text-warning/20" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
