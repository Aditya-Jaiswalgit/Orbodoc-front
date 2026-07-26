import { forwardRef } from "react";
import { format } from "date-fns";
import { Pill } from "lucide-react";

import { API_ORIGIN } from "@/config/api";
import { MedicineBill } from "@/types/medicine-bill";

interface PrintableMedicineItem {
  medicine_id?: number;
  medicine_name?: string;
  name?: string;
  quantity: number;
  unit_price: number;
  discount_pct: number;
  tax_pct: number;
  total_price: number;
}

interface MedicineBillPrintProps {
  bill: MedicineBill & {
    patient_phone?: string;
    pharmacist_name?: string;
    clinic_name?: string;
    clinic_address?: string;
    clinic_city?: string;
    clinic_state?: string;
    clinic_postal_code?: string;
    clinic_phone?: string;
    clinic_email?: string;
    clinic_logo_url?: string;
    items?: PrintableMedicineItem[];
    medicines?: Array<{
      name: string;
      quantity: number;
      unit_price: number;
      discount_pct: number;
      tax_pct: number;
      total_price: number;
    }>;
  };
}

const formatCurrency = (amount: number | undefined) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(Number(amount || 0));

const getLogoUrl = (value?: string) => {
  const logo = String(value || "").trim();
  if (!logo) return "";
  if (/^(?:https?:\/\/|data:image\/|blob:)/i.test(logo)) return logo;
  return `${API_ORIGIN}/${logo.replace(/^\/+/, "")}`;
};

export const MedicineBillPrint = forwardRef<
  HTMLDivElement,
  MedicineBillPrintProps
