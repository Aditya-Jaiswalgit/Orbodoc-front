import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  AlertCircle,
  CalendarDays,
  ChevronUp,
  ContactRound,
  Droplets,
  Eye,
  FileText,
  FlaskConical,
  HeartPulse,
  Pill,
  ShieldAlert,
  Stethoscope,
} from "lucide-react";

import { DetailBlock, Empty, formatDateTime, InfoRow, ReportPreview, SectionTitle } from "@/components/patients/medical-history/helpers";
import type { HistoryPayload } from "@/components/patients/medical-history/types";

export function PatientSummarySection({ history }: { history: HistoryPayload | null }) {
  return (
    <section className="space-y-4">
      <SectionTitle
        title="Patient overview"
        description="Important health and emergency information"
        icon={<HeartPulse className="h-[18px] w-[18px]" />}
      />
      <div className="grid gap-3 sm:grid-cols-3">
        <InfoRow
          title="Blood group"
          value={history?.patient?.blood_group || "Not recorded"}
          icon={<Droplets className="h-4 w-4" />}
        />
        <InfoRow
          title="Allergies"
          value={history?.patient?.allergies || "None recorded"}
          icon={<ShieldAlert className="h-4 w-4" />}
        />
        <InfoRow
          title="Emergency contact"
          value={
            [history?.patient?.emergency_contact_name, history?.patient?.emergency_relation, history?.patient?.emergency_contact]
              .filter(Boolean)
              .join(" · ") || "Not recorded"
          }
          icon={<ContactRound className="h-4 w-4" />}
        />
      </div>
    </section>
  );
}

