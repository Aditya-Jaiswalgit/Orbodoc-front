import { useEffect, useState } from "react";
import { StatCard } from "@/components/dashboard/StatCard";
import { buildDashboardPath } from "@/features/dashboard/utils/dashboardLinks";
import { Building2, Users, Activity, Wallet } from "lucide-react";
import { fetchSuperAdminDashboard } from "@/features/dashboard/services/dashboardApi";
import {
  MetricBarChartCard,
  MetricDonutChartCard,
} from "@/features/dashboard/components/DashboardCharts";
import { PageLoadingState } from "@/components/loading/BrandedLoaders";

interface SuperAdminData {
  total_clinics: number;
  active_clinics: number;
  active_staff: number;
  active_patients: number;
  treatment_revenue: number;
  medicine_revenue: number;
}

const toSafeNumber = (value: unknown): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const normalizeSuperAdminData = (
  stats: Partial<SuperAdminData> | null | undefined,
): SuperAdminData => ({
  total_clinics: toSafeNumber(stats?.total_clinics),
  active_clinics: toSafeNumber(stats?.active_clinics),
  active_staff: toSafeNumber(stats?.active_staff),
  active_patients: toSafeNumber(stats?.active_patients),
  treatment_revenue: toSafeNumber(stats?.treatment_revenue),
  medicine_revenue: toSafeNumber(stats?.medicine_revenue),
});

export function SuperAdminDashboard() {
  const [data, setData] = useState<SuperAdminData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const dashboard = await fetchSuperAdminDashboard();
        setData(normalizeSuperAdminData(dashboard?.stats));
      } catch (error) {
        console.error("Error fetching super admin data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  if (loading) {
    return <PageLoadingState label="Loading admin overview..." />;
  }

  if (!data) {
    return (
      <div className="text-center p-8 text-muted-foreground">
        No data available
      </div>
    );
  }

  const clinicStatusData = [
    { name: "Active Clinics", value: data.active_clinics ?? 0 },
    { name: "Total Clinics", value: data.total_clinics ?? 0 },
  ];

  const peopleMixData = [
    { name: "Staff", value: data.active_staff ?? 0 },
    { name: "Patients", value: data.active_patients ?? 0 },
  ];

  const revenueSplitData = [
    { name: "Treatment", value: Number(data.treatment_revenue) || 0 },
    { name: "Medicine", value: Number(data.medicine_revenue) || 0 },
  ];

  return (
    <div className="space-y-6">
      <div className="dashboard-kpi-grid grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Clinics"
          value={String(data.total_clinics ?? 0)}
          icon={<Building2 className="w-6 h-6" />}
          iconClassName="bg-primary/10 text-primary"
          to={buildDashboardPath("/clinics", { status: "all" })}
        />
        <StatCard
          title="Active Clinics"
          value={String(data.active_clinics ?? 0)}
          icon={<Building2 className="w-6 h-6" />}
          iconClassName="bg-success/10 text-success"
          to={buildDashboardPath("/clinics", { status: "active" })}
        />
        <StatCard
          title="Active Staff"
          value={String(data.active_staff ?? 0)}
          icon={<Users className="w-6 h-6" />}
          iconClassName="bg-warning/10 text-warning"
          to={buildDashboardPath("/admin/user-role-management/create-user", {
            status: "active",
          })}
        />
        <StatCard
          title="Active Patients"
          value={String(data.active_patients ?? 0)}
          icon={<Activity className="w-6 h-6" />}
          iconClassName="bg-accent text-accent-foreground"
          to={buildDashboardPath("/patients", { status: "active" })}
        />
      </div>

      <div className="grid min-w-0 grid-cols-1 gap-6 xl:grid-cols-2 2xl:grid-cols-3">
        <MetricBarChartCard title="Clinic Status" data={clinicStatusData} />
        <MetricDonutChartCard title="People Mix" data={peopleMixData} />
        <MetricDonutChartCard title="Revenue Split" data={revenueSplitData} />
      </div>

      <div className="card-elevated p-6">
        <h3 className="mb-4 text-lg font-semibold text-foreground">
          Revenue Overview
        </h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-lg bg-secondary/50 p-4">
            <div className="flex items-center gap-2 text-muted-foreground">
              <Wallet className="h-4 w-4" />
              <span>Treatment Revenue</span>
            </div>
            <p className="mt-2 text-2xl font-bold text-foreground">
              Rs. {Number(data.treatment_revenue || 0).toLocaleString()}
            </p>
          </div>
          <div className="rounded-lg bg-secondary/50 p-4">
            <div className="flex items-center gap-2 text-muted-foreground">
              <Wallet className="h-4 w-4" />
              <span>Medicine Revenue</span>
            </div>
            <p className="mt-2 text-2xl font-bold text-foreground">
              Rs. {Number(data.medicine_revenue || 0).toLocaleString()}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