>(({ bill }, ref) => {
  const medicines =
    bill.medicines ||
    bill.items?.map((item) => ({
      name:
        item.medicine_name ||
        item.name ||
        (item.medicine_id ? `Medicine ${item.medicine_id}` : "Medicine"),
      quantity: Number(item.quantity || 0),
      unit_price: Number(item.unit_price || 0),
      discount_pct: Number(item.discount_pct || 0),
      tax_pct: Number(item.tax_pct || 0),
      total_price: Number(item.total_price || 0),
    })) ||
    [];
  const balanceDue = Math.max(
    0,
    Number(bill.total_amount || 0) - Number(bill.paid_amount || 0),
  );
  const clinicLogo = getLogoUrl(bill.clinic_logo_url);
  const statusLabel =
    String(bill.status).toLowerCase() === "partial"
      ? "Partially Paid"
      : String(bill.status || "Pending").replace(/_/g, " ");

  return (
    <div
      ref={ref}
      id="medicine-bill-invoice"
      className="mx-auto min-h-[720px] w-full max-w-[860px] overflow-hidden border border-slate-200 bg-white text-slate-800 shadow-sm max-sm:min-h-0"
    >
      <header className="border-b-2 border-teal-600 px-5 py-6 sm:px-8">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
          <div className="min-w-0">
            <div className="flex items-center gap-3">
              {clinicLogo && (
                <div className="h-16 w-16 shrink-0 overflow-hidden bg-white">
                  <img
                    src={clinicLogo}
                    alt={`${bill.clinic_name || "Clinic"} logo`}
                    className="h-full w-full object-contain"
                    onError={(event) => {
                      event.currentTarget.parentElement?.remove();
                    }}
                  />
                </div>
              )}
              <div className="min-w-0">
                <h2 className="break-words text-lg font-bold text-slate-950 sm:text-2xl">
                  {bill.clinic_name || "Clinic"}
                </h2>
                <p className="text-xs font-semibold uppercase text-teal-700">
                  Pharmacy & Medicine Services
                </p>
              </div>
            </div>
            <div className="mt-3 space-y-0.5 text-xs leading-5 text-slate-600">
              <p>
                {[
                  bill.clinic_address,
                  bill.clinic_city,
                  bill.clinic_state,
                  bill.clinic_postal_code,
                ]
                  .filter(Boolean)
                  .join(", ") || "Clinic address"}
              </p>
              <p>
                {[bill.clinic_phone, bill.clinic_email]
                  .filter(Boolean)
                  .join(" | ") || "Clinic contact information"}
              </p>
            </div>
          </div>

          <div className="shrink-0 sm:text-right">
            <p className="text-xs font-bold uppercase text-teal-700">
              Medicine Invoice
            </p>
            <p className="mt-1 break-words text-base font-bold text-slate-950 sm:text-lg">
              {bill.bill_number || `MB-${bill.id}`}
            </p>
            <p className="mt-1 text-sm text-slate-600">
              Issued{" "}
              {bill.created_at
                ? format(new Date(bill.created_at), "dd MMM yyyy")
                : "-"}
            </p>
          </div>
        </div>
      </header>

      <main className="space-y-6 px-5 py-6 sm:px-8">
        <section className="grid gap-5 border-b border-slate-200 pb-6 sm:grid-cols-2">
          <div>
            <p className="text-xs font-bold uppercase text-slate-500">
              Bill To
            </p>
            <p className="mt-2 text-base font-bold text-slate-950">
              {bill.patient_name || "Patient"}
            </p>
            <p className="mt-1 text-sm text-slate-600">
              Phone: {bill.patient_phone || "-"}
            </p>
          </div>
          <div className="sm:text-right">
            <p className="text-xs font-bold uppercase text-slate-500">
              Prepared By
            </p>
            <p className="mt-2 text-base font-bold text-slate-950">
              {bill.pharmacist_name || "Pharmacy team"}
            </p>
            <p className="mt-1 text-sm text-slate-600">
              Prescription:{" "}
              {bill.prescription_id ? `#${bill.prescription_id}` : "-"}
            </p>
          </div>
        </section>

        <section className="flex flex-col gap-2 rounded-md border border-teal-200 bg-teal-50 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
          <p className="text-slate-700">
            Payment Method:{" "}
            <span className="font-semibold capitalize text-slate-950">
              {bill.payment_method || "-"}
            </span>
          </p>
          <span className="inline-flex w-fit items-center rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold capitalize text-emerald-800">
            {statusLabel}
          </span>
        </section>

        <section>
          <div className="mb-3 flex items-center gap-2">
            <Pill className="h-4 w-4 text-teal-700" aria-hidden="true" />
            <p className="text-xs font-bold uppercase text-slate-500">
              Medicine Items
            </p>
          </div>
          <div className="space-y-2 md:hidden">
            {medicines.map((medicine, index) => (
              <div
                key={`${medicine.name}-${index}`}
                className="rounded-md border border-slate-200 p-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="min-w-0 break-words text-sm font-semibold text-slate-900">
                    {medicine.name}
                  </p>
                  <span className="shrink-0 text-sm font-bold text-slate-950">
                    {formatCurrency(medicine.total_price)}
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-4 gap-2 text-xs">
                  <div>
                    <p className="text-slate-500">Qty</p>
                    <p className="mt-1 font-medium">{medicine.quantity}</p>
                  </div>
                  <div>
                    <p className="text-slate-500">Rate</p>
                    <p className="mt-1 font-medium">
                      {formatCurrency(medicine.unit_price)}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Disc.</p>
                    <p className="mt-1 font-medium">
                      {medicine.discount_pct}%
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Tax</p>
                    <p className="mt-1 font-medium">{medicine.tax_pct}%</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="hidden overflow-x-auto border border-slate-200 md:block">
            <table className="w-full min-w-[680px] border-collapse text-sm">
              <thead>
                <tr className="bg-slate-900 text-white">
                  <th className="w-12 px-3 py-3 text-center">#</th>
                  <th className="px-3 py-3 text-left">Medicine</th>
                  <th className="px-3 py-3 text-right">Qty</th>
                  <th className="px-3 py-3 text-right">Rate</th>
                  <th className="px-3 py-3 text-right">Disc.</th>
                  <th className="px-3 py-3 text-right">Tax</th>
                  <th className="px-3 py-3 text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {medicines.map((medicine, index) => (
                  <tr
                    key={`${medicine.name}-${index}`}
                    className="border-b border-slate-200 last:border-b-0"
                  >
                    <td className="px-3 py-3 text-center text-slate-500">
                      {index + 1}
                    </td>
                    <td className="px-3 py-3 font-semibold text-slate-900">
                      {medicine.name}
                    </td>
                    <td className="px-3 py-3 text-right">
                      {medicine.quantity}
                    </td>
                    <td className="px-3 py-3 text-right">
                      {formatCurrency(medicine.unit_price)}
                    </td>
                    <td className="px-3 py-3 text-right">
                      {medicine.discount_pct}%
                    </td>
                    <td className="px-3 py-3 text-right">
                      {medicine.tax_pct}%
                    </td>
                    <td className="px-3 py-3 text-right font-semibold">
                      {formatCurrency(medicine.total_price)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="grid gap-5 border-t border-slate-200 pt-6 sm:grid-cols-[1fr_300px]">
          <div className="text-sm text-slate-600">
            <p className="text-xs font-bold uppercase text-slate-500">Notes</p>
            <p className="mt-2 leading-6">
              {bill.notes || "Please follow the prescribed dosage and timing."}
            </p>
            <p className="mt-4">
              Prepared by:{" "}
              <span className="font-semibold text-slate-800">
                {bill.pharmacist_name || "Pharmacy team"}
              </span>
            </p>
          </div>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span>{formatCurrency(bill.subtotal)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Discount</span>
              <span>-{formatCurrency(bill.discount_amount)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Tax</span>
              <span>+{formatCurrency(bill.tax_amount)}</span>
            </div>
            <div className="flex justify-between border-y border-slate-300 py-3 text-base font-bold text-slate-950">
              <span>Total</span>
              <span>{formatCurrency(bill.total_amount)}</span>
            </div>
            <div className="flex justify-between text-emerald-700">
              <span>Amount Paid</span>
              <span className="font-semibold">
                {formatCurrency(bill.paid_amount)}
              </span>
            </div>
            <div className="flex justify-between font-bold text-rose-700">
              <span>Balance Due</span>
              <span>{formatCurrency(balanceDue)}</span>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-slate-50 px-5 py-4 text-center text-xs text-slate-500 sm:px-8">
        This is a system-generated medicine invoice. Thank you for your visit.
      </footer>
    </div>
  );
});

MedicineBillPrint.displayName = "MedicineBillPrint";
