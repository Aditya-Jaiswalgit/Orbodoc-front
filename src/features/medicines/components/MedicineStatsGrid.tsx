import {
  AlertTriangle,
  IndianRupee,
  Package,
  Pill,
} from "lucide-react";
import {
  Card,
  CardContent,
} from "@/components/ui/card";
import type {
  MedicineInventoryStats,
  MedicinePaginationState,
} from "@/features/medicines/types";
import { InlineLoadingState } from "@/components/loading/BrandedLoaders";

type MedicineStatsGridProps = {
  loading: boolean;
  pagination: MedicinePaginationState;
  stats: MedicineInventoryStats;
};

const StatLoader = () => (
  <div className="flex h-16 items-center justify-center">
    <InlineLoadingState label="Loading..." />
  </div>
);

export function MedicineStatsGrid({
  loading,
  pagination,
  stats,
}: MedicineStatsGridProps) {
  const cards = [
    {
      icon: Pill,
      label: "Total Medicines",
      value: pagination.totalItems,
      wrapperClass: "bg-primary/10",
      iconClass: "text-primary",
    },
    {
      icon: Package,
      label: "In Stock",
      value: stats.inStockCount,
      wrapperClass: "bg-green-100 dark:bg-green-900/30",
      iconClass: "text-green-600",
    },
    {
      icon: AlertTriangle,
      label: "Low Stock",
      value: stats.lowStockCount,
      wrapperClass: "bg-amber-100 dark:bg-amber-900/30",
      iconClass: "text-amber-600",
    },
  ];

  return (
    <div className="grid min-w-0 grid-cols-1 gap-3 min-[480px]:grid-cols-2 lg:gap-4 xl:grid-cols-4">
      {cards.map(({ icon: Icon, iconClass, label, value, wrapperClass }) => (
        <Card key={label} className="min-w-0">
          <CardContent className="p-4">
            {loading ? (
              <StatLoader />
            ) : (
              <div className="flex min-w-0 items-center gap-3">
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-lg ${wrapperClass}`}
                >
                  <Icon className={`h-5 w-5 ${iconClass}`} />
                </div>
                <div className="min-w-0">
                  <p className="break-words text-xl font-bold sm:text-2xl">{value}</p>
                  <p className="break-words text-xs text-muted-foreground">{label}</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      ))}

      <Card className="min-w-0">
        <CardContent className="p-4">
          {loading ? (
            <StatLoader />
          ) : (
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-100 dark:bg-blue-900/30">
                <IndianRupee className="h-5 w-5 text-blue-600" />
              </div>
              <div className="min-w-0 flex-1">
                <p
                  className="max-w-full break-all text-lg font-bold leading-tight sm:text-2xl"
                  title={`₹${stats.totalValue.toFixed(2)}`}
                >
                  ₹{stats.totalValue.toFixed(2)}
                </p>
                <p className="text-xs text-muted-foreground">Stock Value</p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
