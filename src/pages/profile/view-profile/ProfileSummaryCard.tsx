import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Activity, AlertTriangle, Award, BadgeCheck, Briefcase, Building2, Calendar, Clock, Droplets, GraduationCap, Hash, HeartPulse, IndianRupee, Loader2, Mail, MapPin, Phone, ShieldCheck, Stethoscope, UserRound, Video } from "lucide-react";
import type { ProfileData } from "./types";
import { formatAvailableDays, formatDate, getInitials, getRoleDisplayName } from "./utils";

interface ProfileSummaryCardProps {
  avatarSrc: string;
  canManageVideoCalling: boolean;
  isDoctorRole: boolean;
  isIndependentDoctor: boolean;
  isPatientRole: boolean;
  isProfessionalRole: boolean;
  isUpdatingVideoCalling: boolean;
  profileData: ProfileData;
  onVideoCallingChange: (enabled: boolean) => void;
}

export function ProfileSummaryCard(props: ProfileSummaryCardProps) {
  const { profileData } = props;
  const availableFrom = String(profileData.available_from || "").slice(0, 5);
  const availableTo = String(profileData.available_to || "").slice(0, 5);
  const hasAvailableTime = Boolean(
    availableFrom &&
    availableTo &&
    availableFrom !== availableTo,
  );
  const formatTime = (time: string) => {
    const [hourText, minute = "00"] = time.split(":");
    const hour = Number(hourText);
    const period = hour < 12 ? "AM" : "PM";
    return `${String(hour % 12 || 12).padStart(2, "0")}:${minute} ${period}`;
  };
  const formatFullDate = (value?: string | null) => {
    if (!value) return "Not provided";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return String(value);
    return date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };
  const location = [profileData.city, profileData.state, profileData.country]
    .filter(Boolean)
    .join(", ");

  return (
    <Card className="profile-summary-card relative overflow-hidden border-teal-200/80 bg-gradient-to-br from-white via-white to-teal-50/70 shadow-[0_18px_50px_-28px_rgba(13,148,136,0.45)]">
      <div aria-hidden="true" className="profile-card-glow absolute -right-16 -top-20 h-48 w-48 rounded-full bg-teal-200/30 blur-3xl" />
      <div aria-hidden="true" className="profile-card-glow profile-card-glow-delay absolute -bottom-24 left-1/3 h-44 w-44 rounded-full bg-cyan-200/20 blur-3xl" />
      <CardContent className="relative p-4 sm:p-6">
        <div className="flex flex-col items-center gap-4 sm:flex-row sm:text-left">
          <Avatar className="profile-avatar-motion h-24 w-24 shrink-0 border-4 border-white shadow-[0_10px_30px_-12px_rgba(13,148,136,0.6)] ring-2 ring-teal-200/70 sm:h-28 sm:w-28">
            <AvatarImage src={props.avatarSrc} />
            <AvatarFallback className="bg-primary text-3xl text-primary-foreground">
              {getInitials(profileData.full_name)}
            </AvatarFallback>
          </Avatar>

          <div className="min-w-0 flex-1 text-center sm:text-left">
            <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h2 className="text-xl font-bold">{profileData.full_name}</h2>
                <Badge className="mt-1 capitalize">
                  {getRoleDisplayName(profileData.role_name)}
                </Badge>
              </div>

              {props.canManageVideoCalling ? (
                <div className="flex items-center gap-3 rounded-xl border border-teal-200 bg-white/80 px-3 py-2 shadow-sm">
                  <span className={`inline-flex rounded-lg p-2 ${profileData.is_video_enabled ? "bg-teal-100 text-teal-700" : "bg-slate-100 text-slate-500"}`}>
                    {props.isUpdatingVideoCalling ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Video className="h-4 w-4" />
                    )}
                  </span>
                  <div className="text-left">
                    <p className="text-sm font-semibold">Video Calling</p>
                    <p className="text-xs text-muted-foreground">
                      {profileData.is_video_enabled ? "Enabled" : "Disabled"}
                    </p>
                  </div>
                  <Switch
                    checked={Boolean(profileData.is_video_enabled)}
                    disabled={props.isUpdatingVideoCalling}
                    onCheckedChange={props.onVideoCallingChange}
                    aria-label="Toggle video calling availability"
                  />
                </div>
              ) : null}
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2 text-sm text-muted-foreground lg:grid-cols-3">
          {profileData.clinic_name && (
            <p className="flex min-w-0 items-center justify-center gap-2 sm:justify-start">
              <Building2 className="h-4 w-4" />
              <span className="truncate">{profileData.clinic_name}</span>
            </p>
          )}
            {profileData.department && (
              <p className="flex items-center justify-center gap-2 sm:justify-start">
                <Briefcase className="h-4 w-4" />
                {profileData.department}
              </p>
            )}
            {props.isIndependentDoctor && (
              <p className="flex items-center justify-center gap-2 sm:justify-start">
                <Stethoscope className="h-4 w-4" />
                Solo Doctor
              </p>
            )}
            {!props.isPatientRole ? (
              <p className="flex items-center justify-center gap-2 sm:justify-start">
                <Calendar className="h-4 w-4" />
                Joined {formatDate(profileData.created_at || profileData.last_login_at)}
              </p>
            ) : null}
          </div>
          </div>
        </div>

          <Separator className="my-4" />

          <div className="grid grid-cols-2 gap-3 text-sm lg:grid-cols-3">
            {profileData.email ? <p className="group flex min-w-0 items-center gap-2 rounded-xl border border-transparent bg-white/70 p-3 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-teal-200 hover:shadow-md">
              <Mail className="h-4 w-4 text-teal-600 transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6" />
              <span className="truncate">{profileData.email}</span>
            </p> : null}
            {profileData.phone ? <p className="group flex min-w-0 items-center gap-2 rounded-xl border border-transparent bg-white/70 p-3 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-teal-200 hover:shadow-md">
              <Phone className="h-4 w-4 text-teal-600 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6" />
              <span className="truncate">{profileData.phone}</span>
            </p> : null}
            {profileData.address ? <p className="group col-span-2 flex min-w-0 items-center gap-2 rounded-xl border border-transparent bg-white/70 p-3 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-teal-200 hover:shadow-md lg:col-span-1">
              <MapPin className="h-4 w-4 text-teal-600 transition-transform duration-300 group-hover:scale-110 group-hover:-translate-y-0.5" />
              <span className="truncate">{profileData.address}</span>
            </p> : null}
          </div>

          {props.isProfessionalRole ? (
            <>
              <Separator className="my-4" />
              <SectionTitle icon={Stethoscope} title="Professional Information" />
              <div className="grid grid-cols-2 gap-3 text-sm md:grid-cols-3 lg:grid-cols-4">
                <Detail icon={Briefcase} label="Department" value={profileData.department || "Not provided"} />
                <Detail icon={Stethoscope} label="Specialization" value={profileData.specialization || "Not provided"} />
                <Detail icon={GraduationCap} label="Qualification" value={profileData.qualification || "Not provided"} />
                <Detail icon={Award} label="Registration No." value={profileData.registration_number || "Not provided"} />
                <Detail icon={Briefcase} label="Experience" value={profileData.experience_years !== null && profileData.experience_years !== undefined ? `${profileData.experience_years} years` : "Not provided"} />
                {props.isDoctorRole ? <Detail icon={IndianRupee} label="Consultation Fee" value={`Rs ${Number(profileData.consultation_fee || 0).toFixed(2)}`} /> : null}
                {profileData.video_rate_per_minute !== null && profileData.video_rate_per_minute !== undefined ? <Detail icon={Video} label="Video Rate / Minute" value={`Rs ${Number(profileData.video_rate_per_minute).toFixed(2)}`} /> : null}
                <Detail icon={MapPin} label="Practice Location" value={location || "Not provided"} />
                <Detail icon={Calendar} label="Available Days" value={profileData.available_days ? formatAvailableDays(profileData.available_days) : "Not provided"} />
                <Detail icon={Clock} label="Available Time" value={hasAvailableTime ? `${formatTime(availableFrom)} - ${formatTime(availableTo)}` : "Not provided"} />
                {profileData.doctor_type ? <Detail icon={UserRound} label="Doctor Type" value={String(profileData.doctor_type).replace(/_/g, " ")} /> : null}
                {profileData.marketplace_status ? <Detail icon={BadgeCheck} label="Marketplace Status" value={String(profileData.marketplace_status).replace(/_/g, " ")} /> : null}
              </div>
            </>
          ) : null}

          {props.isPatientRole ? (
            <>
              <Separator className="my-4" />
              <SectionTitle icon={HeartPulse} title="Patient & Medical Information" />
              <div className="grid grid-cols-2 gap-3 text-sm md:grid-cols-3 lg:grid-cols-4">
                <Detail icon={UserRound} label="Gender" value={profileData.gender ? String(profileData.gender).replace(/_/g, " ") : "Not provided"} />
                <Detail icon={Calendar} label="Date of Birth" value={formatFullDate(profileData.date_of_birth)} />
                <Detail icon={Hash} label="Age" value={profileData.age !== null && profileData.age !== undefined ? `${profileData.age} years` : "Not provided"} />
                <Detail icon={Droplets} label="Blood Group" value={profileData.blood_group || "Not provided"} />
                <Detail icon={AlertTriangle} label="Allergies" value={profileData.allergies || "None reported"} />
                <Detail icon={Activity} label="Chronic Conditions" value={profileData.chronic_conditions || "None reported"} />
                <Detail icon={HeartPulse} label="Medical History" value={profileData.medical_history || "None reported"} />
                <Detail icon={Stethoscope} label="Current Medications" value={profileData.current_medications || "None reported"} />
                <Detail icon={UserRound} label="Emergency Contact" value={profileData.emergency_contact_name || "Not provided"} />
                <Detail icon={Phone} label="Emergency Phone" value={profileData.emergency_contact || "Not provided"} />
                <Detail icon={ShieldCheck} label="Relation" value={profileData.emergency_relation || "Not provided"} />
              </div>
            </>
          ) : null}

          <Separator className="my-4" />
          <SectionTitle icon={ShieldCheck} title="Account Information" />
          <div className="grid grid-cols-2 gap-3 text-sm md:grid-cols-3 lg:grid-cols-4">
            <Detail icon={Building2} label="Clinic" value={profileData.clinic_name || "Not assigned"} />
            {typeof profileData.is_active === "boolean" ? <Detail icon={Activity} label="Account Status" value={profileData.is_active ? "Active" : "Inactive"} /> : null}
            {!props.isPatientRole ? (
              <>
                <Detail icon={BadgeCheck} label="Verification" value={profileData.is_verified ? "Verified" : "Not verified"} />
                <Detail icon={Calendar} label="Joined On" value={formatFullDate(profileData.created_at)} />
                <Detail icon={Clock} label="Last Login" value={profileData.last_login_at ? new Date(profileData.last_login_at).toLocaleString("en-IN") : "Not available"} />
              </>
            ) : null}
          </div>
      </CardContent>
    </Card>
  );
}

