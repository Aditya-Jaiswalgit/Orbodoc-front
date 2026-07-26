import { apiFetchRaw } from "@/services/api/http";

export const doctorPrescriptionService = {
  listPatients: (query: string) => apiFetchRaw(`/patients?${query}`),
  listMedicines: (query: string) => apiFetchRaw(`/medicines?${query}`),
  listLabTests: (query: string) => apiFetchRaw(`/labs/tests?${query}`),
  listPrescriptions: (query: string) => apiFetchRaw(`/prescriptions?${query}`),
  getPrescription: (id: string | number) =>
    apiFetchRaw(`/prescriptions/${encodeURIComponent(String(id))}`),
  savePrescription: (id: string | number | null | undefined, body: unknown) =>
    apiFetchRaw(
      id
        ? `/prescriptions/${encodeURIComponent(String(id))}`
        : "/prescriptions",
      {
        method: id ? "PUT" : "POST",
        body: JSON.stringify(body),
      },
    ),
  addPrescriptionItem: (prescriptionId: string | number, body: unknown) =>
    apiFetchRaw(
      `/prescriptions/${encodeURIComponent(String(prescriptionId))}/items`,
      {
        method: "POST",
        body: JSON.stringify(body),
      },
    ),
  printPrescription: (id: string | number) =>
    apiFetchRaw(`/prescriptions/${encodeURIComponent(String(id))}/print`, {
      headers: { "Content-Type": "text/html" },
    }),
  downloadPrescriptionPdf: (id: string | number) =>
    apiFetchRaw(`/prescriptions/${encodeURIComponent(String(id))}/pdf`),
  sharePrescription: (id: string | number, body: unknown) =>
    apiFetchRaw(`/prescriptions/${encodeURIComponent(String(id))}/share`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
  deletePrescriptionItem: (
    prescriptionId: string | number,
    itemId: string | number,
  ) =>
    apiFetchRaw(
      `/prescriptions/${encodeURIComponent(String(prescriptionId))}/items/${encodeURIComponent(String(itemId))}`,
      { method: "DELETE" },
    ),
};
