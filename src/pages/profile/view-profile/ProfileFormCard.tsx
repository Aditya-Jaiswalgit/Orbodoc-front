import * as React from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { AlertTriangle, Calendar, Clock, Globe2, HeartPulse, IndianRupee, Loader2, MapPin, Phone, ShieldCheck, Stethoscope, Upload, UserRound, X } from "lucide-react";
import { SearchableDropdown } from "@/components/landing/doctorSearch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { LocationCity, LocationCountry, LocationState, ProfileData, ProfileFormData } from "./types";
import { formatAvailableDays } from "./utils";

const timeOptions = Array.from({ length: 24 * 12 }, (_, index) => {
  const hour = Math.floor(index / 12);
  const minute = (index % 12) * 5;
  const value = `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
  const displayHour = hour % 12 || 12;
  const period = hour < 12 ? "AM" : "PM";
  return {
    value,
    label: `${String(displayHour).padStart(2, "0")}:${String(minute).padStart(2, "0")} ${period}`,
  };
});

interface ProfileFormCardProps {
  avatarSrc: string;
  cities: LocationCity[];
  citiesLoading: boolean;
  countries: LocationCountry[];
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  formData: ProfileFormData;
  fieldErrors: Partial<Record<keyof ProfileFormData, string>>;
  isDoctorRole: boolean;
  isEditing: boolean;
  isIndependentDoctor: boolean;
  isPatientRole: boolean;
  isProfessionalRole: boolean;
  isSaving: boolean;
  isUploadingPhoto: boolean;
  locationsLoading: boolean;
  photoError: string;
  profileData: ProfileData;
  selectedStateId: string;
  states: LocationState[];
  onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  onFieldChange: (name: keyof ProfileFormData, value: string) => void;
  onCityChange: (cityId: string) => void;
  onPhotoUpload: (event: React.ChangeEvent<HTMLInputElement>) => Promise<void> | void;
  onPhotoRemove: () => void;
  onStateChange: (stateId: string) => void;
}

export function ProfileFormCard(props: ProfileFormCardProps) {
  const hasPendingPhoto = Boolean(
    props.formData.profile_photo_url &&
    props.formData.profile_photo_url !== (props.profileData.profile_photo_url || ""),
  );
  const errorClass = (field: keyof ProfileFormData) => props.fieldErrors[field] ? "border-destructive focus-visible:ring-destructive" : "";
  const fieldError = (field: keyof ProfileFormData) => props.fieldErrors[field] ? <p className="text-xs text-destructive">{props.fieldErrors[field]}</p> : null;
  const display = (key: keyof ProfileFormData, fallback: string | number | null | undefined = "") =>
    props.isEditing ? props.formData[key] : String(fallback ?? "");

  const updateSelectField = (name: keyof ProfileFormData, value: string) => {
    props.onChange({
      target: { name, value },
    } as React.ChangeEvent<HTMLInputElement>);
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Personal Information</CardTitle>
        <CardDescription>Your personal and contact details</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {props.isEditing && (
          <div className="rounded-lg border bg-muted/20 p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                {props.avatarSrc ? (
                  <div className="relative shrink-0">
                    <img src={props.avatarSrc} alt="Selected profile" className="h-16 w-16 rounded-full border-2 border-background object-cover shadow-sm" />
                    <button type="button" onClick={props.onPhotoRemove} aria-label={hasPendingPhoto ? "Cancel selected photo" : "Remove profile photo"} className="absolute -right-1 -top-1 rounded-full bg-destructive p-1 text-destructive-foreground shadow transition hover:scale-110">
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : null}
                <div>
                <p className="text-sm font-medium">Profile Photo</p>
                <p className="text-xs text-muted-foreground">Upload JPG/PNG/WEBP (max 2MB)</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button type="button" variant="outline" onClick={() => props.fileInputRef.current?.click()} disabled={props.isUploadingPhoto || props.isSaving} permissionIgnore>
                  {props.isUploadingPhoto ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Uploading...
                    </>
                  ) : (
                    <>
                      <Upload className="mr-2 h-4 w-4" />
                      Choose Photo
                    </>
                  )}
                </Button>
                <input
                  ref={props.fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/jpg,image/webp"
                  onChange={props.onPhotoUpload}
                  className="hidden"
                />
              </div>
            </div>
            {props.photoError ? <p className="mt-2 text-xs text-destructive">{props.photoError}</p> : null}
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 min-[400px]:grid-cols-2 sm:gap-4 lg:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor="full_name">Full Name *</Label>
            <Input id="full_name" name="full_name" className={errorClass("full_name")} value={display("full_name", props.profileData.full_name)} onChange={props.onChange} disabled={!props.isEditing} placeholder="Enter your full name" required maxLength={100} />
            {fieldError("full_name")}
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">Email Address</Label>
            <Input id="email" name="email" type="email" value={display("email", props.profileData.email)} disabled className="cursor-not-allowed bg-muted" title="Email address cannot be changed" />
            {props.isEditing ? <p className="text-xs text-muted-foreground">Email address cannot be changed.</p> : null}
          </div>
          <div className="space-y-2">
            <Label htmlFor="phone">Phone Number *</Label>
            <Input id="phone" name="phone" className={errorClass("phone")} inputMode="numeric" maxLength={10} value={display("phone", props.profileData.phone)} onChange={props.onChange} disabled={!props.isEditing} placeholder="Enter 10-digit phone number" required />
            {fieldError("phone")}
          </div>
        </div>

        {!props.isPatientRole && !props.isIndependentDoctor ? (
          <div className="space-y-2">
            <Label htmlFor="address">Address</Label>
            <Textarea id="address" name="address" value={display("address", props.profileData.address)} onChange={props.onChange} disabled={!props.isEditing} placeholder="Enter your address" rows={2} />
          </div>
        ) : null}

        {props.isPatientRole || props.isIndependentDoctor ? (
          <>
            <Separator />
            <div>
              <h3 className="mb-4 text-base font-semibold">{props.isPatientRole ? "Address & Patient Information" : "Practice Location"}</h3>
              <div className="grid grid-cols-1 gap-3 min-[400px]:grid-cols-2 sm:gap-4 lg:grid-cols-3">
                <div className="space-y-2">
                  <Label htmlFor="country">Country *</Label>
                  {props.isEditing ? (
                    <div className={props.fieldErrors.country ? "rounded-xl ring-1 ring-destructive" : ""}>
                      <SearchableDropdown value={props.formData.country || "India"} onChange={(value) => updateSelectField("country", value)} icon={Globe2} disabled={props.locationsLoading} placeholder={props.locationsLoading ? "Loading countries..." : "Select country"} searchPlaceholder="Search country..." options={props.countries.map((country) => ({ value: country.country_name, label: country.country_name }))} />
                    </div>
                  ) : (
                    <Input value={props.formData.country || "India"} disabled className="bg-muted" />
                  )}
                  {fieldError("country")}
                </div>
                {props.isPatientRole ? <div className="space-y-2">
                  <Label htmlFor="gender">Gender</Label>
                  {props.isEditing ? (
                    <Select value={props.formData.gender || "__empty__"} onValueChange={(value) => updateSelectField("gender", value === "__empty__" ? "" : value)}>
                      <SelectTrigger id="gender">
                        <SelectValue placeholder="Select gender" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__empty__">Not specified</SelectItem>
                        <SelectItem value="male">Male</SelectItem>
                        <SelectItem value="female">Female</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                        <SelectItem value="prefer_not_to_say">Prefer not to say</SelectItem>
                      </SelectContent>
                    </Select>
                  ) : (
                    <Input value={props.profileData.gender || ""} disabled className="bg-muted" />
                  )}
                </div> : null}
                {props.isPatientRole ? <div className="space-y-2">
                  <Label htmlFor="date_of_birth">Date of Birth</Label>
                  <Input id="date_of_birth" name="date_of_birth" type="date" value={display("date_of_birth", props.profileData.date_of_birth)} onChange={props.onChange} disabled={!props.isEditing} />
                </div> : null}
                {props.isPatientRole ? <div className="space-y-2">
                  <Label htmlFor="blood_group">Blood Group</Label>
                  {props.isEditing ? (
                    <Select value={props.formData.blood_group || "__empty__"} onValueChange={(value) => updateSelectField("blood_group", value === "__empty__" ? "" : value)}>
                      <SelectTrigger id="blood_group">
                        <SelectValue placeholder="Select blood group" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__empty__">Not specified</SelectItem>
                        {["A+","A-","B+","B-","AB+","AB-","O+","O-","Unknown"].map((group) => (
                          <SelectItem key={group} value={group}>{group}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <Input value={props.profileData.blood_group || ""} disabled className="bg-muted" />
                  )}
                </div> : null}
                <div className="space-y-2">
                  <Label htmlFor="state">State *</Label>
                  {props.isEditing ? (
                    <div className={props.fieldErrors.state ? "rounded-xl ring-1 ring-destructive" : ""}>
                      <SearchableDropdown value={props.selectedStateId} onChange={props.onStateChange} icon={MapPin} disabled={props.locationsLoading} placeholder={props.locationsLoading ? "Loading states..." : "Select state"} searchPlaceholder="Search state..." options={props.states.map((state) => ({ value: String(state.id), label: state.state_name }))} />
                    </div>
                  ) : (
                    <Input value={props.profileData.state || ""} disabled className="bg-muted" />
                  )}
                  {fieldError("state")}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="city">City *</Label>
                  {props.isEditing ? (
                    <div className={props.fieldErrors.city ? "rounded-xl ring-1 ring-destructive" : ""}>
                      <SearchableDropdown value={String(props.cities.find((city) => city.city_name === props.formData.city)?.id || "")} onChange={props.onCityChange} icon={MapPin} disabled={!props.selectedStateId || props.citiesLoading} placeholder={!props.selectedStateId ? "Select state first" : props.citiesLoading ? "Loading cities..." : "Select city"} searchPlaceholder="Search city..." options={props.cities.map((city) => ({ value: String(city.id), label: city.city_name }))} />
                    </div>
                  ) : (
                    <Input value={props.profileData.city || ""} disabled className="bg-muted" />
                  )}
                  {fieldError("city")}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="address">Address</Label>
                  <Textarea id="address" name="address" value={display("address", props.profileData.address)} onChange={props.onChange} disabled={!props.isEditing} placeholder="Enter your address" rows={1} className="min-h-10 resize-none" />
                </div>
                {props.isIndependentDoctor ? (
                  <>
                    <div className="space-y-2">
                      <Label htmlFor="available_from" className="flex items-center gap-2"><Clock className="h-4 w-4" />Available From *</Label>
                      <div className={props.fieldErrors.available_from ? "rounded-xl ring-1 ring-destructive" : ""}>
                        <SearchableDropdown value={props.formData.available_from} onChange={(value) => props.onFieldChange("available_from", value)} icon={Clock} placeholder="Select start time" searchPlaceholder="Search start time..." options={timeOptions} />
                      </div>
                      {fieldError("available_from")}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="available_to" className="flex items-center gap-2"><Clock className="h-4 w-4" />Available To *</Label>
                      <div className={props.fieldErrors.available_to ? "rounded-xl ring-1 ring-destructive" : ""}>
                        <SearchableDropdown value={props.formData.available_to} onChange={(value) => props.onFieldChange("available_to", value)} icon={Clock} placeholder="Select end time" searchPlaceholder="Search end time..." options={timeOptions} />
                      </div>
                      {fieldError("available_to")}
                    </div>
                  </>
                ) : null}
              </div>
            </div>
          </>
        ) : null}

        {props.isPatientRole ? (
          <>
            <Separator />
            <div>
              <div className="mb-4">
                <h3 className="flex items-center gap-2 text-base font-semibold">
                  <ShieldCheck className="h-4 w-4 text-teal-600" />
                  Emergency & Medical Information
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">Keep these details current so your care team can respond safely.</p>
              </div>

              <div className="grid grid-cols-1 gap-3 min-[400px]:grid-cols-2 sm:gap-4 lg:grid-cols-3">
                <div className="space-y-2">
                  <Label htmlFor="emergency_contact_name" className="flex items-center gap-2"><UserRound className="h-4 w-4" />Contact Name</Label>
                  <Input id="emergency_contact_name" name="emergency_contact_name" value={display("emergency_contact_name", props.profileData.emergency_contact_name)} onChange={props.onChange} disabled={!props.isEditing} placeholder="Emergency contact name" maxLength={100} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="emergency_contact" className="flex items-center gap-2"><Phone className="h-4 w-4" />Contact Phone</Label>
                  <Input id="emergency_contact" name="emergency_contact" className={errorClass("emergency_contact")} inputMode="numeric" maxLength={10} value={display("emergency_contact", props.profileData.emergency_contact)} onChange={props.onChange} disabled={!props.isEditing} placeholder="10-digit phone number" />
                  {fieldError("emergency_contact")}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="emergency_relation">Relationship</Label>
                  <Input id="emergency_relation" name="emergency_relation" value={display("emergency_relation", props.profileData.emergency_relation)} onChange={props.onChange} disabled={!props.isEditing} placeholder="e.g., Parent, spouse" maxLength={50} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="allergies" className="flex items-center gap-2"><AlertTriangle className="h-4 w-4" />Allergies</Label>
                  <Textarea id="allergies" name="allergies" value={display("allergies", props.profileData.allergies)} onChange={props.onChange} disabled={!props.isEditing} placeholder="Medicine, food or other allergies" rows={3} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="chronic_conditions" className="flex items-center gap-2"><HeartPulse className="h-4 w-4" />Chronic Conditions</Label>
                  <Textarea id="chronic_conditions" name="chronic_conditions" value={display("chronic_conditions", props.profileData.chronic_conditions)} onChange={props.onChange} disabled={!props.isEditing} placeholder="e.g., Diabetes, hypertension" rows={3} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="current_medications" className="flex items-center gap-2"><Stethoscope className="h-4 w-4" />Current Medications</Label>
                  <Textarea id="current_medications" name="current_medications" value={display("current_medications", props.profileData.current_medications)} onChange={props.onChange} disabled={!props.isEditing} placeholder="Medicine names and dosage" rows={3} />
                </div>
                <div className="space-y-2 min-[400px]:col-span-2 lg:col-span-3">
                  <Label htmlFor="medical_history">Medical History</Label>
                  <Textarea id="medical_history" name="medical_history" value={display("medical_history", props.profileData.medical_history)} onChange={props.onChange} disabled={!props.isEditing} placeholder="Previous diagnoses, surgeries or other important medical details" rows={3} />
                </div>
              </div>
            </div>
          </>
        ) : null}

        {props.isProfessionalRole && (
          <>
            <Separator />
            <div>
              <h3 className="mb-4 text-base font-semibold">Professional Information</h3>
              <div className="grid grid-cols-1 gap-3 min-[400px]:grid-cols-2 sm:gap-4 lg:grid-cols-3">
                <div className="space-y-2">
                  <Label htmlFor="specialization" className="flex items-center gap-2"><Stethoscope className="h-4 w-4" />Specialization *</Label>
                  <Input id="specialization" name="specialization" className={errorClass("specialization")} value={display("specialization", props.profileData.specialization)} onChange={props.onChange} disabled={!props.isEditing} placeholder="e.g., Cardiology" />
                  {fieldError("specialization")}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="qualification">Qualification *</Label>
                  <Input id="qualification" name="qualification" className={errorClass("qualification")} value={display("qualification", props.profileData.qualification)} onChange={props.onChange} disabled={!props.isEditing} placeholder="e.g., MBBS, MD" />
                  {fieldError("qualification")}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="registration_number" className="inline-flex items-center gap-1 whitespace-nowrap text-sm">
                    Registration Number <span aria-hidden="true">*</span>
                  </Label>
                  <Input id="registration_number" name="registration_number" className={errorClass("registration_number")} value={display("registration_number", props.profileData.registration_number)} onChange={props.onChange} disabled={!props.isEditing} placeholder="Medical registration number" />
                  {fieldError("registration_number")}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="experience_years" className="flex items-center gap-2"><Clock className="h-4 w-4" />Experience (Years)</Label>
                  <Input id="experience_years" name="experience_years" className={errorClass("experience_years")} type="number" min="0" max="60" value={display("experience_years", props.profileData.experience_years)} onChange={props.onChange} disabled={!props.isEditing} placeholder="Years of experience" />
                  {fieldError("experience_years")}
                </div>
                {props.isDoctorRole && (
                  <div className="space-y-2">
                    <Label htmlFor="consultation_fee" className="flex items-center gap-2"><IndianRupee className="h-4 w-4" />Consultation Fee (Rs)</Label>
                    <Input id="consultation_fee" name="consultation_fee" className={errorClass("consultation_fee")} type="number" min="0" value={display("consultation_fee", props.profileData.consultation_fee)} onChange={props.onChange} disabled={!props.isEditing} placeholder="Fee in INR" />
                    {fieldError("consultation_fee")}
                  </div>
                )}
                <div className="space-y-2">
                  <Label htmlFor="available_days" className="flex items-center gap-2"><Calendar className="h-4 w-4" />Available Days</Label>
                  <Input id="available_days" name="available_days" className={errorClass("available_days")} value={display("available_days", props.profileData.available_days)} onChange={props.onChange} disabled={!props.isEditing} placeholder="Mon,Tue,Wed,Thu,Fri" />
                  {fieldError("available_days")}
                  {props.isEditing ? (
                    <p className="text-xs text-muted-foreground">Comma-separated abbreviations: Mon, Tue, Wed, Thu, Fri, Sat, Sun</p>
                  ) : props.profileData.available_days ? (
                    <p className="text-xs text-muted-foreground">{formatAvailableDays(props.profileData.available_days)}</p>
                  ) : null}
                </div>
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
