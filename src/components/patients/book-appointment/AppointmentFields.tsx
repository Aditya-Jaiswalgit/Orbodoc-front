import { format } from "date-fns";
import {
  Calendar as CalendarIcon,
  Camera,
  Check,
  ChevronsUpDown,
  Clock,
  IndianRupee,
  Monitor,
  Stethoscope,
  Upload,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { SearchableTimeSelect } from "@/components/ui/searchable-time-select";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  consultationModes,
  type ConsultationMode,
  type DoctorOption,
} from "@/components/patients/book-appointment/types";

const getStartOfToday = () => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
};

const parseAvailableDayTokens = (value: string | undefined) =>
  String(value || "")
    .split(/[\s,/-]+/)
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);

const isDateAllowedForSchedule = (date: Date, availableDays: string | undefined) => {
  const tokens = parseAvailableDayTokens(availableDays);
  if (!tokens.length) return true;

  const weekday = date.toLocaleDateString("en-US", { weekday: "short" }).toLowerCase();
  const fullWeekday = date.toLocaleDateString("en-US", { weekday: "long" }).toLowerCase();

  return tokens.some((token) =>
    token === weekday ||
    token === fullWeekday ||
    weekday.startsWith(token) ||
    token.startsWith(weekday),
  );
};

type AppointmentFieldsProps = {
  availableSlots: string[];
  consultationMode: ConsultationMode;
  doctorPopoverOpen: boolean;
  doctorSearch: string;
  fieldErrors?: {
    selectedDoctor?: string;
    selectedDate?: string;
    selectedTime?: string;
  };
  filteredDoctors: DoctorOption[];
  loadingDoctors: boolean;
  loadingSlots: boolean;
  slotsError?: string;
  onRetrySlots?: () => void;
  notes: string;
  selectedDate?: Date;
  selectedDoctor: string;
  selectedDoctorInfo?: DoctorOption;
  selectedTime: string;
  patientPhotoFile?: File | null;
  setPatientPhotoFile?: (file: File | null) => void;
  setConsultationMode: (value: ConsultationMode) => void;
  setDoctorPopoverOpen: (value: boolean) => void;
  setDoctorSearch: (value: string) => void;
  setNotes: (value: string) => void;
  setSelectedDate: (value: Date | undefined) => void;
  setSelectedDoctor: (value: string) => void;
  setSelectedTime: (value: string) => void;
  setSymptoms: (value: string) => void;
  slotLabelMap: Map<string, string>;
  symptoms: string;
  hideDoctorSelector?: boolean;
  compact?: boolean;
  visitTypeSlot?: React.ReactNode;
};

