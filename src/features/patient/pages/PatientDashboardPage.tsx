import { useEffect, useState } from "react";
import { Calendar, FileText, IndianRupee, Clock } from "lucide-react";
import { StatCard } from "@/components/dashboard/StatCard";
import {
  buildDashboardPath,
  getUpcomingDateRange,
} from "@/features/dashboard/utils/dashboardLinks";
import { apiRequest } from "@/services/api/client";
import {
  MetricBarChartCard,
  MetricDonutChartCard,
} from "@/features/dashboard/components/DashboardCharts";
import { PageLoadingState } from "@/components/loading/BrandedLoaders";

interface PatientData {
  upcoming_appointments: Array<{
    id: string;
    appointment_date: string;
    appointment_time: string;
    reason: string;
    doctor_name: string;
    specialization: string;
    clinic_name: string;
    status: string;
  }>;
  recent_lab_reports: [];
  recent_bills: Array<{
    id: string;
    bill_number: string;
    total_amount: string;
    paid_amount: string;
    status: string;
    created_at: string;
    bill_type: string;
  }>;
}

export function PatientDashboard() {
  const [data, setData] = useState<PatientData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const dashboard = await apiRequest<PatientData>("/patient/dashboard");
        setData({
          upcoming_appointments: dashboard?.upcoming_appointments || [],
          recent_lab_reports: dashboard?.recent_lab_reports || [],
          recent_bills: dashboard?.recent_bills || [],
        });
      } catch (error) {
        console.error("Error fetching patient data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  if (loading) {
    return <PageLoadingState label="Loading patient dashboard..." />;
  }

  if (!data) {
    return (
      <div className="text-center p-8 text-muted-foreground">
        No data available
      </div>
    );
  }

  const paidBills = data.recent_bills.filter(
    (item) => item.status === "paid",
  ).length;
  const pendingBills = data.recent_bills.length - paidBills;

  const patientActivityData = [
    { name: "Upcoming", value: data.upcoming_appointments.length },
    { name: "Lab Reports", value: data.recent_lab_reports.length },
    { name: "Bills", value: data.recent_bills.length },
  ];

  const billsMixData = [
    { name: "Paid", value: paidBills },
    { name: "Pending", value: pendingBills },
  ];

  return (
    <div className="space-y-6">
      {/* Overview Cards */}
      <div className="dashboard-kpi-grid grid grid-cols-1 gap-4 md:grid-cols-3">
        <StatCard
          title="Upcoming Appointments"
          value={data.upcoming_appointments.length}
          icon={<Calendar className="h-6 w-6" />}
          iconClassName="bg-primary/10 text-primary"
          to={buildDashboardPath("/appointments", getUpcomingDateRange())}
        />
        <StatCard
          title="Lab Reports"
          value={data.recent_lab_reports.length}
          icon={<FileText className="h-6 w-6" />}
          iconClassName="bg-success/10 text-success"
          to="/lab/reports"
        />
        <StatCard
          title="Bills"
          value={data.recent_bills.length}
          icon={<IndianRupee className="h-6 w-6" />}
          iconClassName="bg-warning/10 text-warning"
          to="/billing/treatment"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <MetricBarChartCard
          title="My Health Activity"
          data={patientActivityData}
        />
        <MetricDonutChartCard title="Bills Status Mix" data={billsMixData} />
      </div>

      {/* Upcoming Appointments */}
      <div className="card-elevated p-6">
        <h2 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
          <Calendar className="w-5 h-5 text-primary" />
          Upcoming Appointments
        </h2>
        <div className="space-y-3">
          {data.upcoming_appointments.length > 0 ? (
            data.upcoming_appointments.map((appointment, index) => (
              <div
                key={`${appointment.id}-${appointment.appointment_date}-${appointment.appointment_time}-${index}`}
                className="p-4 bg-secondary/50 rounded-lg hover:bg-secondary transition-colors"
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <div className="flex min-w-0 items-start justify-between">
                  <div className="min-w-0 flex-1">
                    <h3 className="font-semibold text-foreground">
                      {appointment.doctor_name}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      {appointment.specialization}
                    </p>
                    <p className="text-sm text-muted-foreground mt-1">
                      {appointment.reason}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-sm sm:gap-4">
                      <span className="flex items-center gap-1 text-muted-foreground">
                        <Clock className="w-4 h-4" />
                        {new Date(
                          appointment.appointment_date,
                        ).toLocaleDateString()}{" "}
                        at {appointment.appointment_time}
                      </span>
                      <span
                        className={`px-2 py-1 rounded text-xs font-medium ${
                          appointment.status === "approved"
                            ? "bg-success/10 text-success"
                            : "bg-warning/10 text-warning"
                        }`}
                      >
                        {appointment.status}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <p className="text-center text-muted-foreground py-8">
              No upcoming appointments
            </p>
          )}
        </div>
      </div>

      {/* Recent Bills */}
      <div className="card-elevated p-6">
        <h2 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
          <IndianRupee className="w-5 h-5 text-warning" />
          Recent Bills
        </h2>
        <div className="space-y-3">
          {data.recent_bills.length > 0 ? (
            data.recent_bills.map((bill, index) => (
              <div
                key={`${bill.id}-${bill.bill_number}-${bill.created_at}-${index}`}
                className="p-4 bg-secondary/50 rounded-lg hover:bg-secondary transition-colors"
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="font-semibold text-foreground">
                      {bill.bill_number}
                    </p>
                    <p className="text-sm text-muted-foreground capitalize">
                      {bill.bill_type}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {new Date(bill.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="shrink-0 text-left sm:text-right">
                    <p className="font-bold text-foreground">
                      ${bill.total_amount}
                    </p>
                    <span
                      className={`inline-block px-2 py-1 rounded text-xs font-medium mt-1 ${
                        bill.status === "paid"
                          ? "bg-success/10 text-success"
                          : "bg-warning/10 text-warning"
                      }`}
                    >
                      {bill.status}
                    </span>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <p className="text-center text-muted-foreground py-8">
              No recent bills
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
