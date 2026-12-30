import { useEffect, useState } from "react";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { SearchableDropdown } from "@/components/landing/doctorSearch";
import { Building2, MapPin } from "lucide-react";
import { FACILITY_CATEGORIES } from "@/utils/facilityHelper";
import { fetchFacilityCategories } from "@/services/api/auth/signupService";
import { normalizePhoneInput } from "@/utils/phoneValidation";
import type {
  IndiaCity,
  IndiaState,
  RegistrationErrors,
  RegistrationForm as RegistrationFormValues,
} from "@/types/auth/signup";

const inputClassName =
  "w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-[15px] text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-4 focus:ring-teal-100";

type ChangeHandler = (field: keyof RegistrationFormValues, value: string) => void;

function Field({
  label,
  value,
  onChange,
  error,
  placeholder,
  type = "text",
  required,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  placeholder?: string;
  type?: string;
  required?: boolean;
}) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-semibold text-slate-700">
        {label.replace(/\s*\*\s*$/, "")}{required ? <span className="text-red-500"> *</span> : null}
      </label>
      <input
        type={type}
        value={value}
        inputMode={type === "tel" ? "numeric" : undefined}
        maxLength={type === "tel" ? 10 : undefined}
        onChange={(event) =>
          onChange(
            type === "tel"
              ? normalizePhoneInput(event.target.value)
              : event.target.value,
          )
        }
        placeholder={placeholder}
        className={`${inputClassName} ${error ? "border-red-500 focus:border-red-500 focus:ring-red-100" : ""}`}
        aria-invalid={Boolean(error)}
        required={required}
      />
      {error && <p className="mt-1 text-[12px] text-red-500">{error}</p>}
    </div>
  );
}