function SectionTitle({ icon: Icon, title }: { icon: typeof Stethoscope; title: string }) {
  return (
    <div className="mb-3 flex items-center gap-2">
      <span className="inline-flex rounded-lg bg-teal-100 p-2 text-teal-700">
        <Icon className="h-4 w-4" />
      </span>
      <h3 className="font-semibold text-slate-900">{title}</h3>
    </div>
  );
}

function Detail({ icon: Icon, label, value }: { icon: typeof Stethoscope; label: string; value: string | number | null | undefined }) {
  if (value === null || value === undefined || String(value).trim() === "") return null;
  return (
    <div className="profile-detail-card group min-w-0 rounded-xl border border-slate-200/80 bg-white/75 p-3 shadow-sm backdrop-blur-sm transition-all duration-300 hover:-translate-y-1 hover:border-teal-300 hover:shadow-[0_12px_24px_-14px_rgba(13,148,136,0.55)]">
      <p className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
        <span className="inline-flex rounded-lg bg-teal-50 p-1.5 text-teal-600 transition-all duration-300 group-hover:rotate-3 group-hover:scale-110 group-hover:bg-teal-100">
          <Icon className="h-4 w-4 shrink-0" />
        </span>
        {label}
      </p>
      <p className="mt-1 break-words font-medium" title={String(value)}>
        {value}
      </p>
    </div>
  );
}
