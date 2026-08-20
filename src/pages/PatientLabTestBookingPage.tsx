import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, CheckCircle2, Copy, FlaskConical, Loader2, MapPin } from "lucide-react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { API_ROOT } from "@/config/api";
import {
  isTenDigitPhone,
  normalizePhoneInput,
  TEN_DIGIT_PHONE_MESSAGE,
} from "@/utils/phoneValidation";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { SearchableDatePicker } from "@/components/ui/searchable-date-picker";

type LookupPayload = {
  full_name?: string;
  phone?: string;
  email?: string;
  address?: string;
  city?: string;
  state?: string;
};

type BookingSuccess = {
  open: boolean;
  patientName: string;
  phone: string;
  clinicName: string;
  testName: string;
  generatedPassword: string | null;
};

const defaultSuccess: BookingSuccess = {
  open: false,
  patientName: "",
  phone: "",
  clinicName: "",
  testName: "",
  generatedPassword: null,
};

export default function PatientLabTestBookingPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const { toast } = useToast();

  const clinicId = searchParams.get("clinicId") || "";
  const testId = searchParams.get("testId") || "";
  const clinicName = searchParams.get("clinicName") || "Selected Lab";
  const testName = searchParams.get("testName") || "Selected Test";
  const city = searchParams.get("city") || "";
  const state = searchParams.get("state") || "";
  const price = searchParams.get("price") || "";
  const homeCollection = searchParams.get("homeCollection") === "1";

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [preferredDate, setPreferredDate] = useState("");
  const [notes, setNotes] = useState("");
  const [lookupLoading, setLookupLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState<BookingSuccess>(defaultSuccess);
  const [passwordCopied, setPasswordCopied] = useState(false);

  useEffect(() => {
    setFullName(
      String(user?.full_name || user?.fullName || user?.name || "").trim(),
    );
    setPhone(normalizePhoneInput(user?.phone));
    setEmail(String(user?.email || "").trim());
  }, [user]);

  const canLookup = useMemo(() => isTenDigitPhone(phone), [phone]);
  const phoneError = phone && !canLookup ? TEN_DIGIT_PHONE_MESSAGE : "";

  const handleLookup = async () => {
    if (!canLookup) {
      return;
    }

    try {
      setLookupLoading(true);
      const response = await fetch(`${API_ROOT}/public/labs/patient-lookup?phone=${encodeURIComponent(phone)}`);
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result?.success) {
        throw new Error(result?.message || "Failed to search patient");
      }

      const payload = (result?.data?.data || result?.data || null) as LookupPayload | null;
      if (payload) {
        setFullName((current) => current || String(payload.full_name || "").trim());
        setEmail((current) => current || String(payload.email || "").trim());
        toast({
          title: "Patient found",
          description: "Existing patient details have been loaded.",
        });
      } else {
        toast({
          title: "No patient found",
          description: "We will create a new patient profile at booking time.",
        });
      }
    } catch (error) {
      toast({
        title: "Lookup failed",
        description: error instanceof Error ? error.message : "Failed to search patient",
        variant: "destructive",
      });
    } finally {
      setLookupLoading(false);
    }
  };

  const handleCopyPassword = async () => {
    if (!success.generatedPassword) return;
    try {
      await navigator.clipboard.writeText(success.generatedPassword);
      setPasswordCopied(true);
      toast({ title: "Password copied" });
      window.setTimeout(() => setPasswordCopied(false), 1500);
    } catch {
      toast({
        title: "Copy failed",
        description: "Unable to copy the password.",
        variant: "destructive",
      });
    }
  };

  const handleSubmit = async () => {
    if (!clinicId || !testId) {
      toast({
        title: "Missing lab selection",
        description: "Please select a lab test again from the landing page.",
        variant: "destructive",
      });
      return;
    }

    if (!fullName.trim() || !canLookup) {
      toast({
        title: "Missing details",
        description: "Please enter patient name and valid mobile number.",
        variant: "destructive",
      });
      return;
    }

    try {
      setSubmitting(true);
      const response = await fetch(`${API_ROOT}/public/labs/book-test`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clinic_id: Number(clinicId),
          lab_test_id: Number(testId),
          full_name: fullName.trim(),
          phone: phone.trim(),
          email: email.trim(),
          preferred_date: preferredDate || null,
          notes: notes.trim(),
          home_collection: homeCollection ? 1 : 0,
          city,
          state,
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result?.success) {
        throw new Error(result?.message || "Failed to book lab test");
      }

      const payload = result?.data || {};
      setSuccess({
        open: true,
        patientName: payload?.patient?.full_name || fullName.trim(),
        phone: payload?.patient?.phone || phone.trim(),
        clinicName: payload?.clinic?.name || clinicName,
        testName: payload?.lab_test?.test_name || testName,
        generatedPassword: payload?.login_credentials?.password || null,
      });
      toast({
        title: "Lab test booked",
        description: "Your lab test request has been submitted successfully.",
      });
    } catch (error) {
      toast({
        title: "Booking failed",
        description: error instanceof Error ? error.message : "Failed to book lab test",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafb] px-4 py-6 sm:px-6 md:px-8">
      <div className="mx-auto max-w-4xl">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#d8e3ea] bg-white px-4 py-2 text-sm font-medium text-[#0f1923] transition hover:border-[#059669] hover:text-[#059669]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>

        <div className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
          <div className="rounded-[28px] border border-[#d5e7e3] bg-[linear-gradient(135deg,#0b1727_0%,#0f766e_100%)] p-6 text-white">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide">
              <FlaskConical className="h-4 w-4" />
              Individual Lab Booking
            </div>
            <h1 className="mt-4 text-3xl font-extrabold">Book your lab test</h1>
            <p className="mt-3 text-sm leading-7 text-white/80">
              Select test, verify patient mobile number, and submit your lab booking request in a few quick steps.
            </p>

            <div className="mt-6 rounded-2xl border border-white/15 bg-white/10 p-4">
              <p className="text-xs font-bold uppercase text-white/60">Selected Lab</p>
              <h2 className="mt-2 text-xl font-bold">{clinicName}</h2>
              <div className="mt-2 flex items-start gap-2 text-sm text-white/80">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{[city, state].filter(Boolean).join(", ") || "Location not available"}</span>
              </div>
            </div>

            <div className="mt-4 rounded-2xl border border-white/15 bg-white/10 p-4">
              <p className="text-xs font-bold uppercase text-white/60">Selected Test</p>
              <h3 className="mt-2 text-lg font-bold">{testName}</h3>
              <p className="mt-2 text-sm text-white/80">
                {price ? `Estimated price: ₹${price}` : "Price will be confirmed by the lab."}
              </p>
              <p className="mt-1 text-xs text-white/65">
                {homeCollection ? "Home collection available" : "Center visit booking"}
              </p>
            </div>
          </div>

          <div className="rounded-[28px] border border-white/70 bg-white/95 p-5 shadow-[0_30px_80px_-30px_rgba(15,23,42,0.25)] sm:p-6">
            {success.open ? (
              <div className="space-y-4">
                <div className="flex items-center gap-3 rounded-2xl border border-emerald-100 bg-emerald-50 px-4 py-4 text-emerald-700">
                  <CheckCircle2 className="h-6 w-6 shrink-0" />
                  <div>
                    <p className="font-semibold">Lab test booked successfully</p>
                    <p className="text-sm">{success.testName} booked at {success.clinicName}</p>
                  </div>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
                  <p><span className="font-semibold text-slate-900">Patient:</span> {success.patientName}</p>
                  <p className="mt-1"><span className="font-semibold text-slate-900">Mobile:</span> {success.phone}</p>
                </div>
                {success.generatedPassword ? (
                  <div className="rounded-2xl border border-[#cce9da] bg-[#f2fbf6] p-4">
                    <p className="font-semibold text-[#0f766e]">New patient login created</p>
                    <p className="mt-2 text-sm text-slate-700">Please save this password for patient login.</p>
                    <div className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-white px-4 py-3">
                      <p className="text-lg font-bold tracking-[0.08em] text-slate-900">{success.generatedPassword}</p>
                      <button type="button" onClick={handleCopyPassword} className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-slate-50">
                        {passwordCopied ? <CheckCircle2 className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                ) : null}
                <div className="flex gap-3">
                  <Link to="/login" className="inline-flex items-center justify-center rounded-xl bg-[#0f766e] px-5 py-3 text-sm font-semibold text-white">
                    Go to Login
                  </Link>
                  <button type="button" onClick={() => navigate("/")} className="inline-flex items-center justify-center rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700">
                    Back to Home
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div>
                  <h2 className="text-2xl font-bold text-slate-900">Patient details</h2>
                  <p className="mt-2 text-sm text-slate-600">
                    Search by mobile number to reuse an existing patient profile, or continue to create a new one.
                  </p>
                </div>

                <div className="mt-5 space-y-4">
                  <div>
                    <label className="mb-1.5 block text-sm font-semibold text-slate-700">Patient Mobile Number</label>
                    <div className="flex gap-3">
                      <input
                        type="tel"
                        inputMode="numeric"
                        maxLength={10}
                        aria-invalid={Boolean(phoneError)}
                        className={`w-full rounded-2xl border bg-white px-4 py-2.5 text-slate-900 outline-none transition focus:ring-4 ${
                          phoneError
                            ? "border-red-300 focus:border-red-500 focus:ring-red-100"
                            : "border-slate-200 focus:border-teal-500 focus:ring-teal-100"
                        }`}
                        placeholder="9876543210"
                        value={phone}
                        onChange={(event) =>
                          setPhone(normalizePhoneInput(event.target.value))
                        }
                      />
                      <button
                        type="button"
                        onClick={() => void handleLookup()}
                        disabled={lookupLoading}
                        className="inline-flex min-w-[120px] items-center justify-center rounded-xl border border-teal-200 bg-teal-50 px-4 py-2.5 text-sm font-semibold text-teal-700 disabled:opacity-60"
                      >
                        {lookupLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Lookup"}
                      </button>
                    </div>
                    {phoneError ? (
                      <p className="mt-1.5 text-xs font-medium text-red-600">
                        {phoneError}
                      </p>
                    ) : null}
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-semibold text-slate-700">Patient Full Name</label>
                    <input
                      className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-slate-900 outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-100"
                      placeholder="Enter patient full name"
                      value={fullName}
                      onChange={(event) => setFullName(event.target.value)}
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-semibold text-slate-700">Email</label>
                    <input
                      className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-slate-900 outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-100"
                      type="email"
                      placeholder="Optional email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-semibold text-slate-700">Preferred Date</label>
                    <SearchableDatePicker
                      value={preferredDate}
                      onValueChange={setPreferredDate}
                      placeholder="Select preferred date"
                      fromYear={new Date().getFullYear()}
                      toYear={new Date().getFullYear() + 5}
                      minDate={new Date(new Date().setHours(0, 0, 0, 0))}
                      className="h-12 rounded-2xl border-slate-200 bg-white px-4 text-slate-900 hover:bg-white focus:border-teal-500 focus:ring-4 focus:ring-teal-100"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-semibold text-slate-700">Notes</label>
                    <textarea
                      className="min-h-[110px] w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-900 outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-100"
                      placeholder="Add symptoms or special instructions"
                      value={notes}
                      onChange={(event) => setNotes(event.target.value)}
                    />
                  </div>

                  <div className="flex gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => void handleSubmit()}
                      disabled={submitting}
                      className="inline-flex min-w-[180px] items-center justify-center rounded-xl bg-gradient-to-r from-[#059669] to-[#0d9488] px-6 py-3 text-sm font-semibold text-white disabled:opacity-70"
                    >
                      {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Confirm Lab Booking"}
                    </button>
                    <Link to="/" className="inline-flex items-center justify-center rounded-xl border border-slate-200 px-6 py-3 text-sm font-semibold text-slate-700">
                      Cancel
                    </Link>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
