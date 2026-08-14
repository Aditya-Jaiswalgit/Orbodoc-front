import { useEffect, useState } from "react";
import { StatCard } from "@/components/dashboard/StatCard";
import {
  buildDashboardPath,
  getTodayDateKey,
  getWeekToDateRange,
} from "@/features/dashboard/utils/dashboardLinks";
import { TestTube, Clock, CheckCircle, Upload } from "lucide-react";
import { fetchRoleDashboard } from "@/features/dashboard/services/dashboardApi";
import {
  MetricBarChartCard,
  MetricDonutChartCard,
} from "@/features/dashboard/components/DashboardCharts";
import { PageLoadingState } from "@/components/loading/BrandedLoaders";

interface LabTechnicianData {
  pending_tests: number;
  completed_today: number;
  completed_week: number;
  total_uploaded: number;
}

export function LabTechnicianDashboard() {
  const [data, setData] = useState<LabTechnicianData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const dashboard =
          await fetchRoleDashboard<LabTechnicianData>("lab-technician");
        setData(dashboard);
      } catch (error) {
        console.error("Error fetching lab technician data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  if (loading) {
    return <PageLoadingState label="Loading lab dashboard..." />;
  }

  if (!data) {
    return (
      <div className="text-center p-8 text-muted-foreground">
        No data available
      </div>
    );
  }

  const testProgressData = [
    { name: "Pending", value: data.pending_tests ?? 0 },
    { name: "Today Done", value: data.completed_today ?? 0 },
    { name: "Week Done", value: data.completed_week ?? 0 },
    { name: "Uploaded", value: data.total_uploaded ?? 0 },
  ];

  const completionMixData = [
    { name: "Pending", value: data.pending_tests ?? 0 },
    { name: "Completed", value: data.completed_week ?? 0 },
  ];

  return (
    <div className="space-y-6">
      {/* Stats Grid */}
      <div className="dashboard-kpi-grid grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Pending Tests"
          value={String(data.pending_tests ?? 0)}
          icon={<Clock className="w-6 h-6" />}
          iconClassName="bg-primary/10 text-primary"
          to={buildDashboardPath("/lab/tests", { status: "pending" })}
        />
        <StatCard
          title="Completed Today"
          value={String(data.completed_today ?? 0)}
          icon={<CheckCircle className="w-6 h-6" />}
          iconClassName="bg-success/10 text-success"
          to={buildDashboardPath("/lab/reports", {
            status: "completed",
            date: getTodayDateKey(),
          })}
        />
        <StatCard
          title="Completed This Week"
          value={String(data.completed_week ?? 0)}
          icon={<TestTube className="w-6 h-6" />}
          iconClassName="bg-warning/10 text-warning"
          to={buildDashboardPath("/lab/reports", {
            ...getWeekToDateRange(),
            status: "completed",
          })}
        />
        <StatCard
          title="Total Uploaded"
          value={String(data.total_uploaded ?? 0)}
          icon={<Upload className="w-6 h-6" />}
          iconClassName="bg-accent text-accent-foreground"
          to={buildDashboardPath("/lab/reports", { status: "uploaded" })}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <MetricBarChartCard title="Test Throughput" data={testProgressData} />
        <MetricDonutChartCard title="Completion Mix" data={completionMixData} />
      </div>

      {/* Work Overview */}
      <div className="card-elevated p-6">
        <h2 className="text-lg font-semibold text-foreground mb-4">
          Work Overview
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 bg-secondary/50 rounded-lg">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Pending Tests</p>
                <p className="text-3xl font-bold text-foreground mt-1">
                  {data.pending_tests}
                </p>
              </div>
              <Clock className="w-12 h-12 text-primary/20" />
            </div>
          </div>
          <div className="p-4 bg-secondary/50 rounded-lg">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Completed Today</p>
                <p className="text-3xl font-bold text-foreground mt-1">
                  {data.completed_today}
                </p>
              </div>
              <CheckCircle className="w-12 h-12 text-success/20" />
            </div>
          </div>
        </div>
      </div>

      {/* Performance */}
      <div className="card-elevated p-6">
        <h3 className="text-lg font-semibold text-foreground mb-4">
          Performance Metrics
        </h3>
        <div className="space-y-4">
          <div>
            <div className="flex items-center justify-between text-sm mb-1">
              <span className="text-muted-foreground">Completed Today</span>
              <span className="font-medium text-foreground">
                {data.completed_today} tests
              </span>
            </div>
            <div className="h-2 bg-secondary rounded-full overflow-hidden">
              <div
                className="h-full bg-success rounded-full"
                style={{ width: "70%" }}
              />
            </div>
          </div>
          <div>
            <div className="flex items-center justify-between text-sm mb-1">
              <span className="text-muted-foreground">Completed This Week</span>
              <span className="font-medium text-foreground">
                {data.completed_week} tests
              </span>
            </div>
            <div className="h-2 bg-secondary rounded-full overflow-hidden">
              <div
                className="h-full bg-primary rounded-full"
                style={{ width: "85%" }}
              />
            </div>
          </div>
          <div>
            <div className="flex items-center justify-between text-sm mb-1">
              <span className="text-muted-foreground">Reports Uploaded</span>
              <span className="font-medium text-foreground">
                {data.total_uploaded} reports
              </span>
            </div>
            <div className="h-2 bg-secondary rounded-full overflow-hidden">
              <div
                className="h-full bg-warning rounded-full"
                style={{ width: "60%" }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
