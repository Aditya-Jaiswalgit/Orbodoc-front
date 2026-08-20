import { useEffect, useState } from "react";
import { StatCard } from "@/components/dashboard/StatCard";
import {
  buildDashboardPath,
  getTodayDateKey,
  getWeekToDateRange,
} from "@/features/dashboard/utils/dashboardLinks";
import { TestTube, Clock, CheckCircle, IndianRupee } from "lucide-react";
import { MetricBarChartCard } from "@/features/dashboard/components/DashboardCharts";
import { PageLoadingState } from "@/components/loading/BrandedLoaders";
import { useAuth } from "@/contexts/AuthContext";
import { fetchLabTests, type LabTestRecord } from "@/features/lab/services/labApi";

type LabTrendPoint = {
  name: string;
  value: number;
  fill?: string;
};

interface LabTechnicianData {
  pending_tests: number;
  completed_today: number;
  completed_week: number;
  weekly_revenue: number;
  daily_completed: LabTrendPoint[];
  daily_revenue: LabTrendPoint[];
}

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value || 0));

export function LabTechnicianDashboard() {
  const { activeClinicId, user } = useAuth();
  const [data, setData] = useState<LabTechnicianData | null>(null);
  const [loading, setLoading] = useState(true);
  const clinicId = String(
    activeClinicId ?? user?.clinic_id ?? user?.clinicId ?? "",
  ).trim();

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [pendingResponse, completedFirstPage] = await Promise.all([
          fetchLabTests(undefined, clinicId || undefined, undefined, "pending", {
            limit: 1,
            page: 1,
          }),
          fetchLabTests(undefined, clinicId || undefined, undefined, "completed", {
            limit: 100,
            page: 1,
          }),
        ]);

        const completedPageCount = Math.max(
          1,
          Math.ceil(
            Number(completedFirstPage.total || 0) /
              Number(completedFirstPage.limit || 100),
          ),
        );
        const remainingCompletedPages =
          completedPageCount > 1
            ? await Promise.all(
                Array.from({ length: completedPageCount - 1 }, (_, index) =>
                  fetchLabTests(
                    undefined,
                    clinicId || undefined,
                    undefined,
                    "completed",
                    { limit: 100, page: index + 2 },
                  ),
                ),
              )
            : [];
        const completedTests = [
          ...(completedFirstPage.data || []),
          ...remainingCompletedPages.flatMap((page) => page.data || []),
        ];
        const today = getTodayDateKey();
        const weekRange = getWeekToDateRange();
        const completionDateKey = (test: LabTestRecord) =>
          String(
            test.report_uploaded_at || test.updated_at || test.created_at || "",
          ).slice(0, 10);

        const completedThisWeek = completedTests.filter((test) => {
          const dateKey = completionDateKey(test);
          return (
            Boolean(dateKey) &&
            dateKey >= weekRange.date_from &&
            dateKey <= weekRange.date_to
          );
        });
        const lastSevenDays = Array.from({ length: 7 }, (_, index) => {
          const date = new Date();
          date.setHours(0, 0, 0, 0);
          date.setDate(date.getDate() - (6 - index));
          const dateKey = [
            date.getFullYear(),
            String(date.getMonth() + 1).padStart(2, "0"),
            String(date.getDate()).padStart(2, "0"),
          ].join("-");
          return {
            dateKey,
            label: new Intl.DateTimeFormat("en-IN", {
              day: "numeric",
              month: "short",
            }).format(date),
          };
        });

        setData({
          pending_tests: Number(pendingResponse.total || 0),
          completed_today: completedTests.filter(
            (test) => completionDateKey(test) === today,
          ).length,
          completed_week: completedThisWeek.length,
          weekly_revenue: completedThisWeek.reduce(
            (total, test) => total + Number(test.price || 0),
            0,
          ),
          daily_completed: lastSevenDays.map(({ dateKey, label }) => ({
            name: label,
            value: completedTests.filter(
              (test) => completionDateKey(test) === dateKey,
            ).length,
            fill: "#14b8a6",
          })),
          daily_revenue: lastSevenDays.map(({ dateKey, label }) => ({
            name: label,
            value: completedTests
              .filter((test) => completionDateKey(test) === dateKey)
              .reduce((total, test) => total + Number(test.price || 0), 0),
            fill: "#0ea5e9",
          })),
        });
      } catch (error) {
        console.error("Error fetching lab technician data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [clinicId]);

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
          to={buildDashboardPath("/lab/tests", {
            status: "completed",
            date: getTodayDateKey(),
          })}
        />
        <StatCard
          title="Completed This Week"
          value={String(data.completed_week ?? 0)}
          icon={<TestTube className="w-6 h-6" />}
          iconClassName="bg-warning/10 text-warning"
          to={buildDashboardPath("/lab/tests", {
            ...getWeekToDateRange(),
            status: "completed",
          })}
        />
        <StatCard
          title="Weekly Revenue"
          value={formatCurrency(data.weekly_revenue ?? 0)}
          icon={<IndianRupee className="w-6 h-6" />}
          iconClassName="bg-accent text-accent-foreground"
          to={buildDashboardPath("/lab/tests", {
            ...getWeekToDateRange(),
            status: "completed",
          })}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <MetricBarChartCard
          title="Daily Completed Tests · Last 7 Days"
          data={data.daily_completed}
        />
        <MetricBarChartCard
          title="Daily Lab Revenue (₹) · Last 7 Days"
          data={data.daily_revenue}
        />
      </div>
    </div>
  );
}
