import { apiRequest } from "@/services/api/client";

export type QueueStatus =
  | "scheduled"
  | "checked_in"
  | "waiting"
  | "in_consultation"
  | "completed"
  | "no_show";

export interface QueueAppointmentItem {
  id: number;
  clinic_id: number;
  patient_id: number;
  doctor_id: number;
  appointment_date: string;
  appointment_time: string;
  consultation_mode: string;
  consultation_type_name?: string | null;
  consultation_type_code?: string | null;
  is_emergency?: number | boolean;
  consultation_fee?: number | null;
  status: string;
  token_number?: number | null;
  token_label?: string | null;
  checked_in_at?: string | null;
  queue_status: QueueStatus;
  reason?: string | null;
  patient_name: string;
  patient_code?: string | null;
  patient_phone?: string | null;
  uhid?: string | null;
  doctor_name: string;
  specialization?: string | null;
  department_name?: string | null;
  department_code?: string | null;
  clinic_name?: string | null;
}

export interface OpdQueueResponse {
  date: string;
  clinic_id: number | null;
  now_serving: QueueAppointmentItem[];
  waiting: QueueAppointmentItem[];
  scheduled: QueueAppointmentItem[];
  completed: QueueAppointmentItem[];
  no_show: QueueAppointmentItem[];
  stats: {
    total: number;
    now_serving: number;
    waiting: number;
    scheduled: number;
    completed: number;
    no_show: number;
  };
}

export const opdQueueService = {
  async getQueue(params?: { clinicId?: number | string | null; date?: string; doctorId?: number | string | null }) {
    const qp = new URLSearchParams();
    if (params?.clinicId) qp.set("clinic_id", String(params.clinicId));
    if (params?.date) qp.set("date", params.date);
    if (params?.doctorId && String(params.doctorId) !== "all") qp.set("doctor_id", String(params.doctorId));
    const qs = qp.toString() ? `?${qp.toString()}` : "";
    return await apiRequest<OpdQueueResponse>(`/opd-queue${qs}`);
  },

  async checkIn(appointmentId: number | string) {
    return await apiRequest<{ id: number; token_number: number; token_label: string; queue_status: QueueStatus }>(
      `/opd-queue/${encodeURIComponent(String(appointmentId))}/check-in`,
      { method: "POST" },
    );
  },

  async updateStatus(appointmentId: number | string, queue_status: QueueStatus) {
    return await apiRequest<{ id: number; queue_status: QueueStatus }>(
      `/opd-queue/${encodeURIComponent(String(appointmentId))}/status`,
      { method: "PATCH", body: JSON.stringify({ queue_status }) },
    );
  },
};

export function printTokenSlip(item: {
  clinicName?: string | null;
  tokenLabel: string;
  patientName: string;
  uhid?: string | null;
  patientCode?: string | null;
  doctorName?: string | null;
  departmentName?: string | null;
  appointmentDate?: string | null;
  appointmentTime?: string | null;
}) {
  const win = window.open("", "_blank", "width=360,height=520");
  if (!win) return;
  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Token ${item.tokenLabel}</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; margin: 0; padding: 18px; color: #0f172a; text-align: center; }
    .card { border: 2px dashed #0f766e; border-radius: 14px; padding: 18px; }
    .clinic { font-size: 15px; font-weight: 700; color: #0f766e; margin-bottom: 6px; }
    .lbl { font-size: 11px; letter-spacing: 0.12em; text-transform: uppercase; color: #64748b; }
    .token { font-size: 46px; font-weight: 900; letter-spacing: 0.04em; margin: 8px 0 12px; color: #0f172a; }
    .row { display: flex; justify-content: space-between; font-size: 12px; padding: 4px 0; border-bottom: 1px solid #f1f5f9; text-align: left; }
    .row b { color: #334155; }
    .foot { margin-top: 12px; font-size: 10px; color: #94a3b8; }
    @media print { body { padding: 4px; } }
  </style>
</head>
<body>
  <div class="card">
    <div class="clinic">${item.clinicName || "OrboDoc Healthcare"}</div>
    <div class="lbl">OPD Token Number</div>
    <div class="token">${item.tokenLabel}</div>
    <div class="row"><span>Patient</span><b>${item.patientName}</b></div>
    ${item.uhid ? `<div class="row"><span>UHID</span><b>${item.uhid}</b></div>` : item.patientCode ? `<div class="row"><span>Code</span><b>${item.patientCode}</b></div>` : ""}
    ${item.doctorName ? `<div class="row"><span>Doctor</span><b>${item.doctorName}</b></div>` : ""}
    ${item.departmentName ? `<div class="row"><span>Department</span><b>${item.departmentName}</b></div>` : ""}
    <div class="row"><span>Date</span><b>${item.appointmentDate || "-"}</b></div>
    <div class="row"><span>Slot Time</span><b>${String(item.appointmentTime || "-").slice(0, 5)}</b></div>
    <div class="foot">Please wait for your token number on the display screen.</div>
  </div>
  <script>window.onload = function(){ window.print(); };</script>
</body>
</html>`;
  win.document.write(html);
  win.document.close();
}