export function AppointmentFields(props: AppointmentFieldsProps) {
  const formatMoney = (value: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(Number.isFinite(value) ? value : 0);

  const isIndependentDoctor =
    String(props.selectedDoctorInfo?.doctorType || "").toLowerCase() ===
    "independent_doctor";
  const isVideoEnabled =
    props.selectedDoctorInfo?.isDoctor === true &&
    props.selectedDoctorInfo?.isVideoEnabled === true;
  const showConsultationFee =
    Number(props.selectedDoctorInfo?.consultationFee || 0) > 0;
  const availableConsultationModes = isIndependentDoctor
    ? consultationModes.filter(
        (mode) => mode.value === "video" && isVideoEnabled,
      )
    : consultationModes.filter(
        (mode) => mode.value !== "video" || isVideoEnabled,
      );
  const invalidFieldClass = "border-red-500 focus-visible:ring-red-500";

  return (
    <div className={cn(
      "grid w-full grid-cols-1 gap-x-5 gap-y-4 [&>div]:min-w-0",
      !props.compact && "md:grid-cols-2",
    )}>
      {!props.hideDoctorSelector ? <div className="space-y-1.5">
        <Label className="flex items-center gap-1.5 text-sm">
          <Stethoscope className="h-4 w-4" />
          Select Doctor <span className="text-destructive">*</span>
        </Label>
        <Popover open={props.doctorPopoverOpen} onOpenChange={props.setDoctorPopoverOpen}>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="outline"
              role="combobox"
              aria-expanded={props.doctorPopoverOpen}
              className={cn(
                "h-10 w-full justify-between font-normal",
                props.fieldErrors?.selectedDoctor && invalidFieldClass,
              )}
              disabled={props.loadingDoctors}
            >
              {props.selectedDoctorInfo
                ? `${props.selectedDoctorInfo.name}${props.selectedDoctorInfo.department ? ` - ${props.selectedDoctorInfo.department}` : ""}`
                : props.loadingDoctors
                  ? "Loading doctors..."
                  : "Choose a doctor"}
              <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
            <Command>
              <CommandInput placeholder="Search doctor name or specialization..." value={props.doctorSearch} onValueChange={props.setDoctorSearch} />
              <CommandList>
                <CommandEmpty>No doctor found.</CommandEmpty>
                {props.filteredDoctors.map((doctor) => (
                  <CommandItem
                    key={doctor.id}
                    value={`${doctor.name} ${doctor.department || ""}`}
                    onSelect={() => {
                      props.setSelectedDoctor(doctor.id);
                      props.setDoctorSearch("");
                      props.setDoctorPopoverOpen(false);
                    }}
                  >
                    <Check className={cn("mr-2 h-4 w-4", props.selectedDoctor === doctor.id ? "opacity-100" : "opacity-0")} />
                    <div className="flex flex-col">
                      <span>{doctor.name}</span>
                      <span className="text-xs text-muted-foreground">{doctor.department || "General"}</span>
                    </div>
                  </CommandItem>
                ))}
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>
        {props.fieldErrors?.selectedDoctor ? (
          <p className="text-xs font-medium text-red-600">{props.fieldErrors.selectedDoctor}</p>
        ) : null}
        {props.selectedDoctorInfo ? (
          <div className="space-y-2">
            <p className="text-xs text-muted-foreground">
              Specialization: {props.selectedDoctorInfo.department}
            </p>
            {showConsultationFee && !props.visitTypeSlot ? (
              <div className="rounded-xl border border-primary/20 bg-primary/5 p-3">
                <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                  <IndianRupee className="h-4 w-4 text-primary" />
                  Consultation Fee
                </div>
                <p className="mt-1 text-base font-semibold text-foreground">
                  {formatMoney(Number(props.selectedDoctorInfo?.consultationFee || 0))}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  The consultation fee applies to both video and in-person appointments.
                </p>
              </div>
            ) : null}
          </div>
        ) : null}
      </div> : null}

      <div className="space-y-1.5">
        <Label className="flex items-center gap-1.5 text-sm">
          <Monitor className="h-4 w-4" />
          Consultation Mode <span className="text-destructive">*</span>
        </Label>
        <Select
          value={
            isIndependentDoctor && isVideoEnabled
              ? "video"
              : props.consultationMode
          }
          onValueChange={(value: ConsultationMode) =>
            props.setConsultationMode(
              isIndependentDoctor && isVideoEnabled ? "video" : value,
            )
          }
        >
          <SelectTrigger className="h-10">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {availableConsultationModes.map((mode) => (
              <SelectItem key={mode.value} value={mode.value}>
                {mode.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {props.visitTypeSlot ? (
        <div className={cn(!props.compact && "md:col-span-2")}>
          {props.visitTypeSlot}
        </div>
      ) : null}

      <div className="space-y-1.5">
        <Label className="flex items-center gap-1.5 text-sm">
          <CalendarIcon className="h-4 w-4" />
          Appointment Date <span className="text-destructive">*</span>
        </Label>
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className={cn(
                "h-10 w-full justify-start text-left font-normal",
                !props.selectedDate && "text-muted-foreground",
                props.fieldErrors?.selectedDate && invalidFieldClass,
              )}
            >
              <CalendarIcon className="mr-2 h-4 w-4" />
              {props.selectedDate ? format(props.selectedDate, "PPP") : <span>Pick a date</span>}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="single"
              selected={props.selectedDate}
              onSelect={props.setSelectedDate}
              captionLayout="dropdown"
              fromYear={new Date().getFullYear()}
              toYear={new Date().getFullYear() + 10}
              disabled={(date) => {
                if (date < getStartOfToday()) return true;
                if (!props.selectedDoctorInfo?.availableDays) return false;
                return !isDateAllowedForSchedule(date, props.selectedDoctorInfo.availableDays);
              }}
              initialFocus
            />
          </PopoverContent>
        </Popover>
        {props.fieldErrors?.selectedDate ? (
          <p className="text-xs font-medium text-red-600">{props.fieldErrors.selectedDate}</p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <Label className="flex items-center gap-1.5 text-sm">
          <Clock className="h-4 w-4" />
          Appointment Time <span className="text-destructive">*</span>
        </Label>
        <SearchableTimeSelect
          value={props.selectedTime}
          onValueChange={props.setSelectedTime}
          options={props.availableSlots.map((time) => ({
            value: time,
            label: props.slotLabelMap.get(time) || time,
          }))}
          placeholder={props.loadingSlots ? "Loading slots..." : "Select time slot"}
          searchPlaceholder="Search time slot..."
          emptyText={props.loadingSlots ? "Loading slots..." : "No time slots available."}
          disabled={props.loadingSlots}
          className={props.fieldErrors?.selectedTime ? invalidFieldClass : undefined}
        />
        {props.fieldErrors?.selectedTime ? (
          <p className="text-xs font-medium text-red-600">{props.fieldErrors.selectedTime}</p>
        ) : null}
        {props.slotsError ? (
          <div className="flex items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
            <span className="min-w-0">{props.slotsError}</span>
            {props.onRetrySlots ? (
              <button type="button" onClick={props.onRetrySlots} className="shrink-0 font-semibold text-amber-900 underline underline-offset-2">
                Retry
              </button>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className={cn("space-y-1.5", !props.compact && "md:col-span-2")}>
        <Label className="text-sm">Symptoms</Label>
        <Textarea rows={props.compact ? 2 : 3} value={props.symptoms} onChange={(event) => props.setSymptoms(event.target.value)} placeholder="Enter symptoms" />
      </div>
      <div className={cn("space-y-1.5", !props.compact && "md:col-span-2")}>
        <Label className="text-sm">Notes</Label>
        <Textarea rows={props.compact ? 2 : 3} value={props.notes} onChange={(event) => props.setNotes(event.target.value)} placeholder="Enter notes" />
      </div>
    </div>
  );
}
