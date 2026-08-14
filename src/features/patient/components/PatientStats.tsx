import { Card, CardContent } from "@/components/ui/card";
import { Activity, Calendar, UserPlus, Users } from "lucide-react";

interface PatientStatsProps {
  totalPatients: number;
  activeCount: number;
  inactiveCount: number;
  todayVisitsCount: number;
  thisWeekCount: number;
}

const stats = [
  ["total", "Total Patients", Users, "bg-primary/10", "text-primary"],
  ["active", "Active", Activity, "bg-success/10", "text-success"],
  ["today", "Today's Patient Registration", Calendar, "bg-primary/10", "text-primary"],
  ["week", "New This Week", UserPlus, "bg-warning/10", "text-warning"],
] as const;

export const PatientStats = ({
  totalPatients,
  activeCount,
  inactiveCount,
  todayVisitsCount,
  thisWeekCount,
}: PatientStatsProps) => {
  const values = { total: totalPatients, active: activeCount, today: todayVisitsCount, week: thisWeekCount };

  return (
    <div className="grid grid-cols-2 gap-2 sm:gap-4 lg:grid-cols-4">
      {stats.map(([key, label, Icon, bgClassName, iconClassName]) => (
        <Card key={key}>
          <CardContent className="p-3 sm:p-4">
            <div className="flex min-w-0 items-center gap-2 sm:gap-3">
              <div className={`h-9 w-9 shrink-0 rounded-lg sm:h-10 sm:w-10 ${bgClassName} flex items-center justify-center`}>
                <Icon className={`w-5 h-5 ${iconClassName}`} />
              </div>
              {key === "active" ? (
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <div className="min-w-0">
                    <p className="text-xl font-bold text-success sm:text-2xl">{activeCount}</p>
                    <p className="text-[11px] text-muted-foreground sm:text-xs">Active</p>
                  </div>
                  <div className="min-w-0 border-l pl-3">
                    <p className="text-xl font-bold text-muted-foreground sm:text-2xl">{inactiveCount}</p>
                    <p className="text-[11px] text-muted-foreground sm:text-xs">Inactive</p>
                  </div>
                </div>
              ) : (
                <div className="min-w-0">
                  <p className="text-xl font-bold sm:text-2xl">{values[key]}</p>
                  <p className="truncate text-[11px] text-muted-foreground sm:text-xs">{label}</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};