export function RegistrationForm({
  error,
  isDoctor,
  isHospital = false,
  isLoading,
  values,
  errors,
  indiaStates,
  indiaCities,
  selectedStateId,
  locationsLoading,
  citiesLoading,
  showPass,
  showConfirm,
  onToggleDoctor,
  onTogglePass,
  onToggleConfirm,
  onChange,
  onStateChange,
  onCityChange,
  onSubmit,
}: {
  error: string;
  isDoctor: boolean;
  isHospital?: boolean;
  isLoading: boolean;
  values: RegistrationFormValues;
  errors: RegistrationErrors;
  indiaStates: IndiaState[];
  indiaCities: IndiaCity[];
  selectedStateId: string;
  locationsLoading: boolean;
  citiesLoading: boolean;
  showPass: boolean;
  showConfirm: boolean;
  onToggleDoctor: (checked: boolean) => void;
  onTogglePass: () => void;
  onToggleConfirm: () => void;
  onChange: ChangeHandler;
  onStateChange: (value: string) => void;
  onCityChange: (value: string) => void;
  onSubmit: (event: React.FormEvent) => void;
}) {
  const [hospitalCategories, setHospitalCategories] = useState<string[]>([
    ...FACILITY_CATEGORIES.hospital,
  ]);

  useEffect(() => {
    if (!isHospital) return;
    let active = true;
    fetchFacilityCategories("hospital")
      .then((rows) => {
        if (!active) return;
        const names = rows
          .map((item: { name?: string }) => String(item?.name || "").trim())
          .filter(Boolean);
        if (names.length > 0) setHospitalCategories(names);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [isHospital]);

  return (
    <div className="solo-doctor-register-card rounded-[28px] border border-white/70 bg-white/95 p-4 shadow-[0_30px_80px_-30px_rgba(15,23,42,0.25)] backdrop-blur-xl sm:p-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
          {isHospital ? "Register Your Hospital" : "Register Your Clinic"}
        </h1>
        <p className="mt-1 text-sm leading-5 text-slate-600">
          {isHospital ? "Complete the form below to set up your hospital account" : "Complete the form below to set up your clinic account"}
        </p>
      </div>

      <form onSubmit={onSubmit} className="mt-3 flex flex-col gap-3" noValidate>
        {error && <p className="rounded-lg bg-red-50 p-2 text-[12px] text-red-500">{error}</p>}
        <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
          <h3 className="mb-3 text-base font-semibold text-slate-900">{isHospital ? "Hospital Details" : "Clinic Details"}</h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 [&>*]:min-w-0">
            <Field label={isHospital ? "Hospital Name *" : "Clinic Name *"} value={values.clinic_name} onChange={(value) => onChange("clinic_name", value)} error={errors.clinic_name} placeholder={isHospital ? "e.g., City Care Hospital" : "e.g., Arogya Health Clinic"} required />
            <Field label={isHospital ? "Hospital Phone" : "Clinic Phone"} value={values.clinic_phone} onChange={(value) => onChange("clinic_phone", value)} error={errors.clinic_phone} placeholder="e.g., 9876543210" type="tel" required />
            <Field label={isHospital ? "Hospital Email" : "Clinic Email"} value={values.clinic_email} onChange={(value) => onChange("clinic_email", value)} error={errors.clinic_email} placeholder={isHospital ? "e.g., info@hospital.com" : "e.g., clinic@example.com"} type="email" />
            <Field label={isHospital ? "Hospital Address" : "Clinic Address"} value={values.clinic_address} onChange={(value) => onChange("clinic_address", value)} placeholder="e.g., 2nd Floor, MG Road" />
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">State</label>
              <SearchableDropdown
                value={selectedStateId}
                onChange={onStateChange}
                icon={MapPin}
                disabled={locationsLoading}
                placeholder={locationsLoading ? "Loading states..." : "Select state / UT"}
                searchPlaceholder="Search state / UT..."
                options={indiaStates.map((state) => ({
                  value: String(state.id),
                  label: state.state_name,
                }))}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">City</label>
              <SearchableDropdown
                value={String(indiaCities.find((city) => city.city_name === values.clinic_city)?.id || "")}
                onChange={onCityChange}
                icon={MapPin}
                disabled={!selectedStateId || citiesLoading}
                placeholder={!selectedStateId ? "Select state first" : citiesLoading ? "Loading cities..." : "Select city"}
                searchPlaceholder="Search city..."
                options={indiaCities.map((city) => ({
                  value: String(city.id),
                  label: city.city_name,
                }))}
              />
            </div>
          </div>
        </div>

        {isHospital ? (
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
            <h3 className="mb-3 text-base font-semibold text-slate-900">Hospital Registration Details</h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 [&>*]:min-w-0">
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">Category</label>
                <SearchableDropdown
                  value={values.facility_category || "General Hospital"}
                  onChange={(value) => onChange("facility_category", value)}
                  icon={Building2}
                  placeholder="Select hospital category"
                  searchPlaceholder="Search category..."
                  options={hospitalCategories.map((cat) => ({
                    value: cat,
                    label: cat,
                  }))}
                />
              </div>
              <Field label="Registration No." value={values.registration_number || ""} onChange={(value) => onChange("registration_number", value)} placeholder="e.g., MP-HOS-001" />
              <Field label="NABH / Accred. No." value={values.accreditation_number || ""} onChange={(value) => onChange("accreditation_number", value)} placeholder="Optional" />
              <Field label="Total Beds" value={values.bed_capacity || ""} onChange={(value) => onChange("bed_capacity", value)} placeholder="e.g., 50" type="number" />
            </div>
          </div>
        ) : null}

        <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
          <h3 className="mb-3 text-base font-semibold text-slate-900">
            {isHospital ? "Hospital Admin / Authorized Officer Details" : "Owner Details"}
          </h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 [&>*]:min-w-0">
            <Field label="Full Name *" value={values.owner_name} onChange={(value) => onChange("owner_name", value)} error={errors.owner_name} placeholder={isHospital ? "e.g., Dr. Rajesh Kumar (Admin / MS)" : "e.g., Dr. Rajesh Kumar"} required />
            <Field label="Email Address *" value={values.owner_email} onChange={(value) => onChange("owner_email", value)} error={errors.owner_email} placeholder={isHospital ? "admin@yourhospital.com" : "admin@yourclinic.com"} type="email" required />
            <Field label="Phone Number" value={values.owner_phone} onChange={(value) => onChange("owner_phone", value)} error={errors.owner_phone} placeholder="e.g., 9876543210" type="tel" required />
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">Password <span className="text-red-500">*</span></label>
              <PasswordInput isVisible={showPass} onToggle={onTogglePass} value={values.owner_password} onChange={(event) => onChange("owner_password", event.target.value)} placeholder="Min. 8 characters" className={inputClassName} required minLength={8} />
              {errors.owner_password && <p className="mt-1 text-[12px] text-red-500">{errors.owner_password}</p>}
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">Confirm Password <span className="text-red-500">*</span></label>
              <PasswordInput isVisible={showConfirm} onToggle={onToggleConfirm} value={values.owner_confirm_password} onChange={(event) => onChange("owner_confirm_password", event.target.value)} placeholder="Re-enter password" className={inputClassName} required />
              {errors.owner_confirm_password && <p className="mt-1 text-[12px] text-red-500">{errors.owner_confirm_password}</p>}
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
          <label className="inline-flex cursor-pointer items-center gap-2">
            <input type="checkbox" checked={isDoctor} onChange={(event) => onToggleDoctor(event.target.checked)} className="h-4 w-4 rounded border-[#c8d5e1] text-[#059669] focus:ring-[#059669]" />
            <span className="text-[14px] font-medium text-[#0f1923]">Are you doctor?</span>
          </label>
          {isDoctor && (
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 [&>*]:min-w-0">
              <Field label="Department" value={values.doctor_department} onChange={(value) => onChange("doctor_department", value)} error={errors.doctor_department} placeholder="e.g., Dermatology" required />
              <Field label="Specialization" value={values.doctor_specialization} onChange={(value) => onChange("doctor_specialization", value)} error={errors.doctor_specialization} placeholder="e.g., General Physician" required />
              <Field label="Experience (Years)" value={values.doctor_experience} onChange={(value) => onChange("doctor_experience", value)} error={errors.doctor_experience} placeholder="e.g., 8" type="number" />
              <Field label="Qualification" value={values.doctor_qualification} onChange={(value) => onChange("doctor_qualification", value)} error={errors.doctor_qualification} placeholder="e.g., MBBS, MD" />
              <Field label="Medical Registration No." value={values.doctor_registration_no} onChange={(value) => onChange("doctor_registration_no", value)} error={errors.doctor_registration_no} placeholder="e.g., MMC123456" required />
              <Field label="Consultation Fee" value={values.doctor_consultation_fee} onChange={(value) => onChange("doctor_consultation_fee", value)} error={errors.doctor_consultation_fee} placeholder="e.g., 500" type="number" required />
            </div>
          )}
        </div>

        <button type="submit" disabled={isLoading} className="mt-2 inline-flex min-w-[180px] self-start items-center justify-center rounded-xl bg-gradient-to-r from-[#059669] to-[#0d9488] px-6 py-3 text-sm font-semibold text-white shadow-[0_4px_20px_rgba(5,150,105,0.3)] transition-all hover:-translate-y-0.5 hover:shadow-[0_8px_30px_rgba(5,150,105,0.4)] disabled:cursor-not-allowed disabled:opacity-70">
          {isLoading ? "Registering..." : isHospital ? "Register Hospital" : "Register Clinic"}
        </button>
      </form>
    </div>
  );
}
