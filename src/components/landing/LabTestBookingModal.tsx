import { CalendarDays, CheckCircle2, FlaskConical, Loader2, MapPin, Phone, Search, UserRound } from "lucide-react";
import { useState } from "react";
import { SearchableDropdown } from "@/components/landing/doctorSearch";
import {
  isTenDigitPhone,
  TEN_DIGIT_PHONE_MESSAGE,
} from "@/utils/phoneValidation";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { SearchableDatePicker } from "@/components/ui/searchable-date-picker";
import { SearchableTimeSelect } from "@/components/ui/searchable-time-select";
import { Textarea } from "@/components/ui/textarea";
import type { IndiaCity, IndiaState } from "@/types/auth/signup";

type LabTestBookingModalProps = {
  open: boolean;
  clinicName: string;
  clinicCity: string;
  clinicState: string;
  testName: string;
  priceLabel: string;
  homeCollection: boolean;
  lookupStatus: "idle" | "found" | "not_found";
  lookupLoading: boolean;
  labSlots: string[];
  labSlotsLoading: boolean;
  bookingSubmitting: boolean;
  locationLoading: boolean;
  savedAddressAvailable: boolean;
  addressError: string;
  homeCollectionCoverageMessage: string;
  homeCollectionAllowedForAddress: boolean;
  collectionStates: IndiaState[];
  collectionCities: IndiaCity[];
  collectionCitiesLoading: boolean;
  form: {
    fullName: string;
    phoneNumber: string;
    email: string;
    preferredDate: string;
    preferredTime: string;
    sampleType: string;
    addressSource: string;
    collectionStateId: string;
    collectionAddress: string;
    collectionCity: string;
    collectionState: string;
    notes: string;
    patientFound: boolean;
  };
  onOpenChange: (open: boolean) => void;
  onFormChange: (
    field:
      | "fullName"
      | "phoneNumber"
      | "email"
      | "preferredDate"
      | "preferredTime"
      | "sampleType"
      | "addressSource"
      | "collectionStateId"
      | "collectionAddress"
      | "collectionCity"
      | "collectionState"
      | "notes",
    value: string,
  ) => void;
  onPatientLookup: () => void;
  onUseSavedAddress: () => void;
  onUseCurrentLocation: () => void;
  onSubmit: () => void;
};

