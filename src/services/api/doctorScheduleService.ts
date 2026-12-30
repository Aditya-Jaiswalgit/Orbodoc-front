import { apiRequest } from "@/services/api/client";

export type ConsultationModeScope = "both" | "in_person" | "video";
export type LeaveType = "casual" | "sick" | "earned" | "conference" | "emergency" | "unpaid";
export type LeaveStatus = "pending" | "approved" | "rejected" | "cancelled";

export interface DoctorShift {
  id?: number;
  day_of_week: number; // 0=Sun .. 6=Sat
  start_time: string; // "09:00"
  end_time: string; // "13:00"
  slot_duration_min: number;
  max_patients?: number | null;
  consultation_mode: ConsultationModeScope;
}

export interface DoctorLeaveItem {
  id: number;
  clinic_id: number;
  doctor_id: number;
  doctor_name?: string;
  staff_role?: string;
  specialization?: string;
  clinic_name?: string;
  approved_by_name?: string | null;
  leave_type: LeaveType;
  from_date: string;
  to_date: string;
  is_half_day: number | boolean;
  start_time?: string | null;
  end_time?: string | null;
  total_days: number | string;
  reason?: string | null;
  status: LeaveStatus;
  rejection_reason?: string | null;
  booked_appointments_count?: number;
  created_at?: string;
}

export interface DoctorScheduleResponse {
  doctor_id: number;
  clinic_id: number;
  has_custom_schedule: boolean;
  shifts: DoctorShift[];
  leaves: DoctorLeaveItem[];
  leave_summary: {
    year: number;
    total_approved_days: number;
    pending_count: number;
    by_type: Record<string, number>;
  };
}

export interface AttendanceRecord {
  id: number;
  clinic_id: number;
  staff_id: number;
  staff_name?: string;
  staff_role?: string;
  attendance_date: string;
  check_in_at?: string | null;
  check_out_at?: string | null;
  working_minutes: number;
  status: "present" | "half_day" | "on_leave" | "absent" | "late" | "holiday";
  source: "self_checkin" | "admin_manual" | "leave_sync";
  notes?: string | null;
}

export interface AttendanceResponse {
  today: AttendanceRecord | null;
  summary: {
    month: string;
    present: number;
    late: number;
    half_day: number;
    on_leave: number;
    absent: number;
    total_minutes: number;
    total_hours: number;
  };
  records: AttendanceRecord[];
}

export const doctorScheduleService = {
  async getSchedule(params: { doctorId: number | string; clinicId?: number | string | null }) {
    const qp = new URLSearchParams();
    qp.set("doctor_id", String(params.doctorId));
    if (params.clinicId) qp.set("clinic_id", String(params.clinicId));
    return await apiRequest<DoctorScheduleResponse>(`/doctor-schedules?${qp.toString()}`);
  },

  async saveSchedule(
    doctorId: number | string,
    payload: { clinic_id?: number | string | null; shifts?: DoctorShift[]; reset_to_default?: boolean },
  ) {
    return await apiRequest<{ has_custom_schedule: boolean; shifts: DoctorShift[] }>(
      `/doctor-schedules/${encodeURIComponent(String(doctorId))}`,
      { method: "PUT", body: JSON.stringify(payload) },
    );
  },

  async listLeaves(params?: { clinicId?: number | string | null; status?: string; doctorId?: number | string | null }) {
    const qp = new URLSearchParams();
    if (params?.clinicId) qp.set("clinic_id", String(params.clinicId));
    if (params?.status && params.status !== "all") qp.set("status", params.status);
    if (params?.doctorId) qp.set("doctor_id", String(params.doctorId));
    const qs = qp.toString() ? `?${qp.toString()}` : "";
    const data = await apiRequest<DoctorLeaveItem[]>(`/doctor-schedules/leaves${qs}`);
    return Array.isArray(data) ? data : [];
  },

  async applyLeave(
    doctorId: number | string,
    payload: {
      clinic_id?: number | string | null;
      leave_type: LeaveType;
      from_date: string;
      to_date: string;
      is_half_day?: boolean;
      start_time?: string | null;
      end_time?: string | null;
      reason?: string | null;
    },
  ) {
    return await apiRequest<{ id: number; status: LeaveStatus; total_days: number; booked_appointments_count: number }>(
      `/doctor-schedules/${encodeURIComponent(String(doctorId))}/leaves`,
      { method: "POST", body: JSON.stringify(payload) },
    );
  },

  async decideLeave(leaveId: number, payload: { decision: "approve" | "reject" | "cancel"; rejection_reason?: string }) {
    return await apiRequest<{ id: number; status: LeaveStatus; booked_appointments_count: number }>(
      `/doctor-schedules/leaves/${leaveId}/decision`,
      { method: "PATCH", body: JSON.stringify(payload) },
    );
  },

  async deleteLeave(doctorId: number | string, leaveId: number) {
    await apiRequest(`/doctor-schedules/${encodeURIComponent(String(doctorId))}/leaves/${leaveId}`, {
      method: "DELETE",
    });
  },

  async getAttendance(params?: { staffId?: number | string | null; clinicId?: number | string | null; month?: string; all?: boolean }) {
    const qp = new URLSearchParams();
    if (params?.staffId) qp.set("staff_id", String(params.staffId));
    if (params?.clinicId) qp.set("clinic_id", String(params.clinicId));
    if (params?.month) qp.set("month", params.month);
    if (params?.all) qp.set("all", "1");
    const qs = qp.toString() ? `?${qp.toString()}` : "";
    return await apiRequest<AttendanceResponse>(`/doctor-schedules/attendance${qs}`);
  },

  async checkIn(clinicId?: number | string | null) {
    return await apiRequest<{ record: AttendanceRecord }>(`/doctor-schedules/attendance/check-in`, {
      method: "POST",
      body: JSON.stringify({ clinic_id: clinicId || undefined }),
    });
  },

  async checkOut(clinicId?: number | string | null) {
    return await apiRequest<{ record: AttendanceRecord }>(`/doctor-schedules/attendance/check-out`, {
      method: "POST",
      body: JSON.stringify({ clinic_id: clinicId || undefined }),
    });
  },
};
