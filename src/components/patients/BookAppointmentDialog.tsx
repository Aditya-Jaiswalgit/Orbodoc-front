import { useEffect, useState } from "react";
import { format } from "date-fns";
import { AlertCircle, Calendar as CalendarIcon, IndianRupee, Wallet } from "lucide-react";

import { API_ROOT } from "@/config/api";
import { AppointmentFields } from "@/components/patients/book-appointment/AppointmentFields";
import type { AppointmentFormData, PatientForDialog } from "@/components/patients/book-appointment/types";
import { useAppointmentBooking } from "@/components/patients/book-appointment/useAppointmentBooking";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import {
  masterDataService,
  type DoctorConsultationFeeItem,
} from "@/services/api/masterDataService";

interface BookAppointmentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  patient: PatientForDialog | null;
  onBook: (appointmentData: AppointmentFormData) => Promise<void> | void;
  clinicId?: string | number | null;
}

export type { AppointmentFormData, PatientForDialog };

export function BookAppointmentDialog({
  open,
  onOpenChange,
  patient,
  onBook,
  clinicId,
}: BookAppointmentDialogProps) {
  const { toast } = useToast();
  const booking = useAppointmentBooking(open, clinicId, patient?.id);
  const [rechargeOpen, setRechargeOpen] = useState(false);
  const [rechargeAmount, setRechargeAmount] = useState("");
  const [rechargeReference, setRechargeReference] = useState("");
  const [rechargeSaving, setRechargeSaving] = useState(false);
  const [patientPhotoFile, setPatientPhotoFile] = useState<File | null>(null);
  const [consultTypes, setConsultTypes] = useState<DoctorConsultationFeeItem[]>([]);
  const [selectedConsultTypeId, setSelectedConsultTypeId] = useState<number | null>(null);

  useEffect(() => {
    if (!open || !booking.selectedDoctor) {
      setConsultTypes([]);
      setSelectedConsultTypeId(null);
      return;
    }
    let cancelled = false;
    masterDataService
      .getDoctorConsultationFees({
        doctorId: booking.selectedDoctor,
        clinicId: clinicId || null,
      })
      .then((res) => {
        if (cancelled) return;
        const list = Array.isArray(res?.items) ? res.items : [];
        setConsultTypes(list);
        setSelectedConsultTypeId((prev) =>
          prev && list.some((i) => i.consultation_type_id === prev)
            ? prev
            : list[0]?.consultation_type_id ?? null,
        );
      })
      .catch(() => {
        if (!cancelled) setConsultTypes([]);
      });
    return () => {
      cancelled = true;
    };
  }, [open, booking.selectedDoctor, clinicId]);

  const selectedConsultType = consultTypes.find(
    (c) => c.consultation_type_id === selectedConsultTypeId,
  );
  const [fieldErrors, setFieldErrors] = useState<{
    selectedDoctor?: string;
    selectedDate?: string;
    selectedTime?: string;
  }>({});

  const suggestedRechargeAmount = booking.walletPreview
    ? Math.max(
        Number(booking.walletPreview.required_amount || 0) -
          Number(booking.walletPreview.wallet_balance || 0),
        0,
      )
    : 0;

  const handleOpenRecharge = () => {
    setRechargeAmount(
      suggestedRechargeAmount > 0
        ? String(Number(suggestedRechargeAmount.toFixed(2)))
        : "",
    );
    setRechargeReference("");
    setRechargeOpen(true);
  };

  const handleRecharge = async () => {
    if (!patient?.id) return;
    try {
      setRechargeSaving(true);
      const token = sessionStorage.getItem("token");
      const response = await fetch(
        `${API_ROOT}/wallet/patient/${encodeURIComponent(patient.id)}/recharge`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            amount: Number(rechargeAmount),
            paymentGatewayRef: rechargeReference,
          }),
        },
      );
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result?.success) {
        throw new Error(result?.message || "Failed to recharge wallet");
      }

      booking.refreshWalletPreview();
      setRechargeOpen(false);
      toast({
        title: "Wallet updated",
        description:
          "The patient's wallet has been recharged. You can continue the booking in this form.",
      });
    } catch (error) {
      toast({
        title: "Recharge failed",
        description: error instanceof Error ? error.message : "Failed to recharge wallet",
        variant: "destructive",
      });
    } finally {
      setRechargeSaving(false);
    }
  };

  const handleDialogOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setFieldErrors({});
    }
    onOpenChange(nextOpen);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!patient) return;
    const nextErrors = {
      selectedDoctor: !booking.selectedDoctor ? "Please select a doctor." : undefined,
      selectedDate: !booking.selectedDate ? "Please select an appointment date." : undefined,
      selectedTime: !booking.selectedTime ? "Please select an appointment time." : undefined,
    };

    if (nextErrors.selectedDoctor || nextErrors.selectedDate || nextErrors.selectedTime) {
      setFieldErrors(nextErrors);
      return;
    }
    if (booking.hasInsufficientWallet) {
      handleOpenRecharge();
      return;
    }

    await onBook({
      appointmentDate: booking.selectedDate,
      appointmentTime: booking.selectedTime,
      consultationMode: booking.consultationMode,
      consultationTypeId: selectedConsultTypeId || null,
      durationMinutes: selectedConsultType?.duration_min || 30,
      doctorId: booking.selectedDoctor,
      notes: booking.notes,
      patientId: patient.id,
      reason: booking.symptoms,
      patientPhotoFile,
    });

    toast({
      title: "Appointment Booked",
      description: `Appointment scheduled for ${patient.firstName} on ${format(booking.selectedDate, "PPP")} at ${booking.selectedTime}.`,
    });
    setFieldErrors({});
    setPatientPhotoFile(null);
    handleDialogOpenChange(false);
  };

  if (!patient) return null;

  return (
    <Dialog open={open} onOpenChange={handleDialogOpenChange}>
      <DialogContent className="flex max-h-[90vh] w-[90vw] max-w-3xl flex-col overflow-hidden rounded-2xl p-0 sm:w-[calc(100vw-2.5rem)]">
        <DialogHeader className="shrink-0 px-4 pb-2 pt-4 sm:px-6 sm:pb-3 sm:pt-5">
          <DialogTitle className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 sm:h-10 sm:w-10">
              <CalendarIcon className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h2 className="text-base font-semibold sm:text-lg">Book Appointment</h2>
              <p className="text-xs font-normal text-muted-foreground sm:text-sm">
                {patient.firstName} ({patient.patientCode}) • {patient.phone} | {patient.bloodGroup}
              </p>
            </div>
          </DialogTitle>
        </DialogHeader>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 pb-4 sm:px-6 sm:pb-5"
        >
          <AppointmentFields
            {...booking}
            fieldErrors={fieldErrors}
            patientPhotoFile={patientPhotoFile}
            setPatientPhotoFile={setPatientPhotoFile}
            visitTypeSlot={
              consultTypes.length > 0 ? (
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <Label className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                      Consultation / Visit Type
                    </Label>
                    {selectedConsultType ? (
                      <span className="text-xs font-semibold text-teal-700">
                        Fee:{" "}
                        {Number(selectedConsultType.fee) === 0
                          ? "Free"
                          : `₹${Number(selectedConsultType.fee).toLocaleString("en-IN")}`}
                        {selectedConsultType.duration_min
                          ? ` · ${selectedConsultType.duration_min} min`
                          : ""}
                      </span>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {consultTypes.map((ct) => {
                      const active = ct.consultation_type_id === selectedConsultTypeId;
                      return (
                        <button
                          key={ct.consultation_type_id}
                          type="button"
                          onClick={() => setSelectedConsultTypeId(ct.consultation_type_id)}
                          className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                            active
                              ? "border-teal-600 bg-teal-600 text-white shadow-sm"
                              : "border-slate-200 bg-white text-slate-700 hover:border-teal-300 hover:bg-teal-50"
                          }`}
                        >
                          {ct.name} ·{" "}
                          {Number(ct.fee) === 0
                            ? "Free"
                            : `₹${Number(ct.fee).toLocaleString("en-IN")}`}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null
            }
            setSelectedDoctor={(value) => {
              setFieldErrors((current) => ({ ...current, selectedDoctor: undefined }));
              booking.setSelectedDoctor(value);
            }}
            setSelectedDate={(value) => {
              setFieldErrors((current) => ({ ...current, selectedDate: undefined }));
              booking.setSelectedDate(value);
            }}
            setSelectedTime={(value) => {
              setFieldErrors((current) => ({ ...current, selectedTime: undefined }));
              booking.setSelectedTime(value);
            }}
          />

          {booking.consultationMode === "video" && booking.walletPreview ? (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
              <p className="font-medium">Video billing will start when the call starts.</p>
            </div>
          ) : null}

          <div className="flex flex-col-reverse gap-2 border-t pt-4 sm:flex-row sm:justify-end sm:gap-3">
            <Button type="button" variant="outline" className="w-full sm:w-auto" onClick={() => handleDialogOpenChange(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              className="w-full sm:w-auto"
              disabled={booking.loadingWalletPreview}
            >
              {booking.loadingWalletPreview ? "Checking Wallet..." : "Book Appointment"}
            </Button>
          </div>
        </form>

        <Dialog open={rechargeOpen} onOpenChange={setRechargeOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Wallet className="h-5 w-5 text-primary" />
                Recharge Wallet via UPI
              </DialogTitle>
              <DialogDescription>
                Enter the amount and your UPI transaction reference.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              {booking.walletPreview ? (
                <div className="rounded-xl border bg-muted/30 p-3 text-sm">
                  <p>Current Wallet: ₹{Number(booking.walletPreview.wallet_balance || 0).toFixed(2)}</p>
                  <p>Required Amount: ₹{Number(booking.walletPreview.required_amount || 0).toFixed(2)}</p>
                  {suggestedRechargeAmount > 0 ? (
                    <p className="font-medium text-red-600">
                      Shortfall: ₹{Number(suggestedRechargeAmount || 0).toFixed(2)}
                    </p>
                  ) : null}
                </div>
              ) : null}

              <div className="space-y-2">
                <Label htmlFor="patient_wallet_amount">Amount</Label>
                <Input
                  id="patient_wallet_amount"
                  type="number"
                  min="1"
                  step="0.01"
                  value={rechargeAmount}
                  onChange={(event) => setRechargeAmount(event.target.value)}
                  placeholder="Enter recharge amount"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="patient_wallet_reference">UPI Reference</Label>
                <Input
                  id="patient_wallet_reference"
                  value={rechargeReference}
                  onChange={(event) => setRechargeReference(event.target.value)}
                  placeholder="Enter UPI transaction/reference id"
                />
              </div>

              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setRechargeOpen(false)}>
                  Cancel
                </Button>
                <Button
                  type="button"
                  onClick={() => void handleRecharge()}
                  disabled={
                    rechargeSaving ||
                    Number(rechargeAmount || 0) <= 0 ||
                    !rechargeReference.trim()
                  }
                >
                  <IndianRupee className="mr-2 h-4 w-4" />
                  {rechargeSaving ? "Recharging..." : "Recharge"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </DialogContent>
    </Dialog>
  );
}
