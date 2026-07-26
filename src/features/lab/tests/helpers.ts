import type { LabTestRow, ReportDataRow } from "@/features/lab/tests/types";

export const reportFieldPlaceholders = {
  parameter: "e.g. Hemoglobin, WBC, Glucose, Fe",
  value: "e.g. 13.5, 270, Positive",
  unit: "e.g. g/dL, mg/dL, cells/uL",
  reference_range: "e.g. 12-16 g/dL or 70-110 mg/dL",
};

export const labReportPrintStyles = `
    body { font-family: Arial, sans-serif; margin: 18px; color: hsl(215 25% 15%); background: hsl(210 40% 98%); }
    .page { border: 1px solid hsl(174 62% 40%); border-radius: 0; overflow: hidden; box-shadow: 0 8px 20px hsl(174 62% 40% / 0.12); background: #fff; }
    .header { border-bottom: 1px solid hsl(174 62% 40%); color: hsl(215 25% 15%); padding: 14px 18px; text-align: center; background: hsl(200 25% 95%); }
    .header h1 { margin: 0; font-size: 24px; text-transform: capitalize; }
    .header .subtitle { margin: 4px 0 0; font-size: 15px; font-weight: 700; color: hsl(174 62% 30%); }
    .header p { margin: 6px 0 0; font-size: 12px; color: hsl(215 15% 50%); }
    .info { display: grid; grid-template-columns: 1fr 1fr; gap: 0; padding: 0; border-bottom: 1px solid hsl(174 62% 40%); background: hsl(0 0% 100%); }
    .info-card { border-right: 1px solid hsl(214 25% 90%); background: #fff; padding: 10px 12px; }
    .info-card:last-child { border-right: none; }
    .info-card p { margin: 5px 0; font-size: 13px; }
    .tbl-wrap { padding: 12px 18px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 12px; }
    th { border: 1px solid hsl(174 62% 40%); background: hsl(174 62% 40%); color: hsl(0 0% 100%); text-align: left; padding: 7px 6px; font-size: 12px; }
    td { border: 1px solid hsl(214 25% 90%); padding: 7px 6px; font-size: 12px; vertical-align: top; background: #fff; }
    tbody tr:nth-child(odd) td { background: hsl(200 25% 95%); }
    tbody tr:last-child td { background: hsl(174 50% 92%); font-weight: 700; }
    .right { text-align: right; }
    .summary { padding: 0 18px 14px; }
    .summary-box { border: 1px solid hsl(174 62% 40%); border-radius: 0; padding: 10px; background: hsl(174 50% 92%); }
    .summary h3 { margin: 0 0 8px; color: hsl(174 62% 30%); font-size: 14px; }
    .summary p { margin: 0; }
    .summary ul { margin: 0; padding-left: 18px; }
    .foot { border-top: 1px solid hsl(174 62% 40%); padding: 10px 18px; display: flex; justify-content: space-between; font-size: 11px; color: hsl(174 62% 30%); background: hsl(200 25% 95%); }
    @media print { body { margin: 0; } .page { border: none; } }
`;

export const parseStoredJson = (value: string | null, fallback: unknown) => {
  if (!value) return fallback;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
};

export const extractClinicRows = (payload: unknown): unknown[] => {
  if (Array.isArray(payload)) return payload;
  if (payload && typeof payload === "object") {
    const data = payload as Record<string, unknown>;
    if (Array.isArray(data.clinics)) return data.clinics;
    if (Array.isArray(data.data)) return data.data;
    if (
      data.data &&
      typeof data.data === "object" &&
      Array.isArray((data.data as Record<string, unknown>).clinics)
    ) {
      return (data.data as Record<string, unknown>).clinics as unknown[];
    }
  }
  return [];
};

export const normalizeClinicOptions = (rows: unknown[]) => {
  const options = rows
    .map((clinic) => {
      const c = clinic as Record<string, unknown>;
      const id = String(c?.id ?? c?.clinic_id ?? "").trim();
      return {
        id,
        name: String(c?.name ?? c?.clinic_name ?? "Clinic"),
      };
    })
    .filter((clinic) => clinic.id);

  return Array.from(
    new Map(options.map((clinic) => [clinic.id, clinic])).values(),
  );
};

export const createEmptyReportRow = (): ReportDataRow => ({
  parameter: "",
  value: "",
  unit: "",
  reference_range: "",
});

export const createEmptyLabTestRow = (): LabTestRow => ({
  test_name: "",
  test_code: "",
  test_type: "",
  urgency: "routine",
  price: "",
  report_rows: [createEmptyReportRow()],
});
