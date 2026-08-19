import { useCallback, useEffect, useMemo, useState } from "react";
import { CheckCircle, Clock, XCircle } from "lucide-react";
import { format } from "date-fns";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { fetchAppointmentsList, fetchTodayAppointments } from "@/services/api/appointments/appointmentsPageService";
import type { ApiAppointment, Appointment, AppointmentStatusConfig } from "@/types/appointments";

function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);
  useEffect(() => {
    const handler = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(handler);
  }, [value, delay]);
  return debouncedValue;
}

const statusConfig: AppointmentStatusConfig = {
  approved: { icon: Clock, color: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400" },
  complete: { icon: CheckCircle, color: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" },
  cancel: { icon: XCircle, color: "bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400" },
};

const normalizeStatusToken = (value?: string | null) => {
  const normalized = String(value || "approved").trim().toLowerCase().replace(/\s+/g, "_");
  if (!normalized) return "approved";
  if (normalized === "scheduled" || normalized === "confirmed") return "approved";
  if (normalized === "completed") return "complete";
  if (normalized === "cancelled") return "cancel";
  return normalized;
};

const formatApiTime = (time?: string | null) => {
  if (!time) return "--";
  const normalized = time.length === 5 ? `${time}:00` : time;
  const date = new Date(`1970-01-01T${normalized}`);
  return Number.isNaN(date.getTime()) ? time : format(date, "hh:mm a");
};

export function useAppointmentsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const dashboardDate = String(searchParams.get("date") || "").trim();
  const dashboardDateFrom = String(searchParams.get("date_from") || "").trim();
  const dashboardDateTo = String(searchParams.get("date_to") || "").trim();
  const dashboardStatus = String(searchParams.get("status") || "all")
    .trim()
    .toLowerCase();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [todayAppointments, setTodayAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStatus, setSelectedStatus] = useState(dashboardStatus || "all");
  const [selectedDoctor, setSelectedDoctor] = useState("all");
  const debouncedSearchQuery = useDebounce(searchQuery, 500);

  const rawClinicId =
    (user as { clinicId?: string | number | null; clinic_id?: string | number | null } | null)
      ?.clinicId ??
    (user as { clinicId?: string | number | null; clinic_id?: string | number | null } | null)
      ?.clinic_id ??
    sessionStorage.getItem("clinic_id") ??
    "";
  const parsedClinicId = Number(rawClinicId);
  const clinicId = Number.isFinite(parsedClinicId) && parsedClinicId > 0
    ? parsedClinicId
    : null;
  const currentRoleName = String((user as { role?: string; roleName?: string; role_name?: string } | null)?.role ?? (user as { role?: string; roleName?: string; role_name?: string } | null)?.roleName ?? (user as { role?: string; roleName?: string; role_name?: string } | null)?.role_name ?? sessionStorage.getItem("role") ?? "").toLowerCase();
  const currentRoleId = Number(
    (user as { role_id?: string | number | null; roleId?: string | number | null } | null)?.role_id ??
    (user as { role_id?: string | number | null; roleId?: string | number | null } | null)?.roleId ??
    sessionStorage.getItem("rolePermissionRoleId") ??
    0,
  );
  const patientId = String(
    (user as { patient_id?: string | number | null; patientId?: string | number | null; user_id?: string | number | null; id?: string | number | null } | null)?.patient_id ??
    (user as { patient_id?: string | number | null; patientId?: string | number | null; user_id?: string | number | null; id?: string | number | null } | null)?.patientId ??
    (user as { patient_id?: string | number | null; patientId?: string | number | null; user_id?: string | number | null; id?: string | number | null } | null)?.user_id ??
    (user as { patient_id?: string | number | null; patientId?: string | number | null; user_id?: string | number | null; id?: string | number | null } | null)?.id ??
    "",
  ).trim();
  const isPatient = currentRoleId === 9 || currentRoleName === "patient";
  const canManageAppointments = ["super_admin", "clinic_admin", "doctor", "receptionist"].includes(currentRoleName);
  const shouldSendClinicFilter =
    Boolean(clinicId) &&
    !isPatient &&
    currentRoleName !== "doctor";

  const transformAppointment = (item: ApiAppointment): Appointment => ({
    statusToken: normalizeStatusToken(item.status),
    id: String(item.id ?? ""),
    prescription_id: String(item.prescription_id ?? ""),
    patient_id: String(item.patient_id ?? ""),
    doctor_id: String(item.doctor_id ?? ""),
    patient_name: String(item.patient_name ?? "Unknown Patient"),
    patient_phone: String(item.patient_phone ?? "--"),
    doctor_name: String(item.doctor_name ?? "Unassigned Doctor"),
    department: String(item.department ?? "--"),
    date: item.appointment_date ? format(new Date(item.appointment_date), "MMM dd, yyyy") : "--",
    time: formatApiTime(item.appointment_time),
    status: normalizeStatusToken(item.status).replace(/_/g, " ").replace(/\b\w/g, (char) => char.toUpperCase()),
    type: String(item.reason ?? item.type ?? "Consultation"),
  });

  const extractRows = (result: any): ApiAppointment[] =>
    Array.isArray(result?.data?.data) ? result.data.data
      : Array.isArray(result?.data) ? result.data
      : Array.isArray(result) ? result
      : Array.isArray(result?.appointments) ? result.appointments
      : Array.isArray(result?.rows) ? result.rows
      : [];

  const fetchAppointments = useCallback(async () => {
    setLoading(true);
    try {
      const token = sessionStorage.getItem("token");
      if (!token) return toast.error("Authentication required");

      const params = new URLSearchParams({ page: "1", limit: "100" });
      if (shouldSendClinicFilter && clinicId) {
        params.append("clinic_id", String(clinicId));
      }
      if (isPatient && patientId) {
        params.append("patient_id", patientId);
      }
      if (selectedStatus !== "all") params.append("status", selectedStatus);
      if (dashboardDate) params.append("date", dashboardDate);
      if (dashboardDateFrom) params.append("date_from", dashboardDateFrom);
      if (dashboardDateTo) params.append("date_to", dashboardDateTo);
      if (debouncedSearchQuery.trim()) params.append("search", debouncedSearchQuery.trim());
      const listResult = await fetchAppointmentsList(params.toString(), token);
      const nextAppointments = extractRows(listResult).map(transformAppointment);
      setAppointments(nextAppointments);

      if (isPatient) {
        const todayToken = format(new Date(), "MMM dd, yyyy");
        setTodayAppointments(nextAppointments.filter((appointment) => appointment.date === todayToken));
      } else {
        const todayResult = await fetchTodayAppointments(
          shouldSendClinicFilter ? clinicId : null,
          token,
        );
        setTodayAppointments(extractRows(todayResult).map(transformAppointment));
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to load appointments");
    } finally {
      setLoading(false);
    }
  }, [clinicId, dashboardDate, dashboardDateFrom, dashboardDateTo, debouncedSearchQuery, isPatient, patientId, selectedStatus, shouldSendClinicFilter, currentRoleName]);

  useEffect(() => {
    setSelectedStatus(dashboardStatus || "all");
  }, [dashboardStatus]);

  useEffect(() => {
    void fetchAppointments();
  }, [fetchAppointments]);

  const doctors = useMemo(() => [...new Set(appointments.map((item) => item.doctor_name))], [appointments]);
  const filteredAppointments = useMemo(
    () =>
      appointments.filter((item) =>
        (selectedDoctor === "all" || item.doctor_name === selectedDoctor) &&
        (selectedStatus === "all" || item.statusToken === selectedStatus),
      ),
    [appointments, selectedDoctor, selectedStatus],
  );
  const dashboardFilterLabel = dashboardDate
    ? `Date: ${dashboardDate}`
    : dashboardDateFrom || dashboardDateTo
      ? `Date range: ${dashboardDateFrom || "Any"} to ${dashboardDateTo || "Upcoming"}`
      : "";

  return {
    appointments: filteredAppointments,
    todayAppointments,
    loading,
    isPatient,
    patientId,
    currentRoleName,
    currentRoleId,
    searchQuery,
    selectedStatus,
    selectedDoctor,
    doctors,
    canManageAppointments,
    dashboardFilterLabel,
    statusConfig,
    refreshAppointments: fetchAppointments,
    setSearchQuery,
    setSelectedStatus,
    setSelectedDoctor,
    viewPrescription: (appointment: Appointment) =>
      navigate(`/doctor/prescriptions?appointmentId=${appointment.id}`),
  };
}
