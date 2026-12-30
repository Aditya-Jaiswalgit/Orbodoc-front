import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { AlertCircle, HeartPulse, Loader2, Printer, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  LabReportsSection,
  PatientSummarySection,
  VisitHistorySection,
} from "@/components/patients/medical-history/sections";
import type { HistoryPayload } from "@/components/patients/medical-history/types";
import { referralService } from "@/services/api/referralService";

export default function SharedRecordsViewPage() {
  const { token = "" } = useParams<{ token: string }>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [data, setData] = useState<{
    patient: HistoryPayload["patient"];
    visits: HistoryPayload["visits"];
    labReports: HistoryPayload["labReports"];
    sharedScope: {
      patient_details: boolean;
      medical_history: boolean;
      prescriptions: boolean;
    };
    expiresAt: string | null;
  } | null>(null);
  const [previewReportId, setPreviewReportId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        setLoading(true);
        setError("");
        const payload = await referralService.getSharedRecordsByToken(token);
        if (!active) return;
        setData(payload);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Invalid or expired share link.");
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [token]);

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center">
        <Loader2 className="h-8 w-8 animate-spin text-teal-600" />
        <p className="mt-3 text-sm font-medium text-slate-600">Loading shared medical records...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center">
        <div className="max-w-md rounded-2xl border border-red-200 bg-white p-8 shadow-sm">
          <AlertCircle className="mx-auto h-10 w-10 text-red-500" />
          <h1 className="mt-3 text-xl font-bold text-slate-900">Link Unavailable</h1>
          <p className="mt-2 text-sm text-slate-600">{error || "This link is no longer valid."}</p>
        </div>
      </div>
    );
  }

  const history: HistoryPayload = {
    patient: data.patient,
    visits: data.visits,
    labReports: data.labReports,
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-slate-950 text-white shadow-sm">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-teal-400 to-emerald-500 text-slate-950">
              <HeartPulse className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-bold leading-tight text-white sm:text-lg">
                {data.patient?.full_name || "Patient Records"}
              </h1>
              <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-300">
                {data.patient?.patient_code ? (
                  <Badge className="border-teal-300/25 bg-teal-400/15 text-[10px] text-teal-200">
                    {data.patient.patient_code}
                  </Badge>
                ) : null}
                <span className="flex items-center gap-1 text-emerald-300">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Read-only shared via OrboDoc
                </span>
              </div>
            </div>
          </div>
          <Button
            type="button"
            permissionIgnore
            variant="outline"
            onClick={() => window.print()}
            className="h-9 rounded-xl border-white/20 bg-white/10 text-white hover:bg-white/20"
          >
            <Printer className="mr-1.5 h-4 w-4" />
            Print
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6">
        {data.expiresAt ? (
          <div className="rounded-xl border border-teal-200 bg-teal-50/70 px-4 py-2.5 text-xs text-teal-900">
            This secure link expires on{" "}
            <strong>
              {new Date(data.expiresAt).toLocaleString("en-IN", {
                day: "2-digit",
                month: "short",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </strong>
            .
          </div>
        ) : null}

        {data.sharedScope.patient_details ? <PatientSummarySection history={history} /> : null}

        {data.sharedScope.medical_history || data.sharedScope.prescriptions ? (
          <VisitHistorySection history={history} />
        ) : null}

        {data.sharedScope.medical_history ? (
          <LabReportsSection
            fallbackPatientCode={data.patient?.patient_code || "-"}
            fallbackPatientName={data.patient?.full_name || "Patient"}
            history={history}
            previewReportId={previewReportId}
            setPreviewReportId={setPreviewReportId}
          />
        ) : null}
      </main>
    </div>
  );
}
