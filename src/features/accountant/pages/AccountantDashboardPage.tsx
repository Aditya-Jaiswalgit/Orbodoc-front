import { useEffect, useState } from "react";
import { StatCard } from "@/components/dashboard/StatCard";
import {
  buildDashboardPath,
  getMonthToDateRange,
  getTodayDateKey,
  getWeekToDateRange,
} from "@/features/dashboard/utils/dashboardLinks";
import { IndianRupee, TrendingUp, FileText, AlertCircle } from "lucide-react";
import { fetchRoleDashboard } from "@/features/dashboard/services/dashboardApi";
import {
  MetricBarChartCard,
  MetricDonutChartCard,
} from "@/features/dashboard/components/DashboardCharts";
import { PageLoadingState } from "@/components/loading/BrandedLoaders";

interface AccountantData {
  today_revenue: number;
  week_revenue: number;
  month_revenue: number;
  bills_generated: number;
  pending_payments: number;
  revenue_breakdown: {
    treatment: number;
    medicine: number;
  };
}

const toSafeNumber = (value: unknown): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const normalizeAccountantData = (
  dashboard: Partial<AccountantData> | null | undefined,
): AccountantData => ({
  today_revenue: toSafeNumber(dashboard?.today_revenue),
  week_revenue: toSafeNumber(dashboard?.week_revenue),
  month_revenue: toSafeNumber(dashboard?.month_revenue),
  bills_generated: toSafeNumber(dashboard?.bills_generated),
  pending_payments: toSafeNumber(dashboard?.pending_payments),
  revenue_breakdown: {
    treatment: toSafeNumber(dashboard?.revenue_breakdown?.treatment),
    medicine: toSafeNumber(dashboard?.revenue_breakdown?.medicine),
  },
});

export function AccountantDashboard() {
  const [data, setData] = useState<AccountantData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const dashboard =
          await fetchRoleDashboard<AccountantData>("accountant");
        setData(normalizeAccountantData(dashboard));
      } catch (error) {
        console.error("Error fetching accountant data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  if (loading) {
    return <PageLoadingState label="Loading accounts dashboard..." />;
  }

  if (!data) {
    return (
      <div className="text-center p-8 text-muted-foreground">
        No data available
      </div>
    );
  }

  const treatmentRevenue = data.revenue_breakdown.treatment;
  const medicineRevenue = data.revenue_breakdown.medicine;
  const totalBreakdownRevenue = treatmentRevenue + medicineRevenue;
  const treatmentPercent =
    totalBreakdownRevenue > 0
      ? (treatmentRevenue / totalBreakdownRevenue) * 100
      : 0;
  const medicinePercent =
    totalBreakdownRevenue > 0
      ? (medicineRevenue / totalBreakdownRevenue) * 100
      : 0;

  const revenueData = [
    { name: "Today", value: data.today_revenue },
    { name: "Week", value: data.week_revenue },
    { name: "Month", value: data.month_revenue },
  ];

  const billingMixData = [
    { name: "Treatment", value: treatmentRevenue },
    { name: "Medicine", value: medicineRevenue },
    { name: "Pending", value: data.pending_payments },
  ];

  return (
    <div className="space-y-6">
      {/* Stats Grid */}
      <div className="dashboard-kpi-grid grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Today's Revenue"
          value={`₹${data.today_revenue}`}
          icon={<IndianRupee className="w-6 h-6" />}
          iconClassName="bg-primary/10 text-primary"
          to={buildDashboardPath("/billing/treatment", { date: getTodayDateKey() })}
        />
        <StatCard
          title="Week Revenue"
          value={`₹${data.week_revenue}`}
          icon={<TrendingUp className="w-6 h-6" />}
          iconClassName="bg-success/10 text-success"
          to={buildDashboardPath("/billing/treatment", getWeekToDateRange())}
        />
        <StatCard
          title="Month Revenue"
          value={`₹${data.month_revenue}`}
          icon={<IndianRupee className="w-6 h-6" />}
          iconClassName="bg-warning/10 text-warning"
          to={buildDashboardPath("/billing/treatment", getMonthToDateRange())}
        />
        <StatCard
          title="Pending Payments"
          value={data.pending_payments.toString()}
          icon={<AlertCircle className="w-6 h-6" />}
          iconClassName="bg-accent text-accent-foreground"
          to={buildDashboardPath("/billing/treatment", { status: "pending" })}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <MetricBarChartCard title="Revenue Trend" data={revenueData} />
        <MetricDonutChartCard
          title="Revenue & Pending Mix"
          data={billingMixData}
        />
      </div>

      {/* Revenue Overview */}
      <div className="card-elevated p-6">
        <h2 className="text-lg font-semibold text-foreground mb-4">
          Revenue Overview
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="text-center p-4 bg-secondary/50 rounded-lg">
            <p className="text-2xl font-bold text-foreground">
              ₹{data.today_revenue}
            </p>
            <p className="text-sm text-muted-foreground mt-1">Today</p>
          </div>
          <div className="text-center p-4 bg-secondary/50 rounded-lg">
            <p className="text-2xl font-bold text-foreground">
              ₹{data.week_revenue}
            </p>
            <p className="text-sm text-muted-foreground mt-1">This Week</p>
          </div>
          <div className="text-center p-4 bg-secondary/50 rounded-lg">
            <p className="text-2xl font-bold text-foreground">
              ₹{data.month_revenue}
            </p>
            <p className="text-sm text-muted-foreground mt-1">This Month</p>
          </div>
        </div>
      </div>

      {/* Revenue Breakdown & Bills */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Revenue Breakdown */}
        <div className="card-elevated p-6">
          <h3 className="text-lg font-semibold text-foreground mb-4">
            Revenue Breakdown
          </h3>
          <div className="space-y-4">
            <div className="p-4 bg-secondary/50 rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-muted-foreground">
                  Treatment Revenue
                </span>
                <span className="font-semibold text-foreground">
                  ₹{treatmentRevenue}
                </span>
              </div>
              <div className="h-2 bg-secondary rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary rounded-full"
                  style={{
                    width: `${treatmentPercent}%`,
                  }}
                />
              </div>
            </div>
            <div className="p-4 bg-secondary/50 rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-muted-foreground">
                  Medicine Revenue
                </span>
                <span className="font-semibold text-foreground">
                  ₹{medicineRevenue}
                </span>
              </div>
              <div className="h-2 bg-secondary rounded-full overflow-hidden">
                <div
                  className="h-full bg-success rounded-full"
                  style={{
                    width: `${medicinePercent}%`,
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Bills Status */}
        <div className="card-elevated p-6">
          <h3 className="text-lg font-semibold text-foreground mb-4">
            Bills Status
          </h3>
          <div className="space-y-4">
            <div className="p-4 bg-secondary/50 rounded-lg">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">
                    Bills Generated
                  </p>
                  <p className="text-3xl font-bold text-foreground mt-1">
                    {data.bills_generated}
                  </p>
                </div>
                <FileText className="w-12 h-12 text-primary/20" />
              </div>
            </div>
            <div className="p-4 bg-secondary/50 rounded-lg">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">
                    Pending Payments
                  </p>
                  <p className="text-3xl font-bold text-warning mt-1">
                    {data.pending_payments}
                  </p>
                </div>
                <AlertCircle className="w-12 h-12 text-warning/20" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
