import { useEffect, useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { BadgeCheck, HeartHandshake, Loader2, MapPin, ShieldCheck, UserRound } from "lucide-react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { z } from "zod";
import { AuthFonts } from "@/components/auth/AuthFonts";
import { AuthLeftPanel } from "@/components/auth/AuthLeftPanel";
import { RegistrationBrandLogo } from "@/components/auth/RegistrationBrandLogo";
import { SearchableDropdown } from "@/components/landing/doctorSearch";
import { AnimatedHomeLink } from "@/components/auth/AnimatedHomeLink";
import { useIndiaLocations } from "@/components/patients/add-patient/useIndiaLocations";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { SearchableDatePicker } from "@/components/ui/searchable-date-picker";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { API_ROOT } from "@/config/api";
import { bloodGroups } from "@/data/mockPatientData";
import { useAuth } from "@/contexts/AuthContext";
import {
  isTenDigitPhone,
  TEN_DIGIT_PHONE_MESSAGE,
} from "@/utils/phoneValidation";

const patientSchema = z
  .object({
    fullName: z.string().min(2, "Name is required").max(100, "Name is too long"),
    phone: z
      .string()
      .trim()
      .refine(isTenDigitPhone, TEN_DIGIT_PHONE_MESSAGE),
    gender: z.enum(["Male", "Female", "Other"], { required_error: "Gender is required" }),
    dateOfBirth: z.string().min(1, "Date of birth is required"),
    bloodGroup: z.string().optional(),
    city: z.string().min(2, "City is required").max(100, "City is too long"),
    state: z.string().min(2, "State is required").max(100, "State is too long"),
    password: z.string().min(8, "Password must be at least 8 characters long"),
    confirmPassword: z.string().min(1, "Confirm password is required"),
  })
  .superRefine((data, ctx) => {
    if (data.password !== data.confirmPassword) {
      ctx.addIssue({
        code: "custom",
        message: "Passwords do not match",
        path: ["confirmPassword"],
      });
    }
  });

type PublicPatientRegisterValues = z.infer<typeof patientSchema>;

const patientFeatures = [
  { text: "Quick signup with only the details needed for patient access.", icon: <ShieldCheck className="h-4 w-4" /> },
  { text: "Keep your profile ready for appointments and reports.", icon: <HeartHandshake className="h-4 w-4" /> },
];

export default function PublicPatientRegister() {
  const navigate = useNavigate();
  const { loginPatient } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [selectedStateId, setSelectedStateId] = useState("");

  const defaultValues = useMemo<PublicPatientRegisterValues>(
    () => ({
      fullName: "",
      phone: "",
      gender: "Male",
      dateOfBirth: "",
      bloodGroup: "",
      city: "",
      state: "",
      password: "",
      confirmPassword: "",
    }),
    [],
  );

  const form = useForm<PublicPatientRegisterValues>({
    resolver: zodResolver(patientSchema),
    defaultValues,
    mode: "onChange",
    reValidateMode: "onChange",
  });
  const { citiesLoading, indiaCities, indiaStates, setIndiaCities, statesLoading } =
    useIndiaLocations(true, selectedStateId);

  useEffect(() => {
    form.reset(defaultValues);
  }, [defaultValues, form]);

  const handleStateChange = (stateId: string) => {
    const selectedState = indiaStates.find((state) => String(state.id) === stateId);
    setSelectedStateId(stateId);
    setIndiaCities([]);
    form.setValue("state", selectedState?.state_name || "", { shouldDirty: true, shouldValidate: true });
    form.setValue("city", "", { shouldDirty: true, shouldValidate: true });
  };

  const handleCityChange = (cityId: string) => {
    const selectedCity = indiaCities.find((city) => String(city.id) === cityId);
    form.setValue("city", selectedCity?.city_name || "", { shouldDirty: true, shouldValidate: true });
  };

  const selectedCityId = indiaCities.find((city) => city.city_name === form.watch("city"))?.id ?? "";

  const handleSubmit = async (values: PublicPatientRegisterValues) => {
    setLoading(true);
    setError("");
    setSuccessMessage("");

    try {
      const response = await fetch(`${API_ROOT}/doctors/register-patient`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: values.fullName.trim(),
          phone: values.phone.trim(),
          gender: values.gender,
          date_of_birth: values.dateOfBirth,
          blood_group: values.bloodGroup || null,
          city: values.city.trim(),
          state: values.state.trim(),
          password: values.password,
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(result?.message || "Patient registration failed");
      }

      setSuccessMessage("Patient registration completed. Opening your dashboard...");
      try {
        await loginPatient(values.phone, values.password);
        form.reset(defaultValues);
        navigate("/dashboard", {
          replace: true,
          state: { registrationSuccess: true },
        });
      } catch {
        form.reset(defaultValues);
        setError(
          "Registration completed, but automatic login failed. Please log in with your mobile number and password.",
        );
      }
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Patient registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <AuthFonts />
      <div className="grid items-stretch bg-[#f8fafb] lg:grid-cols-[1fr_0.92fr]">
        <AuthLeftPanel
          logo={<RegistrationBrandLogo label="Patient Portal" />}
          title={
            <>
              Register
              <br />
              as a
              <br />
              <em className="text-[#6ee7b7]">patient.</em>
            </>
          }
          subtitle="A short and simple patient form with only the most important onboarding details."
          features={patientFeatures}
          footer={<div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white/70">Fast signup, less friction, and patient portal access in one step.</div>}
        />

        <div className="flex flex-col justify-start bg-[#f8fafb] px-4 py-4 sm:px-6 md:px-8 md:py-5 xl:px-12 lg:py-5">
          <div className="mx-auto w-full max-w-[640px]">
            <div className="mb-4 flex flex-wrap items-center gap-3">
              <AnimatedHomeLink />
            </div>

            <div className="rounded-[28px] border border-white/70 bg-white/95 p-5 shadow-[0_30px_80px_-30px_rgba(15,23,42,0.25)] backdrop-blur-xl sm:p-6">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-700">
                  <BadgeCheck className="h-4 w-4" />
                  Patient Onboarding
                </div>
                <h2 className="mt-4 text-2xl font-bold text-slate-900 sm:text-3xl">Register as Patient</h2>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  Fill only the important details and create your login password.
                </p>
              </div>

              {error ? <p className="mt-5 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">{error}</p> : null}
              {successMessage ? <p className="mt-5 rounded-2xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{successMessage}</p> : null}

              <Form {...form}>
                <form onSubmit={form.handleSubmit(handleSubmit)} className="mt-6 space-y-5" noValidate>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 [&>div]:min-w-0">
                    <FormField
                      control={form.control}
                      name="fullName"
                      render={({ field }) => (
                        <FormItem className="col-span-1 sm:col-span-2">
                          <FormLabel>Full Name <span className="text-red-500">*</span></FormLabel>
                          <FormControl>
                            <Input placeholder="Enter patient name" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="phone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Mobile Number <span className="text-red-500">*</span></FormLabel>
                          <FormControl>
                            <Input placeholder="9876543210" maxLength={10} {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="dateOfBirth"
                      render={({ field, fieldState }) => (
                        <FormItem>
                          <FormLabel>Date of Birth <span className="text-red-500">*</span></FormLabel>
                          <FormControl>
                            <SearchableDatePicker
                              value={field.value}
                              onValueChange={field.onChange}
                              placeholder="Select date of birth"
                              fromYear={1900}
                              toYear={new Date().getFullYear()}
                              maxDate={new Date()}
                              invalid={Boolean(fieldState.error)}
                              className="h-12 rounded-xl border-slate-200 bg-slate-50/70"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="gender"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Gender <span className="text-red-500">*</span></FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select gender" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="Male">Male</SelectItem>
                              <SelectItem value="Female">Female</SelectItem>
                              <SelectItem value="Other">Other</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="bloodGroup"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Blood Group</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select blood group" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {bloodGroups.map((group) => (
                                <SelectItem key={group} value={group}>
                                  {group}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="state"
                      render={({ fieldState }) => (
                        <FormItem>
                          <FormLabel>State <span className="text-red-500">*</span></FormLabel>
                          <SearchableDropdown
                            value={selectedStateId}
                            onChange={handleStateChange}
                            icon={MapPin}
                            invalid={Boolean(fieldState.error)}
                            disabled={statesLoading}
                            placeholder={statesLoading ? "Loading states..." : "Select state"}
                            searchPlaceholder="Search state / UT..."
                            options={indiaStates.map((state) => ({ value: String(state.id), label: state.state_name }))}
                          />
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="city"
                      render={({ fieldState }) => (
                        <FormItem>
                          <FormLabel>City <span className="text-red-500">*</span></FormLabel>
                          <SearchableDropdown
                            value={String(selectedCityId)}
                            onChange={handleCityChange}
                            icon={MapPin}
                            invalid={Boolean(fieldState.error)}
                            disabled={!selectedStateId || citiesLoading}
                            placeholder={!selectedStateId ? "Select state first" : citiesLoading ? "Loading cities..." : "Select city"}
                            searchPlaceholder="Search city..."
                            options={indiaCities.map((city) => ({ value: String(city.id), label: city.city_name }))}
                          />
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="password"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Password <span className="text-red-500">*</span></FormLabel>
                          <FormControl>
                            <Input type="password" placeholder="Create password" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="confirmPassword"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Confirm Password <span className="text-red-500">*</span></FormLabel>
                          <FormControl>
                            <Input type="password" placeholder="Confirm password" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center">
                    <button
                      type="submit"
                      disabled={loading}
                      className="inline-flex min-w-[180px] items-center justify-center rounded-xl bg-gradient-to-r from-[#059669] to-[#0d9488] px-6 py-3 text-sm font-semibold text-white shadow-[0_4px_20px_rgba(5,150,105,0.3)] transition-all hover:-translate-y-0.5 hover:shadow-[0_8px_30px_rgba(5,150,105,0.4)] disabled:cursor-not-allowed disabled:opacity-70"
                    >
                      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Create Patient Profile"}
                    </button>
                    <Link to="/login" className="text-sm font-semibold text-teal-700 transition hover:text-teal-800">
                      Already registered? Login
                    </Link>
                  </div>
                </form>
              </Form>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
