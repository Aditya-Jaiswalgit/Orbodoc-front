import { Link } from "react-router-dom";
import { useMemo } from "react";
import {
  ArrowRight,
  CheckCircle2,
  LockKeyhole,
  ShieldCheck,
  UserCog,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { usePermissionContext } from "@/features/permissions/PermissionContext";
import {
  getNavConfigByRole,
  getRoleDisplayName,
  isNavGroup,
  type NavItem,
} from "@/features/navigation/roleNavigation";

export function CustomRoleDashboard() {
  const { role } = useAuth();
  const { canAccessObject, canAccessPath } = usePermissionContext();

  const quickLinks = useMemo(() => {
    const navItems = getNavConfigByRole(role).flatMap((item) =>
      isNavGroup(item) ? item.items : [item],
    );

    const unique = new Map<string, NavItem>();
    navItems.forEach((item) => {
      if (item.href === "/dashboard") {
        return;
      }
      if (canAccessPath(item.href) || canAccessObject(item.label)) {
        unique.set(item.href, item);
      }
    });

    return Array.from(unique.values());
  }, [canAccessObject, canAccessPath, role]);

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="relative overflow-hidden rounded-3xl border border-teal-100 bg-gradient-to-br from-white via-white to-teal-50/80 p-5 shadow-[0_18px_45px_-28px_rgba(13,148,136,0.45)] dark:border-teal-900/60 dark:from-card dark:via-card dark:to-teal-950/30 sm:p-7">
        <div className="pointer-events-none absolute -right-16 -top-20 h-52 w-52 rounded-full bg-teal-200/30 blur-3xl dark:bg-teal-800/20" />
        <div className="relative flex items-start gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-500 to-cyan-600 text-white shadow-lg shadow-teal-500/20">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div className="min-w-0 space-y-2">
            <span className="inline-flex rounded-full border border-teal-200 bg-teal-50 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-teal-700 dark:border-teal-800 dark:bg-teal-950/50 dark:text-teal-300">
              Custom workspace
            </span>
            <h2 className="break-words text-xl font-bold tracking-tight text-foreground sm:text-2xl">
              {getRoleDisplayName(role)} Dashboard
            </h2>
            <p className="max-w-2xl text-sm leading-6 text-muted-foreground sm:text-[15px]">
              Your workspace displays only the modules enabled for this role by
              your clinic administrator.
            </p>
          </div>
        </div>
      </div>

      {quickLinks.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {quickLinks.map((item, index) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                to={item.href}
                state={{ fromDashboard: true }}
                className="dashboard-operation-tile group rounded-2xl border bg-card p-5 shadow-sm transition-all hover:-translate-y-1 hover:border-primary/40 hover:bg-primary/5 hover:shadow-md"
                style={{ animationDelay: `${index * 60}ms` }}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-medium text-foreground">
                        {item.label}
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        Open {item.label.toLowerCase()} module
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="h-5 w-5 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-primary" />
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="relative overflow-hidden rounded-3xl border border-slate-200/80 bg-card shadow-[0_20px_60px_-38px_rgba(15,23,42,0.4)] dark:border-slate-800">
          <div className="h-1.5 bg-gradient-to-r from-teal-500 via-cyan-500 to-blue-500" />
          <div className="grid items-center gap-7 px-5 py-8 sm:px-8 sm:py-10 md:grid-cols-[auto_1fr] md:gap-8 lg:px-12">
            <div className="relative mx-auto md:mx-0">
              <div className="absolute inset-0 scale-125 rounded-full bg-teal-400/15 blur-2xl" />
              <div className="relative flex h-24 w-24 items-center justify-center rounded-3xl border border-teal-100 bg-gradient-to-br from-teal-50 to-cyan-100 text-teal-700 shadow-inner dark:border-teal-900 dark:from-teal-950/60 dark:to-cyan-950/50 dark:text-teal-300">
                <LockKeyhole className="h-10 w-10" />
              </div>
              <div className="absolute -bottom-2 -right-2 flex h-9 w-9 items-center justify-center rounded-xl border-4 border-card bg-amber-100 text-amber-700 shadow-sm dark:bg-amber-950 dark:text-amber-300">
                <UserCog className="h-4 w-4" />
              </div>
            </div>

            <div className="text-center md:text-left">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-teal-600 dark:text-teal-400">
                Access not configured
              </p>
              <h3 className="mt-2 text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                No modules are available yet
              </h3>
              <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-muted-foreground md:mx-0 sm:text-[15px]">
                Your role does not currently have permission to view any modules.
                Please contact your clinic administrator to request the access you need.
              </p>

              <div className="mt-5 inline-flex max-w-full items-start gap-2.5 rounded-2xl border border-teal-100 bg-teal-50/70 px-4 py-3 text-left text-sm text-teal-900 dark:border-teal-900/70 dark:bg-teal-950/30 dark:text-teal-200">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-600 dark:text-teal-400" />
                <span>
                  Ask your administrator to enable the required <strong>View</strong>{" "}
                  permissions from Role Permissions.
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