export function VisitHistorySection({ history }: { history: HistoryPayload | null }) {
  const visits = history?.visits || [];

  return (
    <section className="space-y-4">
      <SectionTitle
        title="Visit history"
        description="Consultations, diagnoses and prescribed medicines"
        icon={<Stethoscope className="h-[18px] w-[18px]" />}
        count={visits.length}
      />
      {visits.length === 0 ? (
        <Empty text="No visit history found." />
      ) : (
        <div className="space-y-3">
          {visits.map((item) => (
            <article
              key={String(item.appointment_id)}
              className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm"
            >
              <div className="flex flex-col gap-3 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-white px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-base font-bold text-slate-900">{item.reason || "Consultation"}</h4>
                    <Badge className="border-0 bg-emerald-50 text-[10px] font-bold uppercase text-emerald-700 hover:bg-emerald-50">
                      {item.status || "Recorded"}
                    </Badge>
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                    <span className="flex items-center gap-1.5">
                      <CalendarDays className="h-3.5 w-3.5" />
                      {formatDateTime(item.appointment_date, item.appointment_time)}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Stethoscope className="h-3.5 w-3.5" />
                      Dr. {item.doctor_name || "Not assigned"}
                    </span>
                  </div>
                </div>
                {item.prescription_id ? (
                  <Badge variant="outline" className="w-fit border-teal-200 bg-teal-50/70 px-3 py-1 text-[11px] text-teal-700">
                    <FileText className="mr-1.5 h-3 w-3" />
                    Prescription #{item.prescription_id}
                  </Badge>
                ) : null}
              </div>

              <div className="space-y-4 p-4 sm:p-5">
                {item.notes ? (
                  <div className="flex gap-2.5 rounded-xl border border-amber-100 bg-amber-50/60 px-3.5 py-3 text-sm text-amber-950">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                    <p>{item.notes}</p>
                  </div>
                ) : null}
                {item.symptoms || item.diagnosis || item.advice ? (
                  <div className="grid gap-2.5 sm:grid-cols-3">
                    {item.symptoms ? <DetailBlock title="Symptoms" value={item.symptoms} /> : null}
                    {item.diagnosis ? <DetailBlock title="Diagnosis" value={item.diagnosis} /> : null}
                    {item.advice ? <DetailBlock title="Clinical advice" value={item.advice} /> : null}
                  </div>
                ) : null}
                {(item.medicines || []).length > 0 ? (
                  <div className="overflow-hidden rounded-xl border border-slate-200">
                    <div className="flex items-center gap-2 border-b border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-bold text-slate-700">
                      <Pill className="h-4 w-4 text-teal-600" />
                      Prescribed medicines
                      <span className="ml-auto rounded-full bg-white px-2 py-0.5 text-[10px] text-slate-500 ring-1 ring-slate-200">
                        {item.medicines!.length}
                      </span>
                    </div>
                    <div className="divide-y divide-slate-100">
                      {item.medicines!.map((medicine) => (
                        <div
                          key={String(medicine.prescription_item_id)}
                          className="grid gap-2 px-3.5 py-3 text-xs text-slate-600 sm:grid-cols-[1.35fr_0.8fr_0.8fr_0.8fr] sm:items-center"
                        >
                          <div>
                            <p className="font-bold text-slate-900">{medicine.medicine_name || "-"}</p>
                            {medicine.instruction ? <p className="mt-0.5 text-slate-500">{medicine.instruction}</p> : null}
                          </div>
                          <p><span className="text-slate-400 sm:hidden">Dosage: </span>{medicine.dosage || "-"}</p>
                          <p><span className="text-slate-400 sm:hidden">Frequency: </span>{medicine.frequency || "-"}</p>
                          <p><span className="text-slate-400 sm:hidden">Duration: </span>{medicine.duration || "-"}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : item.prescription_id ? (
                  <Empty text="No medicines found for this prescription." compact />
                ) : null}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

export function LabReportsSection({
  fallbackPatientCode,
  fallbackPatientName,
  history,
  previewReportId,
  setPreviewReportId,
}: {
  fallbackPatientCode: string;
  fallbackPatientName: string;
  history: HistoryPayload | null;
  previewReportId: string | null;
  setPreviewReportId: (value: string | null | ((current: string | null) => string | null)) => void;
}) {
  const reports = history?.labReports || [];

  return (
    <section className="space-y-4">
      <SectionTitle
        title="Lab reports"
        description="Test requests and diagnostic results"
        icon={<FlaskConical className="h-[18px] w-[18px]" />}
        count={reports.length}
      />
      {reports.length === 0 ? (
        <Empty text="No lab reports found." />
      ) : (
        <div className="space-y-3">
          {reports.map((item) => {
            const isPreviewOpen = previewReportId === String(item.report_id);
            return (
              <article
                key={String(item.lab_test_id)}
                className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm"
              >
                <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                      <FlaskConical className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="truncate text-sm font-bold text-slate-900 sm:text-base">{item.test_name || "-"}</h4>
                        {item.is_abnormal ? (
                          <Badge variant="destructive" className="text-[10px]">Abnormal</Badge>
                        ) : (
                          <Badge className="border-0 bg-emerald-50 text-[10px] text-emerald-700 hover:bg-emerald-50">
                            {item.status || "Ordered"}
                          </Badge>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        {[item.test_type, item.sample_type].filter(Boolean).join(" · ") || "General diagnostic test"}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-400">
                        <span>{formatDateTime(item.created_at)}</span>
                        <span>Report #{item.report_id ?? "Pending"}</span>
                      </div>
                    </div>
                  </div>
                  {item.report_id ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-9 w-full rounded-xl border-slate-200 text-slate-700 shadow-none hover:border-teal-200 hover:bg-teal-50 hover:text-teal-700 sm:w-auto"
                      onClick={() =>
                        setPreviewReportId((current) => current === String(item.report_id) ? null : String(item.report_id))
                      }
                    >
                      {isPreviewOpen ? <ChevronUp className="mr-1.5 h-3.5 w-3.5" /> : <Eye className="mr-1.5 h-3.5 w-3.5" />}
                      {isPreviewOpen ? "Hide report" : "View report"}
                    </Button>
                  ) : null}
                </div>
                {isPreviewOpen ? (
                  <div className="border-t border-slate-100 bg-slate-50/60 p-3 sm:p-4">
                    <ReportPreview
                      report={item}
                      patient={history?.patient}
                      fallbackPatientName={fallbackPatientName}
                      fallbackPatientCode={fallbackPatientCode}
                    />
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
