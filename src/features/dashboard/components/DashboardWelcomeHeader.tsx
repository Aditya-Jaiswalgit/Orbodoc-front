import { CalendarDays, Loader2, Stethoscope } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface DashboardWelcomeHeaderProps {
  user: { full_name?: string } | null;
  clinicId: string;
  clinicName: string;
  clinicLogoUrl: string;
  clinicSelectorOptions: Array<{ id: string | number; name?: string }>;
  isSwitchingClinic: boolean;
  normalizedRole: string;
  shouldShowClinicSelector: boolean;
  onClinicChange: (clinicId: string) => void;
  onLogoError: () => void;
}

const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
};

export const DashboardWelcomeHeader = ({
  user,
  clinicId,
  clinicName,
  clinicLogoUrl,
  clinicSelectorOptions,
  isSwitchingClinic,
  normalizedRole,
  shouldShowClinicSelector,
  onClinicChange,
  onLogoError,
}: DashboardWelcomeHeaderProps) => (
  <div className="dashboard-welcome-responsive relative flex min-w-0 flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
    <div className="dashboard-welcome-copy min-w-0">
      {(clinicName || shouldShowClinicSelector) &&
        normalizedRole !== "super_admin" && (
        <div className="dashboard-clinic-brand-row mb-3 flex min-w-0 flex-wrap items-center gap-4 sm:flex-nowrap">
          {clinicLogoUrl ? (
            <img
              src={clinicLogoUrl}
              alt={clinicName}
              className="dashboard-clinic-logo h-8 w-8 shrink-0 rounded-md border border-border object-cover"
              onError={onLogoError}
            />
          ) : (
            <div className="dashboard-clinic-logo gradient-primary flex h-8 w-8 shrink-0 items-center justify-center rounded-md">
              <Stethoscope className="h-4 w-4 text-primary-foreground" />
            </div>
          )}
          {clinicName && <p className="dashboard-clinic-name">{clinicName}</p>}
          {shouldShowClinicSelector && (
            <>
              <Select
                value={clinicId}
                onValueChange={onClinicChange}
                disabled={isSwitchingClinic}
              >
                <SelectTrigger
                  className="dashboard-clinic-trigger clinic-select-trigger h-11 !w-[13rem] min-w-0 max-w-full rounded-xl border-teal-200/80 bg-gradient-to-r from-white to-teal-50/70 px-4 font-medium text-slate-800 shadow-[0_7px_20px_-14px_rgba(13,148,136,0.8)] transition-all hover:border-teal-300 hover:shadow-[0_10px_24px_-14px_rgba(13,148,136,0.9)] focus:ring-teal-400/30 xl:absolute xl:left-1/2 xl:top-0 xl:-translate-x-1/2"
                  aria-label="Switch clinic"
                >
                  <SelectValue placeholder="Select clinic" />
                </SelectTrigger>
                <SelectContent className="rounded-xl border-teal-100 p-1 shadow-xl">
                  {clinicSelectorOptions.map((clinic) => (
                    <SelectItem
                      key={String(clinic.id)}
                      value={String(clinic.id)}
                      className="rounded-lg py-2.5 pl-8 pr-3 font-medium focus:bg-teal-50 focus:text-teal-800"
                    >
                      {clinic.name || `Clinic ${clinic.id}`}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {isSwitchingClinic && (
                <Loader2 className="h-4 w-4 shrink-0 animate-spin text-muted-foreground" />
              )}
            </>
          )}
        </div>
      )}
      <h1 className="dashboard-greeting text-lg font-bold text-foreground sm:text-xl">
        {getGreeting()}, {user?.full_name?.trim() || "User"}!
      </h1>
      <p className="dashboard-greeting-subtitle mt-1 text-muted-foreground">
        Here's what's happening at your clinic today.
      </p>
    </div>
    <div className="dashboard-welcome-actions flex w-full min-w-0 items-start xl:w-auto xl:shrink-0 xl:justify-end">
      <div className="dashboard-today-card flex w-full min-w-0 items-center gap-3 rounded-2xl border border-teal-200/80 bg-gradient-to-br from-white via-white to-teal-50/80 px-4 py-3 shadow-[0_10px_28px_-20px_rgba(13,148,136,0.9)] sm:w-auto sm:min-w-[17rem]">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-500/10 text-teal-700 ring-1 ring-inset ring-teal-500/10">
          <CalendarDays className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <div className="mb-0.5 flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-teal-500" aria-hidden="true" />
            <p className="text-[0.68rem] font-bold uppercase tracking-[0.16em] text-teal-700">
              Today
            </p>
          </div>
          <time
            dateTime={new Date().toISOString().slice(0, 10)}
            className="block truncate text-sm font-semibold text-foreground sm:text-base"
          >
            {new Date().toLocaleDateString("en-US", {
              weekday: "long",
              month: "long",
              day: "numeric",
            })}
          </time>
        </div>
      </div>
    </div>
  </div>
);
