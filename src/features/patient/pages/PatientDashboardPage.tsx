import { useEffect, useState } from "react";
import { ArrowUpRight, Calendar, CalendarClock, CalendarPlus, CheckCircle2, FileText, FileUp, IndianRupee, ReceiptText, Stethoscope } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { StatCard } from "@/components/dashboard/StatCard";
import { UploadPatientDocumentDialog } from "@/components/patients/UploadPatientDocumentDialog";
import { useAuth } from "@/contexts/AuthContext";
import {
  buildDashboardPath,
  getCurrentAndUpcomingDateRange,
  getRecentDateRange,
} from "@/features/dashboard/utils/dashboardLinks";
import { apiRequest } from "@/services/api/client";
import { PageLoadingState } from "@/components/loading/BrandedLoaders";

interface PatientData {
  upcoming_appointments: Array<{
    id: string | number;
    appointment_date: string;
    appointment_time: string;
    doctor_name?: string;
    specialization?: string;
    clinic_name?: string;
    status: string;
  }>;
  recent_lab_reports: unknown[];
  recent_bills: Array<{
    status: string;
    total_amount?: string | number;
    paid_amount?: string | number;
  }>;
}

const formatMoney = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number.isFinite(value) ? value : 0);

const formatAppointmentSchedule = (date?: string, time?: string) => {
  const dateKey = String(date || "").slice(0, 10);
  if (!dateKey) return "Schedule unavailable";
  const parsed = new Date(`${dateKey}T${String(time || "00:00:00").slice(0, 8)}`);
  if (Number.isNaN(parsed.getTime())) return `${dateKey} ${time || ""}`.trim();
  return parsed.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export function PatientDashboard() {
  const { user } = useAuth();
  const currentPatientId = (user as { userId?: number; id?: number } | null)?.userId ?? (user as { userId?: number; id?: number } | null)?.id ?? null;
  const currentPatientName = (user as { full_name?: string; fullName?: string; name?: string } | null)?.full_name || (user as { full_name?: string; fullName?: string; name?: string } | null)?.fullName || "Patient";
  const [uploadOpen, setUploadOpen] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);
  const [data, setData] = useState<PatientData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const fetchData = async () => {
      try {
        const dashboard = await apiRequest<PatientData>("/patient/dashboard");
        if (!active) return;
        setData({
          upcoming_appointments: dashboard?.upcoming_appointments || [],
          recent_lab_reports: dashboard?.recent_lab_reports || [],
          recent_bills: dashboard?.recent_bills || [],
        });
      } catch (error) {
        console.error("Error fetching patient data:", error);
      } finally {
        if (active) setLoading(false);
      }
    };
    void fetchData();
    return () => {
      active = false;
    };
  }, [refreshTick]);

  if (loading) return <PageLoadingState label="Loading patient dashboard..." />;
  if (!data) return <div className="p-8 text-center text-muted-foreground">No data available</div>;

  const paidBills = data.recent_bills.filter((item) => item.status === "paid").length;
  const totalBilled = data.recent_bills.reduce((sum, item) => sum + Number(item.total_amount || 0), 0);
  const totalPaid = data.recent_bills.reduce((sum, item) => sum + Number(item.paid_amount || 0), 0);
  const outstandingAmount = Math.max(0, totalBilled - totalPaid);
  const paidPercent = totalBilled > 0 ? Math.min(100, Math.round((totalPaid / totalBilled) * 100)) : 0;
  const nextAppointment = data.upcoming_appointments[0];
  const recentRange = getRecentDateRange(30);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 rounded-2xl border border-primary/20 bg-gradient-to-r from-primary/10 via-background to-cyan-50 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-semibold text-foreground">
            <CalendarPlus className="h-5 w-5 text-primary" />
            Book an Appointment
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">Choose from all available clinics and doctors in the system.</p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button
            type="button"
            permissionIgnore
            variant="outline"
            onClick={() => setUploadOpen(true)}
            className="w-full shrink-0 gap-2 border-teal-200 bg-white text-teal-800 hover:bg-teal-50 sm:w-auto"
          >
            <FileUp className="h-4 w-4" />
            Upload Records
          </Button>
          <Button asChild className="w-full shrink-0 sm:w-auto">
            <Link to="/book-consultation?mode=in_person">Find Clinic &amp; Doctor</Link>
          </Button>
        </div>
      </div>

      <div className="dashboard-kpi-grid grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Upcoming Appointments" value={data.upcoming_appointments.length} icon={<Calendar className="h-6 w-6" />} iconClassName="bg-primary/10 text-primary" to={buildDashboardPath("/appointments", getCurrentAndUpcomingDateRange())} />
        <StatCard title="Reports & Docs" value={data.recent_lab_reports.length} icon={<FileText className="h-6 w-6" />} iconClassName="bg-success/10 text-success" to="/profile" />
        <StatCard title="Bills" value={data.recent_bills.length} icon={<IndianRupee className="h-6 w-6" />} iconClassName="bg-warning/10 text-warning" to={buildDashboardPath("/billing/treatment", recentRange)} />
        <StatCard title="Paid Bills" value={paidBills} icon={<CheckCircle2 className="h-6 w-6" />} iconClassName="bg-emerald-100 text-emerald-700" to={buildDashboardPath("/billing/treatment", { ...recentRange, status: "paid" })} />
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <section className="relative overflow-hidden rounded-3xl border border-teal-100 bg-gradient-to-br from-white via-white to-teal-50 p-5 shadow-[0_18px_50px_-35px_rgba(13,148,136,0.7)] sm:p-6">
          <span className="pointer-events-none absolute -right-14 -top-16 h-44 w-44 rounded-full bg-teal-200/35 blur-3xl" />
          <div className="relative flex items-start justify-between gap-4">
            <div><p className="text-xs font-bold uppercase tracking-[0.14em] text-teal-700">Care overview</p><h3 className="mt-1 text-xl font-bold text-slate-900">Your next visit</h3><p className="mt-1 text-sm text-slate-500">Upcoming care and health activity at a glance.</p></div>
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-teal-700 text-white shadow-lg shadow-teal-700/20"><CalendarClock className="h-5 w-5" /></span>
          </div>

          {nextAppointment ? (
            <div className="relative mt-5 rounded-2xl border border-teal-100 bg-white/90 p-4 shadow-sm">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-cyan-50 text-cyan-700 ring-1 ring-cyan-100"><Stethoscope className="h-5 w-5" /></span>
                  <div className="min-w-0"><p className="truncate font-bold text-slate-900">{nextAppointment.doctor_name || "Doctor assigned"}</p><p className="truncate text-xs text-slate-500">{nextAppointment.specialization || "General consultation"}</p></div>
                </div>
                <span className="w-fit rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold capitalize text-emerald-700 ring-1 ring-emerald-200">{nextAppointment.status}</span>
              </div>
              <div className="mt-4 grid gap-2 border-t border-slate-100 pt-3 text-sm sm:grid-cols-2">
                <p className="flex items-center gap-2 font-semibold text-slate-700"><Calendar className="h-4 w-4 text-teal-600" />{formatAppointmentSchedule(nextAppointment.appointment_date, nextAppointment.appointment_time)}</p>
                <p className="truncate text-slate-500 sm:text-right">{nextAppointment.clinic_name || "Clinic details unavailable"}</p>
              </div>
            </div>
          ) : (
            <div className="relative mt-5 rounded-2xl border border-dashed border-teal-200 bg-white/70 p-6 text-center"><CalendarPlus className="mx-auto h-7 w-7 text-teal-600" /><p className="mt-2 font-semibold text-slate-800">No upcoming appointment</p><p className="mt-1 text-xs text-slate-500">Book a consultation whenever you need care.</p></div>
          )}

          <div className="relative mt-4 grid grid-cols-3 gap-2">
            {[{ label: "Upcoming", value: data.upcoming_appointments.length }, { label: "Reports", value: data.recent_lab_reports.length }, { label: "Bills", value: data.recent_bills.length }].map((item) => <div key={item.label} className="rounded-xl border border-white bg-white/80 px-3 py-3 text-center shadow-sm"><p className="text-xl font-black text-slate-900">{item.value}</p><p className="mt-0.5 truncate text-[11px] font-semibold text-slate-500">{item.label}</p></div>)}
          </div>
          <Link to={buildDashboardPath("/appointments", getCurrentAndUpcomingDateRange())} className="relative mt-4 inline-flex items-center gap-1 text-sm font-bold text-teal-700 hover:text-teal-900">View appointments <ArrowUpRight className="h-4 w-4" /></Link>
        </section>

        <section className="relative overflow-hidden rounded-3xl border border-amber-100 bg-gradient-to-br from-white via-white to-amber-50/80 p-5 shadow-[0_18px_50px_-35px_rgba(217,119,6,0.55)] sm:p-6">
          <span className="pointer-events-none absolute -bottom-16 -right-14 h-44 w-44 rounded-full bg-amber-200/35 blur-3xl" />
          <div className="relative flex items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[0.14em] text-amber-700">Billing overview</p><h3 className="mt-1 text-xl font-bold text-slate-900">Recent payments</h3><p className="mt-1 text-sm text-slate-500">A clear summary of your latest bills and payments.</p></div><span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-amber-500 text-white shadow-lg shadow-amber-500/20"><ReceiptText className="h-5 w-5" /></span></div>

          <div className="relative mt-5 grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-amber-100 bg-white/90 p-4 shadow-sm"><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Total billed</p><p className="mt-2 text-2xl font-black text-slate-900">{formatMoney(totalBilled)}</p><p className="mt-1 text-xs text-slate-500">Across {data.recent_bills.length} recent bills</p></div>
            <div className="rounded-2xl border border-emerald-100 bg-white/90 p-4 shadow-sm"><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Outstanding</p><p className="mt-2 text-2xl font-black text-slate-900">{formatMoney(outstandingAmount)}</p><p className="mt-1 text-xs text-emerald-700">{paidBills} bills fully paid</p></div>
          </div>

          <div className="relative mt-4 rounded-2xl border border-slate-100 bg-white/80 p-4">
            <div className="flex items-center justify-between gap-3 text-sm"><span className="flex items-center gap-2 font-semibold text-slate-700"><CheckCircle2 className="h-4 w-4 text-emerald-600" />Payment progress</span><span className="font-black text-slate-900">{paidPercent}%</span></div>
            <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all" style={{ width: `${paidPercent}%` }} /></div>
            <div className="mt-2 flex justify-between text-xs text-slate-500"><span>Paid {formatMoney(totalPaid)}</span><span>{data.recent_bills.length - paidBills} pending</span></div>
          </div>
          <Link to={buildDashboardPath("/billing/treatment", recentRange)} className="relative mt-4 inline-flex items-center gap-1 text-sm font-bold text-amber-700 hover:text-amber-900">View billing history <ArrowUpRight className="h-4 w-4" /></Link>
        </section>
      </div>
      <UploadPatientDocumentDialog
        open={uploadOpen}
        onOpenChange={setUploadOpen}
        patientId={currentPatientId}
        patientName={currentPatientName}
        onUploaded={() => setRefreshTick((t) => t + 1)}
      />
    </div>
  );
}
