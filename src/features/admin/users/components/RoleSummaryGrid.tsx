import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { roleConfig } from "@/features/admin/users/constants";

type RoleSummaryGridProps = {
  counts: Record<string, number>;
  selectedRole: string;
  setSelectedRole: (value: string) => void;
};

export function RoleSummaryGrid({
  counts,
  selectedRole,
  setSelectedRole,
}: RoleSummaryGridProps) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
      {Object.entries(roleConfig).map(([role, config]) => {
        const Icon = config.icon;
        const count = counts[role] || 0;
        return (
          <Card
            key={role}
            className={cn(
              "cursor-pointer transition-all hover:shadow-md",
              selectedRole === role && "ring-2 ring-primary",
            )}
            onClick={() => setSelectedRole(selectedRole === role ? "all" : role)}
          >
            <CardContent className="p-3 text-center">
              <div
                className={cn(
                  "mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-lg",
                  config.color,
                )}
              >
                <Icon className="h-5 w-5" />
              </div>
              <p className="text-2xl font-bold text-foreground">{count}</p>
              <p className="truncate text-xs text-muted-foreground">{config.label}</p>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
