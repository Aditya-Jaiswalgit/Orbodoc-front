import { useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import { AlertCircle, IndianRupee, MessageSquare, Video, Wallet } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { AppointmentFields } from "@/components/patients/book-appointment/AppointmentFields";
import type { ConsultationMode, DoctorOption } from "@/components/patients/book-appointment/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { API_ROOT } from "@/config/api";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { startPatientWalletRecharge } from "@/lib/patientWalletRecharge";

type MarketplaceDoctor = DoctorOption & {
  clinicId: string;
};

const getStartOfToday = () => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
};

export default function PatientConsultationBookingPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { toast } = useToast();
  const { token, user } = useAuth();

  const requestedDoctorId = searchParams.get("doctorId") || "";
  const requestedClinicId = searchParams.get("clinicId") || "";
  const requestedMode = (searchParams.get("mode") || "video").toLowerCase();
  const isChatRequest = requestedMode === "chat";

  const patientId = String(
    user?.patient_id ??
      user?.user_id ??
      user?.id ??
      "",
  ).trim();

  const [appointmentType, setAppointmentType] = useState("NEW");
  const [consultationMode, setConsultationMode] = useState<ConsultationMode>("video");
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const [selectedTime, setSelectedTime] = useState("");
  const [selectedDoctor, setSelectedDoctor] = useState(requestedDoctorId);
  const [doctorSearch, setDoctorSearch] = useState("");
  const [doctorPopoverOpen, setDoctorPopoverOpen] = useState(false);
  const [notes, setNotes] = useState("");
  const [symptoms, setSymptoms] = useState("");
  const [doctors, setDoctors] = useState<MarketplaceDoctor[]>([]);
  const [availableSlots, setAvailableSlots] = useState<string[]>([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [walletBalance, setWalletBalance] = useState(0);
  const [rechargeOpen, setRechargeOpen] = useState(false);
  const [rechargeAmount, setRechargeAmount] = useState("500");
  const [recharging, setRecharging] = useState(false);

  useEffect(() => {
    setConsultationMode("video");
    if (isChatRequest) {
      setNotes((current) =>
        current.includes("Preferred mode: Chat")
          ? current
          : [current.trim(), "Preferred mode: Chat"].filter(Boolean).join("\n"),
      );
    }
  }, [isChatRequest]);

  useEffect(() => {
    let active = true;

    const loadDoctors = async () => {
      setLoadingDoctors(true);
      try {
        const response = await fetch(`${API_ROOT}/doctors/marketplace?limit=200`);
        const result = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(result?.message || "Failed to load doctors");
        }

        const rows = Array.isArray(result?.data) ? result.data : [];
        const normalized = rows.map((doctor: Record<string, unknown>) => ({
          id: String(doctor.id ?? ""),
          clinicId: String(doctor.clinic_id ?? requestedClinicId ?? ""),
          name: String(doctor.full_name ?? doctor.name ?? "Doctor"),
          department: String(doctor.specialization ?? doctor.department ?? "General Physician"),
          doctorType: String(doctor.doctor_type ?? ""),
          consultationFee:
            doctor.consultation_fee == null ? 0 : Number(doctor.consultation_fee),
          videoRatePerMinute:
            doctor.video_rate_per_minute == null ? 0 : Number(doctor.video_rate_per_minute),
          availableDays: String(doctor.available_days ?? doctor.availableDays ?? ""),
        }));

        if (!active) return;
        setDoctors(normalized);

        if (requestedDoctorId && normalized.some((doctor) => doctor.id === requestedDoctorId)) {
          setSelectedDoctor(requestedDoctorId);
        }
      } catch (error) {
        if (!active) return;
        toast({
          title: "Error",
          description: error instanceof Error ? error.message : "Failed to load doctors",
          variant: "destructive",
        });
      } finally {
        if (active) setLoadingDoctors(false);
      }
    };

    void loadDoctors();
    return () => {
      active = false;
    };
  }, [requestedClinicId, requestedDoctorId, toast]);

  useEffect(() => {
    let active = true;

    const loadWallet = async () => {
      if (!token) return;
      try {
        const response = await fetch(`${API_ROOT}/wallet/balance`, {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok || !result?.success) {
          throw new Error(result?.message || "Failed to load wallet balance");
        }
        if (!active) return;
        setWalletBalance(Number(result?.data?.balance || 0));
      } catch (error) {
        if (!active) return;
        toast({
          title: "Error",
          description: error instanceof Error ? error.message : "Failed to load wallet balance",
          variant: "destructive",
        });
      }
    };

    void loadWallet();
    return () => {
      active = false;
    };
  }, [toast, token]);

  useEffect(() => {
    if (!selectedDoctor || !selectedDate) {
      setAvailableSlots([]);
      return;
    }

    let active = true;

    const loadSlots = async () => {
      setLoadingSlots(true);
      try {
        const slotParams = new URLSearchParams({
          doctor_id: selectedDoctor,
          date: format(selectedDate, "yyyy-MM-dd"),
        });
        if (selectedDoctorInfo?.clinicId) {
          slotParams.append("clinic_id", selectedDoctorInfo.clinicId);
        }
        const response = await fetch(
          `${API_ROOT}/appointments/slots?${slotParams.toString()}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          },
        );
        const result = await response.json().catch(() => ({}));
        if (!response.ok || !result?.success) {
          throw new Error(result?.message || "Failed to load time slots");
        }

        const slots = Array.isArray(result?.data?.slots)
          ? result.data.slots
          : Array.isArray(result?.slots)
            ? result.slots
            : [];

        const freeSlots = slots
          .filter((slot: any) => {
            if (typeof slot === "string") return true;
            if (typeof slot?.available === "boolean") return slot.available;
            if (typeof slot?.is_available === "boolean") return slot.is_available;
            return true;
          })
          .map((slot: any) => (typeof slot === "string" ? slot : String(slot.time ?? "")))
          .filter(Boolean);

        if (!active) return;
        setAvailableSlots(freeSlots);
        if (selectedTime && !freeSlots.includes(selectedTime)) {
          setSelectedTime("");
        }
      } catch (error) {
        if (!active) return;
        toast({
          title: "Error",
          description: error instanceof Error ? error.message : "Failed to load time slots",
          variant: "destructive",
        });
      } finally {
        if (active) setLoadingSlots(false);
      }
    };

    void loadSlots();
    return () => {
      active = false;
    };
  }, [selectedDate, selectedDoctor, selectedDoctorInfo?.clinicId, selectedTime, toast, token]);

  const filteredDoctors = useMemo(() => {
    const query = doctorSearch.trim().toLowerCase();
    if (!query) return doctors;
    return doctors.filter((doctor) => {
      const name = String(doctor.name || "").toLowerCase();
      const department = String(doctor.department || "").toLowerCase();
      return name.includes(query) || department.includes(query);
    });
  }, [doctorSearch, doctors]);

  const slotLabelMap = useMemo(
    () =>
      new Map(
        availableSlots.map((time) => [time, format(new Date(`1970-01-01T${time}`), "hh:mm a")]),
      ),
    [availableSlots],
  );

  const selectedDoctorInfo = doctors.find((doctor) => doctor.id === selectedDoctor);

  const pricingSummary = useMemo(() => {
    if (!selectedDoctorInfo || consultationMode !== "video") return null;
    return {
      label: "Consultation fee",
      helper: "Booking par charge nahi hoga. Call start hote hi consultation fee deduct hogi.",
      amount: Number(selectedDoctorInfo.consultationFee || 0),
      mode: "fixed_fee" as const,
    };
  }, [consultationMode, selectedDoctorInfo]);

  const hasInsufficientWallet =
    pricingSummary !== null &&
    pricingSummary.amount > 0 &&
    walletBalance < pricingSummary.amount;
  const availableTalkMinutes = 0;

  const formatMoney = (value: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(Number.isFinite(value) ? value : 0);

  const handleSubmit = async () => {
    if (!patientId) {
      toast({
        title: "Missing patient",
        description: "Please log in as a patient to book a consultation.",
        variant: "destructive",
      });
      return;
    }
    if (!selectedDoctorInfo?.clinicId) {
      toast({
        title: "Missing clinic",
        description: "Selected doctor clinic details are unavailable.",
        variant: "destructive",
      });
      return;
    }
    if (!selectedDoctor || !selectedDate || !selectedTime) {
      toast({
        title: "Missing details",
        description: "Please choose doctor, date, and time slot.",
        variant: "destructive",
      });
      return;
    }
    if (selectedDate < getStartOfToday()) {
      toast({
        title: "Invalid date",
        description: "Appointment date cannot be in the past. Please choose today or a future date.",
        variant: "destructive",
      });
      return;
    }
    if (consultationMode === "video" && hasInsufficientWallet) {
      setRechargeOpen(true);
      toast({
        title: "Recharge required",
        description: "Please recharge your wallet before booking this video consultation.",
        variant: "destructive",
      });
      return;
    }

    try {
      setSubmitting(true);
      const response = await fetch(`${API_ROOT}/appointments`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          clinic_id: Number(selectedDoctorInfo.clinicId),
          patient_id: Number(patientId),
          doctor_id: Number(selectedDoctor),
          appointment_date: format(selectedDate, "yyyy-MM-dd"),
          appointment_time: selectedTime,
          consultation_mode: consultationMode,
          duration_minutes: 30,
          type: appointmentType,
          booking_source: "patient_app",
          reason: appointmentType,
          symptoms,
          notes,
        }),
      });

      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result?.success) {
        throw new Error(result?.message || "Failed to book consultation");
      }

      toast({
        title: "Consultation booked",
        description: `Your appointment is scheduled for ${format(selectedDate, "dd MMM yyyy")} at ${slotLabelMap.get(selectedTime) || selectedTime}.`,
      });
      navigate("/appointments");
    } catch (error) {
      toast({
        title: "Booking failed",
        description: error instanceof Error ? error.message : "Failed to book consultation",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleRechargeWallet = async () => {
    const amount = Number(rechargeAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      toast({
        title: "Invalid amount",
        description: "Please enter a valid recharge amount.",
        variant: "destructive",
      });
      return;
    }

    if (!token) {
      toast({
        title: "Login required",
        description: "Please login again to recharge your wallet.",
        variant: "destructive",
      });
      return;
    }

    try {
      setRecharging(true);
      await startPatientWalletRecharge({
        amount,
        token,
        patientName: user?.full_name,
        patientEmail: user?.email,
        patientPhone: user?.phone,
        onSuccess: async ({ balance }) => {
          setWalletBalance(balance);
          setRechargeOpen(false);
          toast({
            title: "Wallet recharged",
            description: "Wallet balance updated successfully.",
          });
        },
      });
    } catch (error) {
      toast({
        title: "Recharge failed",
        description:
          error instanceof Error ? error.message : "Failed to recharge wallet",
        variant: "destructive",
      });
    } finally {
      setRecharging(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-4xl space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {isChatRequest ? <MessageSquare className="h-5 w-5 text-teal-600" /> : <Video className="h-5 w-5 text-teal-600" />}
              Book Consultation
            </CardTitle>
            <CardDescription>
              Select slot details for your doctor and confirm the appointment.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {isChatRequest ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                Chat consultations are not live yet. We have kept your preference and prefilled this as a video consultation for now.
              </div>
            ) : null}
            {!selectedDoctorInfo && requestedDoctorId && !loadingDoctors ? (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                <div className="flex items-start gap-2">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>Selected doctor was not found in the current booking list. Please choose another doctor.</span>
                </div>
              </div>
            ) : null}

            <AppointmentFields
              appointmentType={appointmentType as any}
              availableSlots={availableSlots}
              consultationMode={consultationMode}
              doctorPopoverOpen={doctorPopoverOpen}
              doctorSearch={doctorSearch}
              filteredDoctors={filteredDoctors}
              loadingDoctors={loadingDoctors}
              loadingSlots={loadingSlots}
              notes={notes}
              selectedDate={selectedDate}
              selectedDoctor={selectedDoctor}
              selectedDoctorInfo={selectedDoctorInfo}
              selectedTime={selectedTime}
              setAppointmentType={(value) => setAppointmentType(value)}
              setConsultationMode={setConsultationMode}
              setDoctorPopoverOpen={setDoctorPopoverOpen}
              setDoctorSearch={setDoctorSearch}
              setNotes={setNotes}
              setSelectedDate={setSelectedDate}
              setSelectedDoctor={setSelectedDoctor}
              setSelectedTime={setSelectedTime}
              setSymptoms={setSymptoms}
              slotLabelMap={slotLabelMap}
              symptoms={symptoms}
            />

            {consultationMode === "video" ? (
              <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                      <Wallet className="h-4 w-4 text-primary" />
                      Wallet Balance
                    </div>
                    <p className="text-lg font-semibold text-foreground">{formatMoney(walletBalance)}</p>
                    {pricingSummary ? (
                      <>
                        <p className="text-sm font-medium text-foreground">
                          {pricingSummary.label}: {formatMoney(pricingSummary.amount)}
                        </p>
                        <p className="text-xs text-muted-foreground">{pricingSummary.helper}</p>
                      </>
                    ) : null}
                    {hasInsufficientWallet ? (
                      <p className="text-sm font-medium text-red-600">
                        Wallet balance is insufficient. Please recharge to continue with this video booking.
                      </p>
                    ) : null}
                  </div>
                  <Button type="button" variant="outline" onClick={() => setRechargeOpen(true)}>
                    <IndianRupee className="mr-2 h-4 w-4" />
                    Recharge Wallet
                  </Button>
                </div>
              </div>
            ) : null}

            <div className="flex justify-end gap-3 border-t pt-4">
              <Button type="button" variant="outline" onClick={() => navigate(-1)}>
                Cancel
              </Button>
              <Button
                type="button"
                onClick={() => void handleSubmit()}
                disabled={submitting}
              >
                {submitting ? "Booking..." : "Confirm Consultation"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <Dialog open={rechargeOpen} onOpenChange={setRechargeOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Recharge Wallet</DialogTitle>
            <DialogDescription>
              Wallet balance kam hai. Video consultation continue karne ke liye recharge karein.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="recharge_amount">Amount</Label>
              <Input
                id="recharge_amount"
                type="number"
                min="1"
                value={rechargeAmount}
                onChange={(event) => setRechargeAmount(event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Secure online payment</Label>
              <p className="rounded-xl border bg-muted/40 px-3 py-3 text-sm text-muted-foreground">
                Razorpay checkout khulega jahan aap UPI, card, ya net banking se payment complete kar sakte hain.
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setRechargeOpen(false)}>
                Cancel
              </Button>
              <Button type="button" onClick={() => void handleRechargeWallet()} disabled={recharging}>
                {recharging ? "Recharging..." : "Recharge"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
