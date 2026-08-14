import { useEffect, useState } from "react";
import { StatCard } from "@/components/dashboard/StatCard";
import {
  buildDashboardPath,
  getMonthToDateRange,
  getTodayDateKey,
  getWeekToDateRange,
} from "@/features/dashboard/utils/dashboardLinks";
import { IndianRupee, Package, TrendingUp, ShoppingCart } from "lucide-react";
import { fetchRoleDashboard } from "@/features/dashboard/services/dashboardApi";
import {
  MetricBarChartCard,
  MetricDonutChartCard,
} from "@/features/dashboard/components/DashboardCharts";
import { PageLoadingState } from "@/components/loading/BrandedLoaders";

interface PharmacistData {
  today_revenue: number;
  week_revenue: number;
  month_revenue: number;
  low_stock_count: number;
  total_medicines: number;
  recent_sales: Array<{
    name: string;
    total_sold: string;
  }>;
}

const toSafeNumber = (value: unknown): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const normalizePharmaData = (
  stats: Partial<PharmacistData> | null | undefined,
): PharmacistData => ({
  today_revenue: toSafeNumber(stats?.today_revenue),
  week_revenue: toSafeNumber(stats?.week_revenue),
  month_revenue: toSafeNumber(stats?.month_revenue),
  low_stock_count: toSafeNumber(stats?.low_stock_count),
  total_medicines: toSafeNumber(stats?.total_medicines),
  recent_sales: Array.isArray(stats?.recent_sales) ? stats.recent_sales : [],
});

export function PharmacistDashboard() {
  const [data, setData] = useState<PharmacistData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const dashboard =
          await fetchRoleDashboard<PharmacistData>("pharmacist");
        setData(normalizePharmaData(dashboard));
      } catch (error) {
        console.error("Error fetching pharmacist data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  if (loading) {
    return <PageLoadingState label="Loading pharmacy dashboard..." />;
  }

  if (!data) {
    return (
      <div className="text-center p-8 text-muted-foreground">
        No data available
      </div>
    );
  }

  const revenueData = [
    { name: "Today", value: Number(data.today_revenue) || 0 },
    { name: "Week", value: Number(data.week_revenue) || 0 },
    { name: "Month", value: Number(data.month_revenue) || 0 },
  ];

  const stockMixData = [
    { name: "Low Stock", value: data.low_stock_count ?? 0 },
    {
      name: "In Stock",
      value: Math.max(
        (data.total_medicines ?? 0) - (data.low_stock_count ?? 0),
        0,
      ),
    },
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
          to={buildDashboardPath("/billing/medicine", { date: getTodayDateKey() })}
        />
        <StatCard
          title="Week Revenue"
          value={`₹${data.week_revenue}`}
          icon={<TrendingUp className="w-6 h-6" />}
          iconClassName="bg-success/10 text-success"
          to={buildDashboardPath("/billing/medicine", getWeekToDateRange())}
        />
        <StatCard
          title="Month Revenue"
          value={`₹${data.month_revenue}`}
          icon={<IndianRupee className="w-6 h-6" />}
          iconClassName="bg-warning/10 text-warning"
          to={buildDashboardPath("/billing/medicine", getMonthToDateRange())}
        />
        <StatCard
          title="Total Medicines"
          value={String(data.total_medicines ?? 0)}
          icon={<Package className="w-6 h-6" />}
          iconClassName="bg-accent text-accent-foreground"
          to={buildDashboardPath("/medicines", { stock: "all" })}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <MetricBarChartCard title="Revenue Trend" data={revenueData} />
        <MetricDonutChartCard title="Inventory Health" data={stockMixData} />
      </div>

      {/* Inventory Status */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="card-elevated p-6">
          <h2 className="text-lg font-semibold text-foreground mb-4">
            Inventory Status
          </h2>
          <div className="space-y-4">
            <div className="p-4 bg-secondary/50 rounded-lg">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">
                    Low Stock Items
                  </p>
                  <p className="text-3xl font-bold text-warning mt-1">
                    {data.low_stock_count ?? 0}
                  </p>
                </div>
                <Package className="w-12 h-12 text-warning/20" />
              </div>
            </div>
            <div className="p-4 bg-secondary/50 rounded-lg">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">
                    Total Medicines
                  </p>
                  <p className="text-3xl font-bold text-foreground mt-1">
                    {data.total_medicines ?? 0}
                  </p>
                </div>
                <Package className="w-12 h-12 text-primary/20" />
              </div>
            </div>
          </div>
        </div>

        {/* Recent Sales */}
        <div className="card-elevated p-6">
          <h2 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
            <ShoppingCart className="w-5 h-5 text-success" />
            Recent Sales
          </h2>
          <div className="space-y-3">
            {(data.recent_sales ?? []).length > 0 ? (
              (data.recent_sales ?? []).map((sale, index) => (
                <div
                  key={index}
                  className="p-3 bg-secondary/50 rounded-lg flex items-center justify-between"
                >
                  <span className="text-sm text-foreground">{sale.name}</span>
                  <span className="text-sm font-semibold text-muted-foreground">
                    {sale.total_sold} sold
                  </span>
                </div>
              ))
            ) : (
              <p className="text-center text-muted-foreground py-8">
                No recent sales
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Revenue Breakdown */}
      <div className="card-elevated p-6">
        <h3 className="text-lg font-semibold text-foreground mb-4">
          Revenue Overview
        </h3>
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
    </div>
  );
}
