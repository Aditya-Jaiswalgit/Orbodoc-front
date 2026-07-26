import { CalendarDays, CheckCircle2, IndianRupee, Loader2, Phone, Stethoscope, UserRound, Video, MessageSquare, Wallet } from "lucide-react";
import type { LandingDoctor } from "@/components/landing/doctorSearch";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SearchableTimeSelect } from "@/components/ui/searchable-time-select";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  isTenDigitPhone,
  normalizePhoneInput,
  TEN_DIGIT_PHONE_MESSAGE,
} from "@/utils/phoneValidation";

type ConsultationBookingModalProps = {
  open: boolean;
  doctor: LandingDoctor | null;
  lookupStatus: "idle" | "found" | "not_found" | "prepared";
  lookupLoading: boolean;
  consultationSlots: string[];
  consultationSlotsLoading: boolean;
  consultationSubmitting: boolean;
  walletBalance: number;
  walletLoading: boolean;
  rechargeOpen: boolean;
  rechargeAmount: string;
  rechargeReference: string;
  recharging: boolean;
  pricingSummary: {
    mode: "per_minute" | "fixed_fee";
    label: string;
    helper: string;
    amount: number;
  } | null;
  hasInsufficientWallet: boolean;
  availableTalkMinutes: number;
  form: {
    fullName: string;
    phoneNumber: string;
    patientDateOfBirth: string;
    preferredSpecialty: string;
    symptoms: string;
    preferredDate: string;
    preferredTime: string;
    selectedMode: "video" | "chat";
    patientFound: boolean;
  };
  onOpenChange: (open: boolean) => void;
  onFormChange: (
    field: "fullName" | "phoneNumber" | "patientDateOfBirth" | "preferredSpecialty" | "symptoms" | "preferredDate" | "preferredTime",
    value: string,
  ) => void;
  onPatientLookup: () => void;
  onPreparePatient: () => void;
  onSubmit: () => void;
  onRechargeOpenChange: (open: boolean) => void;
  onRechargeAmountChange: (value: string) => void;
  onRechargeReferenceChange: (value: string) => void;
  onRecharge: () => void;
};

function modeLabel(mode: "video" | "chat") {
  return mode === "video" ? "Video Consultation" : "Chat Consultation";
}

function normalizeIndianMobileNumber(value: string) {
  return normalizePhoneInput(value);
}

function isValidIndianMobileNumber(value: string) {
  return isTenDigitPhone(normalizeIndianMobileNumber(value));
}