export function LabTestBookingModal({
  open,
  clinicName,
  clinicCity,
  clinicState,
  testName,
  priceLabel,
  homeCollection,
  lookupStatus,
  lookupLoading,
  labSlots = [],
  labSlotsLoading = false,
  bookingSubmitting,
  locationLoading,
  savedAddressAvailable,
  addressError,
  homeCollectionCoverageMessage,
  homeCollectionAllowedForAddress,
  collectionStates,
  collectionCities,
  collectionCitiesLoading,
  form,
  onOpenChange,
  onFormChange,
  onPatientLookup,
  onUseSavedAddress,
  onUseCurrentLocation,
  onSubmit,
}: LabTestBookingModalProps) {
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const phoneIsValid = isTenDigitPhone(form.phoneNumber);
  const phoneError =
    form.phoneNumber && !phoneIsValid ? TEN_DIGIT_PHONE_MESSAGE : "";
  const emailIsValid =
    !form.email.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim());
  const canShowBookingForm = lookupStatus === "found" || lookupStatus === "not_found";
  const safeLabSlots = Array.isArray(labSlots) ? labSlots : [];
  const canSubmit =
    canShowBookingForm &&
    phoneIsValid &&
    Boolean(form.fullName.trim()) &&
    (lookupStatus === "found" || emailIsValid) &&
    Boolean(form.preferredDate) &&
    Boolean(form.preferredTime) &&
    Boolean(form.sampleType) &&
    (form.sampleType !== "home_collection" ||
      (Boolean(form.addressSource) &&
        Boolean(form.collectionAddress.trim()) &&
        Boolean(form.collectionCity.trim()) &&
        Boolean(form.collectionState.trim()) &&
        homeCollectionAllowedForAddress));

  const handleSubmit = () => {
    setSubmitAttempted(true);
    if (!canSubmit) return;
    onSubmit();
  };

  const requiredMark = <span className="ml-0.5 text-red-600" aria-hidden="true">*</span>;

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) setSubmitAttempted(false);
        onOpenChange(nextOpen);
      }}
    >
      <DialogContent className="top-[calc(50%+2.5rem)] max-h-[calc(100vh-8rem)] w-[calc(100vw-1.5rem)] max-w-3xl overflow-y-auto rounded-[28px] border border-[#d7e7e3] bg-white p-0 sm:w-full">
        <div className="border-b border-[#e6efec] bg-[linear-gradient(135deg,#0a6a62_0%,#0f766e_52%,#0f5f70_100%)] px-6 py-5 text-white">
          <DialogHeader className="space-y-2 text-left">
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-white/90">
              <FlaskConical className="h-3.5 w-3.5" />
              Lab Test Booking
            </div>
            <DialogTitle className="text-2xl font-extrabold text-white">
              Book {testName}
            </DialogTitle>
            <DialogDescription className="text-sm text-white/80">
              Mobile number se patient search karein. Record milne par details dikhengi, warna yahi se new patient register hoga.
            </DialogDescription>
          </DialogHeader>
        </div>

        <div className="space-y-6 p-6">
          <div className="grid gap-3 rounded-2xl border border-[#d7e7e3] bg-[#f7fbfa] p-4 md:grid-cols-[1fr_auto] md:items-center">
            <div>
              <p className="text-lg font-bold text-[#0f172a]">{clinicName}</p>
              <div className="mt-1 flex flex-wrap items-center gap-3 text-sm text-[#5f7480]">
                <span>{testName}</span>
                <span>{priceLabel}</span>
              </div>
              <p className="mt-1 text-xs text-[#6b8189]">{[clinicCity, clinicState].filter(Boolean).join(", ")}</p>
            </div>
            <div className="rounded-xl bg-white px-4 py-3 text-sm font-semibold text-[#0f766e] shadow-sm">
              Lab Test
            </div>
          </div>

          <section className="rounded-2xl border border-[#d7e7e3] bg-white p-5">
            <div className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-[#0f766e]" />
              <h3 className="text-base font-bold text-[#0f172a]">Step 1 · Search patient by mobile number</h3>
            </div>
            <Label htmlFor="lab-booking-phone" className="mt-4 block text-sm font-semibold text-[#334b55]">
              Mobile Number {requiredMark}
            </Label>
            <div className="mt-2 grid gap-3 md:grid-cols-[1fr_auto]">
              <Input
                id="lab-booking-phone"
                type="tel"
                value={form.phoneNumber}
                onChange={(event) => onFormChange("phoneNumber", event.target.value)}
                placeholder="Enter 10-digit mobile number"
                aria-invalid={Boolean(phoneError)}
                required
                className="h-12 rounded-xl border-[#dbe8e5]"
              />
              <Button
                type="button"
                onClick={onPatientLookup}
                disabled={!phoneIsValid || lookupLoading}
                className="h-12 rounded-xl bg-[#0f766e] px-5 text-white hover:bg-[#0d6d65]"
              >
                {lookupLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Search className="mr-2 h-4 w-4" />}
                {lookupLoading ? "Searching..." : "Search"}
              </Button>
            </div>
            {phoneError ? (
              <p className="mt-2 text-sm font-medium text-red-600">
                {phoneError}
              </p>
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
                <h3 className="text-base font-bold text-[#0f172a]">Step 2 · New patient details</h3>
              </div>
              <p className="mt-2 text-sm text-[#5f7480]">Patient record nahi mila. Naya patient register karke lab test create hoga.</p>
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="lab-booking-new-patient-name" className="text-sm font-semibold text-[#334b55]">
                    Patient Name {requiredMark}
                  </Label>
                  <Input
                    id="lab-booking-new-patient-name"
                    value={form.fullName}
                    onChange={(event) => onFormChange("fullName", event.target.value)}
                    placeholder="Patient full name"
                    aria-invalid={submitAttempted && !form.fullName.trim()}
                    required
                    className="h-12 rounded-xl border-[#dbe8e5]"
                  />
                  {submitAttempted && !form.fullName.trim() ? (
                    <p className="text-sm font-medium text-red-600">Patient name is required.</p>
                  ) : null}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="lab-booking-new-patient-email" className="text-sm font-semibold text-[#334b55]">
                    Email <span className="font-normal text-[#6b8189]">(optional)</span>
                  </Label>
                  <Input
                    id="lab-booking-new-patient-email"
                    type="email"
                    value={form.email}
                    onChange={(event) => onFormChange("email", event.target.value)}
                    placeholder="Patient email"
                    aria-invalid={submitAttempted && !emailIsValid}
                    className="h-12 rounded-xl border-[#dbe8e5]"
                  />
                  {submitAttempted && !emailIsValid ? (
                    <p className="text-sm font-medium text-red-600">Enter a valid email address.</p>
                  ) : null}
                </div>
              </div>
            </section>
          ) : null}

          {canShowBookingForm ? (
            <section className="rounded-2xl border border-[#d7e7e3] bg-white p-5">
              <div className="flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-[#0f766e]" />
                <h3 className="text-base font-bold text-[#0f172a]">Step 3 · Lab test details</h3>
              </div>
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                {lookupStatus === "found" ? (
                  <>
                    <div className="space-y-2">
                      <Label htmlFor="lab-booking-patient-name" className="text-sm font-semibold text-[#334b55]">
                        Patient Name
                      </Label>
                      <Input
                        id="lab-booking-patient-name"
                        value={form.fullName}
                        readOnly
                        aria-invalid={submitAttempted && !form.fullName.trim()}
                        className="h-12 rounded-xl border-[#dbe8e5] bg-[#f8fbfa] text-[#4d6771]"
                      />
                      {submitAttempted && !form.fullName.trim() ? (
                        <p className="text-sm font-medium text-red-600">Patient name is required.</p>
                      ) : null}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="lab-booking-patient-email" className="text-sm font-semibold text-[#334b55]">
                        Email
                      </Label>
                      <Input
                        id="lab-booking-patient-email"
                        value={form.email}
                        placeholder="Not available"
                        readOnly
                        className="h-12 rounded-xl border-[#dbe8e5] bg-[#f8fbfa] text-[#4d6771]"
                      />
                    </div>
                  </>
                ) : null}
                <div className="space-y-2">
                  <Label htmlFor="lab-booking-preferred-date" className="text-sm font-semibold text-[#334b55]">
                    Preferred Date {requiredMark}
                  </Label>
                  <SearchableDatePicker
                    id="lab-booking-preferred-date"
                    value={form.preferredDate}
                    onValueChange={(value) => onFormChange("preferredDate", value)}
                    placeholder="Select preferred date"
                    fromYear={new Date().getFullYear()}
                    toYear={new Date().getFullYear() + 5}
                    minDate={new Date(new Date().setHours(0, 0, 0, 0))}
                    invalid={submitAttempted && !form.preferredDate}
                    required
                    className="h-12 rounded-xl border-[#dbe8e5]"
                  />
                  {submitAttempted && !form.preferredDate ? (
                    <p className="text-sm font-medium text-red-600">Preferred date is required.</p>
                  ) : null}
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-semibold text-[#334b55]">
                    Preferred Time {requiredMark}
                  </Label>
                  <SearchableTimeSelect
                    value={form.preferredTime}
                    onValueChange={(value) => onFormChange("preferredTime", value)}
                    options={safeLabSlots}
                    placeholder={labSlotsLoading ? "Loading slots..." : "Select time slot"}
                    emptyText={labSlotsLoading ? "Loading slots..." : "No slots available."}
                    disabled={labSlotsLoading}
                    className={`h-12 rounded-xl ${
                      submitAttempted && !form.preferredTime
                        ? "border-red-400 ring-4 ring-red-50"
                        : "border-[#dbe8e5]"
                    }`}
                  />
                  {submitAttempted && !form.preferredTime ? (
                    <p className="text-sm font-medium text-red-600">Preferred time is required.</p>
                  ) : null}
                </div>
                <div className="md:col-span-2">
                  <Label className="mb-2.5 block text-sm font-semibold text-[#334b55]">
                    Visit Type {requiredMark}
                  </Label>
                  <RadioGroup
                    value={form.sampleType}
                    onValueChange={(value) => onFormChange("sampleType", value)}
                    className={`grid gap-3 ${homeCollection ? "md:grid-cols-2" : "grid-cols-1"}`}
                  >
                    <label
                      htmlFor="sample-type-center-visit"
                      className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 transition ${
                        form.sampleType === "center_visit"
                          ? "border-[#0f766e] bg-[#f2fbf9]"
                          : "border-[#dbe8e5] bg-white"
                      }`}
                    >
                      <RadioGroupItem value="center_visit" id="sample-type-center-visit" />
                      <div>
                        <p className="text-sm font-semibold text-[#0f172a]">Center Visit</p>
                        <p className="text-xs text-[#6b8189]">Visit lab and give sample at center</p>
                      </div>
                    </label>

                    {homeCollection ? (
                      <label
                        htmlFor="sample-type-home-collection"
                        className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 transition ${
                          form.sampleType === "home_collection"
                            ? "border-[#0f766e] bg-[#f2fbf9]"
                            : "border-[#dbe8e5] bg-white"
                        }`}
                      >
                        <RadioGroupItem value="home_collection" id="sample-type-home-collection" />
                        <div>
                          <p className="text-sm font-semibold text-[#0f172a]">Home Collection</p>
                          <p className="text-xs text-[#6b8189]">Sample will be collected from home</p>
                        </div>
                      </label>
                    ) : null}
                  </RadioGroup>
                </div>
                {form.sampleType === "home_collection" ? (
                  <>
                    <div className="md:col-span-2 rounded-xl border border-[#dbe8e5] bg-[#f8fbfa] p-4">
                      <p className="text-sm font-semibold text-[#0f172a]">
                        Choose collection address {requiredMark}
                      </p>
                      <RadioGroup
                        value={form.addressSource}
                        onValueChange={(value) => onFormChange("addressSource", value)}
                        className="mt-3 grid gap-3 md:grid-cols-3"
                      >
                        {savedAddressAvailable ? (
                          <label
                            htmlFor="address-source-saved"
                            className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 transition ${
                              form.addressSource === "saved_address"
                                ? "border-[#0f766e] bg-[#f2fbf9]"
                                : "border-[#dbe8e5] bg-white"
                            }`}
                          >
                            <RadioGroupItem value="saved_address" id="address-source-saved" />
                            <span className="text-sm font-medium text-[#0f172a]">Use Saved Address</span>
                          </label>
                        ) : null}
                        <label
                          htmlFor="address-source-current"
                          className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 transition ${
                            form.addressSource === "current_location"
                              ? "border-[#0f766e] bg-[#f2fbf9]"
                              : "border-[#dbe8e5] bg-white"
                          }`}
                        >
                          <RadioGroupItem value="current_location" id="address-source-current" />
                          <span className="text-sm font-medium text-[#0f172a]">Use Current Location</span>
                        </label>
                        <label
                          htmlFor="address-source-manual"
                          className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 transition ${
                            form.addressSource === "manual"
                              ? "border-[#0f766e] bg-[#f2fbf9]"
                              : "border-[#dbe8e5] bg-white"
                          }`}
                        >
                          <RadioGroupItem value="manual" id="address-source-manual" />
                          <span className="text-sm font-medium text-[#0f172a]">Add New Address</span>
                        </label>
                      </RadioGroup>

                      {form.addressSource ? (
                        locationLoading ? (
                          <div className="mt-4 flex items-center gap-3 rounded-xl border border-[#dbe8e5] bg-white px-4 py-4 text-sm text-[#0f766e]">
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span>
                              {form.addressSource === "saved_address"
                                ? "Fetching saved address..."
                                : "Fetching current location..."}
                            </span>
                          </div>
                        ) : (
                          <div className="mt-4 grid gap-4 md:grid-cols-2">
                            <div className="md:col-span-2">
                              <Label htmlFor="lab-booking-collection-address" className="mb-2 block text-sm font-semibold text-[#334b55]">
                                Collection Address {requiredMark}
                              </Label>
                              <Input
                                id="lab-booking-collection-address"
                                value={form.collectionAddress}
                                onChange={(event) => onFormChange("collectionAddress", event.target.value)}
                                placeholder="Collection address"
                                readOnly={form.addressSource !== "manual"}
                                aria-invalid={submitAttempted && !form.collectionAddress.trim()}
                                required
                                className="h-12 rounded-xl border-[#dbe8e5]"
                              />
                              {submitAttempted && !form.collectionAddress.trim() ? (
                                <p className="mt-2 text-sm font-medium text-red-600">Collection address is required.</p>
                              ) : null}
                            </div>
                            {form.addressSource === "manual" ? (
                              <>
                                <div className="space-y-2">
                                  <Label className="text-sm font-semibold text-[#334b55]">
                                    State {requiredMark}
                                  </Label>
                                  <SearchableDropdown
                                    value={form.collectionStateId}
                                    onChange={(value) => onFormChange("collectionStateId", value)}
                                    icon={MapPin}
                                    invalid={submitAttempted && !form.collectionStateId}
                                    placeholder="Select state"
                                    searchPlaceholder="Search state..."
                                    options={collectionStates.map((state) => ({
                                      value: String(state.id),
                                      label: state.state_name,
                                    }))}
                                  />
                                  {submitAttempted && !form.collectionStateId ? (
                                    <p className="text-sm font-medium text-red-600">State is required.</p>
                                  ) : null}
                                </div>
                                <div className="space-y-2">
                                  <Label className="text-sm font-semibold text-[#334b55]">
                                    City {requiredMark}
                                  </Label>
                                  <SearchableDropdown
                                    value={form.collectionCity}
                                    onChange={(value) => onFormChange("collectionCity", value)}
                                    icon={MapPin}
                                    invalid={submitAttempted && !form.collectionCity.trim()}
                                    disabled={!form.collectionStateId || collectionCitiesLoading}
                                    placeholder={
                                      collectionCitiesLoading
                                        ? "Loading cities..."
                                        : !form.collectionStateId
                                          ? "Select state first"
                                          : "Select city"
                                    }
                                    searchPlaceholder="Search city..."
                                    options={collectionCities.map((city) => ({
                                      value: city.city_name,
                                      label: city.city_name,
                                    }))}
                                  />
                                  {submitAttempted && !form.collectionCity.trim() ? (
                                    <p className="text-sm font-medium text-red-600">City is required.</p>
                                  ) : null}
                                </div>
                              </>
                            ) : (
                              <>
                                <div>
                                  <Input
                                    value={form.collectionCity}
                                    onChange={(event) => onFormChange("collectionCity", event.target.value)}
                                    placeholder="Collection city"
                                    readOnly
                                    className="h-12 rounded-xl border-[#dbe8e5]"
                                  />
                                </div>
                                <div>
                                  <Input
                                    value={form.collectionState}
                                    onChange={(event) => onFormChange("collectionState", event.target.value)}
                                    placeholder="Collection state"
                                    readOnly
                                    className="h-12 rounded-xl border-[#dbe8e5]"
                                  />
                                </div>
                              </>
                            )}
                          </div>
                        )
                      ) : null}
                      {submitAttempted && !form.addressSource ? (
                        <p className="mt-3 text-sm font-medium text-red-600">Please choose a collection address option.</p>
                      ) : null}
                      {addressError ? (
                        <p className="mt-3 text-sm text-[#c2410c]">{addressError}</p>
                      ) : null}
                      {homeCollectionCoverageMessage ? (
                        <p className={`mt-3 text-sm ${homeCollectionAllowedForAddress ? "text-[#0f766e]" : "text-[#c2410c]"}`}>
                          {homeCollectionCoverageMessage}
                        </p>
                      ) : null}
                    </div>
                  </>
                ) : null}
                <div className="md:col-span-2">
                  <Textarea
                    value={form.notes}
                    onChange={(event) => onFormChange("notes", event.target.value)}
                    placeholder="Symptoms, preparation notes, or special instructions"
                    className="min-h-[96px] rounded-xl border-[#dbe8e5]"
                  />
                </div>
              </div>
              <div className="mt-5 flex justify-end">
                <Button
                  type="button"
                  onClick={handleSubmit}
                  disabled={bookingSubmitting}
                  className="h-12 rounded-xl bg-[#0f766e] px-6 text-white hover:bg-[#0d6d65]"
                >
                  {bookingSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FlaskConical className="mr-2 h-4 w-4" />}
                  {bookingSubmitting ? "Booking..." : "Book Lab Test"}
                </Button>
              </div>
            </section>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}