function getTodayInputDate() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function ConsultationBookingModal({
  open,
  doctor,
  lookupStatus,
  lookupLoading,
  consultationSlots,
  consultationSlotsLoading,
  consultationSubmitting,
  walletBalance,
  walletLoading,
  rechargeOpen,
  rechargeAmount,
  rechargeReference,
  recharging,
  pricingSummary,
  hasInsufficientWallet,
  availableTalkMinutes,
  form,
  onOpenChange,
  onFormChange,
  onPatientLookup,
  onPreparePatient,
  onSubmit,
  onRechargeOpenChange,
  onRechargeAmountChange,
  onRechargeReferenceChange,
  onRecharge,
}: ConsultationBookingModalProps) {
  const normalizedPhone = normalizeIndianMobileNumber(form.phoneNumber);
  const phoneIsValid = isValidIndianMobileNumber(form.phoneNumber);
  const phoneError =
    normalizedPhone.length === 0
      ? ""
      : phoneIsValid
        ? ""
        : TEN_DIGIT_PHONE_MESSAGE;
  const canShowBookingForm = lookupStatus === "found" || lookupStatus === "prepared";
  const canSubmit =
    canShowBookingForm &&
    Boolean(form.fullName.trim()) &&
    Boolean(form.preferredDate);
  const shouldRechargeFirst =
    form.selectedMode === "video" && hasInsufficientWallet;
  const ModeIcon = form.selectedMode === "video" ? Video : MessageSquare;
  const formatMoney = (value: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(Number.isFinite(value) ? value : 0);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="top-[calc(50%+2.5rem)] max-h-[calc(100vh-8rem)] w-[calc(100vw-1.5rem)] max-w-3xl overflow-y-auto rounded-[28px] border border-[#d7e7e3] bg-white p-0 sm:w-full">
        <div className="border-b border-[#e6efec] bg-[linear-gradient(135deg,#0a6a62_0%,#0f766e_52%,#0f5f70_100%)] px-6 py-5 text-white">
          <DialogHeader className="space-y-2 text-left">
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-white/90">
              <ModeIcon className="h-3.5 w-3.5" />
              {modeLabel(form.selectedMode)}
            </div>
            <DialogTitle className="text-2xl font-extrabold text-white">
              {doctor ? `Book with ${doctor.fullName}` : "Book Appointment"}
            </DialogTitle>
            <DialogDescription className="text-sm text-white/80">
              Mobile number se patient search karein. Record milne par direct continue hoga, warna pehle patient register hoga.
            </DialogDescription>
          </DialogHeader>
        </div>

        <div className="space-y-6 p-6">
          {doctor ? (
            <div className="grid gap-3 rounded-2xl border border-[#d7e7e3] bg-[#f7fbfa] p-4 md:grid-cols-[1fr_auto] md:items-center">
              <div>
                <p className="text-lg font-bold text-[#0f172a]">{doctor.fullName}</p>
                <div className="mt-1 flex flex-wrap items-center gap-3 text-sm text-[#5f7480]">
                  <span className="inline-flex items-center gap-1.5">
                    <Stethoscope className="h-4 w-4 text-[#0f766e]" />
                    {doctor.specialization}
                  </span>
                  <span>Rs {doctor.sessionFee.toLocaleString("en-IN")} / session</span>
                  <span>{doctor.sessionDurationMinutes} min</span>
                </div>
              </div>
              <div className="rounded-xl bg-white px-4 py-3 text-sm font-semibold text-[#0f766e] shadow-sm">
                {modeLabel(form.selectedMode)}
              </div>
            </div>
          ) : null}

          <section className="rounded-2xl border border-[#d7e7e3] bg-white p-5">
            <div className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-[#0f766e]" />
              <h3 className="text-base font-bold text-[#0f172a]">Step 1 · Search patient by mobile number</h3>
            </div>
            <div className="mt-4">
              <Input
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                maxLength={10}
                value={form.phoneNumber}
                onChange={(event) => onFormChange("phoneNumber", normalizePhoneInput(event.target.value))}
                placeholder="Enter 10-digit mobile number"
                aria-invalid={Boolean(phoneError)}
                className={`h-12 rounded-xl ${phoneError ? "border-red-300 focus:border-red-500 focus:ring-red-100" : "border-[#dbe8e5]"}`}
              />
            </div>
            {phoneError ? <p className="mt-2 text-sm text-red-600">{phoneError}</p> : <p className="mt-2 text-sm text-[#5f7480]">Enter the patient's 10-digit Indian mobile number. We only accept numbers starting with 6, 7, 8, or 9.</p>}
            {lookupLoading && phoneIsValid ? (
              <div className="mt-3 inline-flex items-center gap-2 text-sm text-[#5f7480]">
                <Loader2 className="h-4 w-4 animate-spin text-[#0f766e]" />
                Searching patient...
              </div>
            ) : null}
          </section>

          {lookupStatus === "found" ? (
            <section className="rounded-2xl border border-[#cce9da] bg-[#f2fbf6] p-5">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-[#0f9b63]" />
                <h3 className="text-base font-bold text-[#10352b]">Existing patient found</h3>
              </div>
              <div className="mt-3 grid gap-3 text-sm text-[#33545b] md:grid-cols-2">
                <div className="rounded-xl bg-white px-4 py-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#6a8088]">Patient Name</p>
                  <p className="mt-1 font-semibold text-[#0f172a]">{form.fullName || "Not available"}</p>
                </div>
                <div className="rounded-xl bg-white px-4 py-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#6a8088]">Mobile Number</p>
                  <p className="mt-1 font-semibold text-[#0f172a]">{form.phoneNumber}</p>
                </div>
              </div>
            </section>
          ) : null}

          {lookupStatus === "not_found" ? (
            <section className="rounded-2xl border border-[#d7e7e3] bg-[#f9fcfb] p-5">
              <div className="flex items-center gap-2">
                <UserRound className="h-4 w-4 text-[#0f766e]" />
                <h3 className="text-base font-bold text-[#0f172a]">Step 2 · Register new patient</h3>
              </div>
              <div className="mt-4 grid gap-3 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="consultation_patient_name">Patient Name</Label>
                  <Input
                    id="consultation_patient_name"
                    value={form.fullName}
                    onChange={(event) => onFormChange("fullName", event.target.value)}
                    placeholder="Enter patient name"
                    className="h-12 rounded-xl border-[#dbe8e5]"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="consultation_patient_dob">Date of Birth</Label>
                  <Input
                    id="consultation_patient_dob"
                    type="date"
                    value={form.patientDateOfBirth}
                    onChange={(event) => onFormChange("patientDateOfBirth", event.target.value)}
                    className="h-12 rounded-xl border-[#dbe8e5]"
                  />
                </div>
              </div>
              <div className="mt-4">
                <Button
                  type="button"
                  onClick={onPreparePatient}
                  disabled={!form.fullName.trim() || !form.patientDateOfBirth || lookupLoading}
                  className="h-12 rounded-xl bg-[#0f766e] px-5 text-white hover:bg-[#0d6d65]"
                >
                  {lookupLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                  {lookupLoading ? "Registering..." : "Register Patient & Continue"}
                </Button>
              </div>
            </section>
          ) : null}

          {lookupStatus === "prepared" ? (
            <section className="rounded-2xl border border-[#cce9da] bg-[#f2fbf6] p-5">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-[#0f9b63]" />
                <h3 className="text-base font-bold text-[#10352b]">New patient registered</h3>
              </div>
              <div className="mt-3 grid gap-3 text-sm text-[#33545b] md:grid-cols-2">
                <div className="rounded-xl bg-white px-4 py-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#6a8088]">Patient Name</p>
                  <p className="mt-1 font-semibold text-[#0f172a]">{form.fullName || "Not available"}</p>
                </div>
                <div className="rounded-xl bg-white px-4 py-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#6a8088]">Mobile Number</p>
                  <p className="mt-1 font-semibold text-[#0f172a]">{form.phoneNumber}</p>
                </div>
              </div>
            </section>
          ) : null}

          {canShowBookingForm ? (
            <section className="rounded-2xl border border-[#d7e7e3] bg-white p-5">
              <div className="flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-[#0f766e]" />
                <h3 className="text-base font-bold text-[#0f172a]">Step 3 · Appointment details</h3>
              </div>
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <div className="md:col-span-2">
                  <Input value={form.fullName} readOnly className="h-12 rounded-xl border-[#dbe8e5] bg-[#f8fbfa] text-[#4d6771]" />
                </div>
                <div>
                  <Input value={form.preferredSpecialty} readOnly className="h-12 rounded-xl border-[#dbe8e5] bg-[#f8fbfa] text-[#4d6771]" />
                </div>
                <div>
                  <Input
                    type="date"
                    value={form.preferredDate}
                    onChange={(event) => onFormChange("preferredDate", event.target.value)}
                    min={getTodayInputDate()}
                    className="h-12 rounded-xl border-[#dbe8e5]"
                  />
                </div>
                <div className="md:col-span-2">
                  <Textarea
                    value={form.symptoms}
                    onChange={(event) => onFormChange("symptoms", event.target.value)}
                    placeholder="Describe symptoms or reason for consultation"
                    className="min-h-[96px] rounded-xl border-[#dbe8e5]"
                  />
                </div>
                <div className="md:col-span-2">
                  <SearchableTimeSelect
                    value={form.preferredTime}
                    onValueChange={(value) => onFormChange("preferredTime", value)}
                    options={consultationSlots}
                    placeholder={consultationSlotsLoading ? "Loading slots..." : "Select appointment slot"}
                    emptyText={consultationSlotsLoading ? "Loading slots..." : "No slots loaded yet."}
                    disabled={consultationSlotsLoading}
                    className="h-12 rounded-xl border-[#dbe8e5]"
                  />
                </div>
                {form.selectedMode === "video" && pricingSummary ? (
                  <div className="md:col-span-2 rounded-2xl border border-[#cfe7e2] bg-[#f5fbfa] p-4">
                    <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-sm font-semibold text-[#0f172a]">
                          <Wallet className="h-4 w-4 text-[#0f766e]" />
                          Wallet Balance
                        </div>
                        <p className="text-lg font-bold text-[#0f172a]">
                          {walletLoading ? "Loading..." : formatMoney(walletBalance)}
                        </p>
                        <p className="text-sm font-medium text-[#0f172a]">
                          {pricingSummary.label}: {formatMoney(pricingSummary.amount)}
                        </p>
                        <p className="text-xs text-[#5f7480]">{pricingSummary.helper}</p>
                        {hasInsufficientWallet ? (
                          <p className="text-sm font-semibold text-amber-700">
                            Wallet balance is insufficient. Please recharge to continue with this video booking.
                          </p>
                        ) : null}
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => onRechargeOpenChange(!rechargeOpen)}
                        className=""
                      >
                        <IndianRupee className="mr-2 h-4 w-4" />
                        Recharge Wallet
                      </Button>
                    </div>
                  </div>
                ) : null}
              </div>
              <div className="mt-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <p className="text-sm text-[#5f7480]">
                  Available time slots load automatically after you select a date. If no slot is selected, the backend will use the first available slot.
                </p>
                <Button
                  type="button"
                  onClick={shouldRechargeFirst ? () => onRechargeOpenChange(true) : onSubmit}
                  disabled={!canSubmit || consultationSubmitting}
                  className="h-12 rounded-xl bg-[#0f766e] px-6 text-white hover:bg-[#0d6d65]"
                >
                  {consultationSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ModeIcon className="mr-2 h-4 w-4" />}
                  {consultationSubmitting
                    ? "Booking..."
                    : shouldRechargeFirst
                      ? "Recharge Wallet First"
                      : `Book ${form.selectedMode === "video" ? "Video" : "Chat"} Appointment`}
                </Button>
              </div>
            </section>
          ) : null}
        </div>
      </DialogContent>
      <Dialog open={rechargeOpen} onOpenChange={onRechargeOpenChange}>
        <DialogContent className="top-[calc(50%+2.5rem)] max-h-[calc(100vh-8rem)] w-[calc(100vw-1.5rem)] max-w-lg overflow-y-auto rounded-[28px] border border-[#d7e7e3] bg-white sm:w-full">
          <DialogHeader>
            <DialogTitle>Recharge Wallet</DialogTitle>
              <DialogDescription>
                Recharge karke hi video consultation book karein. Charge booking par nahi, call start par hoga.
              </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4">
            <div className="space-y-2">
              <Label htmlFor="landing_wallet_amount">Amount</Label>
              <Input
                id="landing_wallet_amount"
                type="number"
                min="1"
                value={rechargeAmount}
                onChange={(event) => onRechargeAmountChange(event.target.value)}
                className="h-12 rounded-xl border-[#dbe8e5]"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="landing_wallet_reference">Payment Reference</Label>
              <Input
                id="landing_wallet_reference"
                value={rechargeReference}
                onChange={(event) => onRechargeReferenceChange(event.target.value)}
                placeholder="Enter payment reference id"
                className="h-12 rounded-xl border-[#dbe8e5]"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => onRechargeOpenChange(false)}>
                Cancel
              </Button>
              <Button type="button" onClick={onRecharge} disabled={recharging}>
                {recharging ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <IndianRupee className="mr-2 h-4 w-4" />}
                {recharging ? "Recharging..." : "Recharge Now"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </Dialog>
  );
}
