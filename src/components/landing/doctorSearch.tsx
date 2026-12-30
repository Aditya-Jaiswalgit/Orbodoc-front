import { AlertCircle, BriefcaseBusiness, Building2, Check, ChevronDown, ChevronLeft, ChevronRight, FilterX, GraduationCap, MapPin, RefreshCcw, Search, Sparkles, Video, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import type { IndiaState } from "@/types/auth/signup";
import {
  DEFAULT_PAGE_SIZE,
  PAGINATION_VISIBILITY_THRESHOLD,
} from "@/config/pagination";

type SearchableOption = { value: string; label: string };

export function SearchableDropdown({ value, options, placeholder, searchPlaceholder, disabled, invalid = false, icon: Icon, onChange }: {
  value: string;
  options: SearchableOption[];
  placeholder: string;
  searchPlaceholder: string;
  disabled?: boolean;
  invalid?: boolean;
  icon: typeof MapPin;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const selected = options.find((option) => option.value === value);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button type="button" disabled={disabled} aria-expanded={open} aria-invalid={invalid} className={`flex min-h-12 min-w-0 w-full items-center gap-1 rounded-xl border bg-white px-2.5 py-2 text-left text-sm leading-[1.2] text-[#233a43] shadow-sm transition disabled:cursor-not-allowed disabled:opacity-50 sm:h-12 sm:gap-2 sm:px-3 sm:py-0 ${invalid ? "border-red-400 ring-4 ring-red-50 hover:border-red-500" : "border-[#e3ecea] hover:border-[#b9d8d2]"}`}>
          <Icon className="hidden h-4 w-4 shrink-0 text-[#5b7079] min-[400px]:block sm:block" />
          <span className="min-w-0 flex-1 whitespace-normal break-normal">{selected?.label || placeholder}</span>
          <ChevronDown className="h-4 w-4 shrink-0 text-[#789099]" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" sideOffset={6} collisionPadding={12} className="w-[var(--radix-popover-trigger-width)] min-w-[220px] max-w-[calc(100vw-24px)] p-0">
        <Command>
          <CommandInput placeholder={searchPlaceholder} />
          <CommandList className="max-h-[min(280px,45vh)] overscroll-contain overflow-y-auto">
            <CommandEmpty>No matching option found.</CommandEmpty>
            <CommandGroup>
              {options.map((option) => (
                <CommandItem key={option.value} value={`${option.label} ${option.value}`} onSelect={() => { onChange(option.value); setOpen(false); }} className="py-2.5">
                  <Check className={`mr-2 h-4 w-4 shrink-0 ${value === option.value ? "opacity-100" : "opacity-0"}`} />
                  <span className="truncate">{option.label}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

export function MultiSearchableDropdown({
  values,
  options,
  placeholder = "All departments",
  searchPlaceholder = "Search...",
  icon: Icon,
  onChange,
}: {
  values: string[];
  options: SearchableOption[];
  placeholder?: string;
  searchPlaceholder?: string;
  icon: typeof MapPin;
  onChange: (values: string[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const selectedOptions = options.filter((o) => values.includes(o.value));

  const toggle = (val: string) => {
    onChange(values.includes(val) ? values.filter((v) => v !== val) : [...values, val]);
  };

  const triggerLabel =
    selectedOptions.length === 0
      ? placeholder
      : selectedOptions.length === 1
        ? selectedOptions[0].label
        : `${selectedOptions.length} selected`;

  return (
    <div className="space-y-1.5">
      <Popover open={open} onOpenChange={setOpen}>
        <div className="relative flex h-11 min-w-0 w-full items-center rounded-xl border border-slate-200 bg-white shadow-xs transition hover:border-teal-300">
          <PopoverTrigger asChild>
            <button
              type="button"
              aria-expanded={open}
              className="flex h-full min-w-0 flex-1 items-center gap-2 rounded-xl px-3 text-left text-sm text-slate-800"
            >
              <Icon className="h-4 w-4 shrink-0 text-slate-400" />
              <span className={`min-w-0 flex-1 truncate ${selectedOptions.length === 0 ? "text-slate-500" : "font-medium text-slate-800"}`}>
                {triggerLabel}
              </span>
              <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
            </button>
          </PopoverTrigger>
          {selectedOptions.length > 0 && (
            <button
              type="button"
              aria-label="Clear selection"
              onClick={() => onChange([])}
              className="mr-1.5 rounded-full p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        <PopoverContent align="start" sideOffset={6} collisionPadding={12} className="w-[var(--radix-popover-trigger-width)] min-w-[240px] max-w-[calc(100vw-24px)] p-0">
          <Command>
            <CommandInput placeholder={searchPlaceholder} />
            {selectedOptions.length > 0 && (
              <div className="flex items-center justify-between border-b border-slate-100 px-3 py-1.5 text-[11px] text-slate-500">
                <span>{selectedOptions.length} selected</span>
                <button
                  type="button"
                  onClick={() => onChange([])}
                  className="font-medium text-teal-700 hover:underline"
                >
                  All departments
                </button>
              </div>
            )}
            <CommandList className="max-h-[220px] overscroll-contain overflow-y-auto">
              <CommandEmpty>No matching option found.</CommandEmpty>
              <CommandGroup>
                {options.map((option) => {
                  const isChecked = values.includes(option.value);
                  return (
                    <CommandItem
                      key={option.value}
                      value={`${option.label} ${option.value}`}
                      onSelect={() => toggle(option.value)}
                      className="cursor-pointer py-2"
                    >
                      <span
                        className={`mr-2 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition ${
                          isChecked
                            ? "border-teal-600 bg-teal-600 text-white"
                            : "border-slate-300 bg-white"
                        }`}
                      >
                        {isChecked && <Check className="h-3 w-3" />}
                      </span>
                      <span className="truncate">{option.label}</span>
                    </CommandItem>
                  );
                })}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      {selectedOptions.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {selectedOptions.map((option) => (
            <span
              key={option.value}
              className="inline-flex items-center gap-1 rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-xs font-medium text-teal-800"
            >
              {option.label}
              <button
                type="button"
                onClick={() => toggle(option.value)}
                className="rounded-full p-0.5 text-teal-600 hover:bg-teal-100 hover:text-teal-900"
                aria-label={`Remove ${option.label}`}
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export type LandingDoctor = {
  id: string;
  clinicId: string;
  clinicName?: string;
  fullName: string;
  specialization: string;
  department?: string;
  qualification?: string;
  experienceYears?: number;
  doctorType?: string;
  consultationFee?: number;
  videoRatePerMinute?: number;
  avgRating: number;
  reviewsCount: number;
  sessionFee: number;
  sessionDurationMinutes: number;
  pricingLabel?: string;
  supportsVideo: boolean;
  avatarColor: string | null;
  profilePhotoUrl?: string;
  city: string;
};

type DoctorCardProps = {
  doctor: LandingDoctor;
  onVideoClick: (doctor: LandingDoctor) => void;
};

function stringToColor(input: string) {
  const palette = ["#0f9b7a", "#3178d4", "#d4652f", "#6d5ce8", "#0f766e", "#c05621", "#7c3aed", "#0284c7"];
  const hash = Array.from(input).reduce((total, char) => total + char.charCodeAt(0), 0);
  return palette[hash % palette.length];
}

function getInitials(fullName: string) {
  return fullName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");
}

export function DoctorCard({ doctor, onVideoClick }: DoctorCardProps) {
  const avatarColor = doctor.avatarColor || stringToColor(doctor.id);
  const profileDetails = [
    doctor.department
      ? { label: "Department", value: doctor.department, icon: Building2 }
      : null,
    doctor.qualification
      ? { label: "Qualification", value: doctor.qualification, icon: GraduationCap }
      : null,
    doctor.experienceYears !== undefined
      ? {
          label: "Experience",
          value: `${doctor.experienceYears} ${doctor.experienceYears === 1 ? "year" : "years"} experience`,
          icon: BriefcaseBusiness,
        }
      : null,
  ].filter((detail): detail is { label: string; value: string; icon: typeof Building2 } => Boolean(detail));

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-[24px] border border-[#d7e4e1] bg-white shadow-[0_12px_28px_rgba(15,23,42,0.04)]">
      <div className="flex-1 p-5">
        <div
          className="landing-card-media relative mx-auto grid h-20 w-20 place-items-center overflow-hidden rounded-full text-4xl font-bold text-white"
          style={{ backgroundColor: avatarColor }}
        >
          <span aria-hidden="true">{getInitials(doctor.fullName)}</span>
          {doctor.profilePhotoUrl ? (
            <img
              key={doctor.profilePhotoUrl}
              src={doctor.profilePhotoUrl}
              alt={`${doctor.fullName} profile`}
              className="absolute inset-0 h-full w-full object-cover"
              loading="lazy"
              onError={(event) => {
                event.currentTarget.style.display = "none";
              }}
            />
          ) : null}
        </div>
        <h4 className="mt-4 text-center text-xl font-bold leading-tight text-[#0f172a] sm:text-[1.75rem]">{doctor.fullName}</h4>
        <p className="mt-1 text-center text-sm text-[#6f858e]">{doctor.specialization}</p>
        {profileDetails.length ? (
          <dl className="mx-auto mt-3 grid max-w-[16rem] gap-2 border-y border-[#edf3f1] py-3">
            {profileDetails.map(({ label, value, icon: Icon }) => (
              <div key={label} className="flex min-w-0 items-start gap-2 text-sm text-[#475e68]">
                <Icon className="mt-0.5 h-4 w-4 shrink-0 text-[#0f766e]" aria-hidden="true" />
                <div className="min-w-0 leading-5">
                  <dt className="sr-only">{label}</dt>
                  <dd className="break-words">{value}</dd>
                </div>
              </div>
            ))}
          </dl>
        ) : null}
        <div className="mt-3 flex items-center justify-center gap-1.5 text-[#475e68]">
          <MapPin className="h-4 w-4 text-[#0f766e]" />
          <span className="text-sm">{doctor.city || "Online"}</span>
        </div>
        <p className="mt-3 text-center text-base text-[#29424b]">
          <span className="font-bold text-[#0f766e]">Rs {doctor.sessionFee.toLocaleString("en-IN")}</span>
          {` / ${doctor.pricingLabel || "session"} - `}
          {doctor.sessionDurationMinutes} min
        </p>
      </div>
      <div className="border-t border-[#e4eeec] p-3">
        {doctor.supportsVideo ? (
          <button
            type="button"
            onClick={() => onVideoClick(doctor)}
            className="inline-flex w-full items-center justify-center rounded-xl bg-[#dff1ec] px-3 py-2 text-sm font-semibold text-[#0f766e]"
          >
            <Video className="mr-1 h-4 w-4" /> Video
          </button>
        ) : null}
      </div>
    </article>
  );
}

function DoctorCardSkeleton() {
  return (
    <article className="overflow-hidden rounded-[24px] border border-[#d7e4e1] bg-white shadow-[0_12px_28px_rgba(15,23,42,0.04)]">
      <div className="space-y-4 p-5">
        <Skeleton className="mx-auto h-20 w-20 rounded-full" />
        <Skeleton className="h-8 w-3/4 mx-auto" />
        <Skeleton className="h-4 w-1/2 mx-auto" />
        <Skeleton className="h-4 w-2/3 mx-auto" />
        <Skeleton className="h-5 w-3/4 mx-auto" />
      </div>
      <div className="border-t border-[#e4eeec] p-3">
        <Skeleton className="h-10 rounded-xl" />
      </div>
    </article>
  );
}

type DoctorListProps = {
  doctors: LandingDoctor[];
  loading: boolean;
  error: string;
  onRetry: () => void;
  onVideoClick: (doctor: LandingDoctor) => void;
};

export function DoctorList({ doctors, loading, error, onRetry, onVideoClick }: DoctorListProps) {
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = DEFAULT_PAGE_SIZE;

  useEffect(() => {
    setCurrentPage(1);
  }, [doctors]);

  const totalPages = Math.max(1, Math.ceil(doctors.length / pageSize));
  const paginatedDoctors = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return doctors.slice(startIndex, startIndex + pageSize);
  }, [currentPage, doctors]);

  if (loading) {
    return (
      <div className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <DoctorCardSkeleton key={index} />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="mt-8 rounded-[24px] border border-red-200 bg-red-50 px-6 py-10 text-center">
        <AlertCircle className="mx-auto h-10 w-10 text-red-500" />
        <p className="mt-3 text-sm font-semibold text-red-700">{error}</p>
        <Button type="button" variant="outline" onClick={onRetry} className="mt-4 border-red-200 bg-white text-red-700 hover:bg-red-100">
          <RefreshCcw className="mr-2 h-4 w-4" /> Retry
        </Button>
      </div>
    );
  }

  if (!doctors.length) {
    return (
      <div className="mt-8 rounded-[24px] border border-[#d7e4e1] bg-white px-6 py-12 text-center">
        <Search className="mx-auto h-10 w-10 text-[#8aa0a8]" />
        <h4 className="mt-4 text-xl font-bold text-[#0f172a]">No doctors found</h4>
        <p className="mt-2 text-sm text-[#607883]">Try another doctor name, another city, or remove the specialty filter.</p>
      </div>
    );
  }

  return (
    <div className="mt-8 space-y-6">
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {paginatedDoctors.map((doctor) => (
          <DoctorCard key={doctor.id} doctor={doctor} onVideoClick={onVideoClick} />
        ))}
      </div>

      {doctors.length > PAGINATION_VISIBILITY_THRESHOLD ? (
        <div className="flex flex-col items-center justify-between gap-3 rounded-[20px] border border-[#d7e4e1] bg-white px-4 py-3 sm:flex-row">
          <p className="text-center text-sm text-[#607883] sm:text-left">
            Showing {(currentPage - 1) * pageSize + 1}-{Math.min(currentPage * pageSize, doctors.length)} of {doctors.length} doctors
          </p>
          <div className="flex w-full flex-wrap items-center justify-center gap-2 sm:w-auto sm:flex-nowrap">
            <Button
              type="button"
              variant="outline"
              onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
              disabled={currentPage === 1}
              className="h-10 rounded-xl border-[#d7e4e1] px-3 text-[#29424b]"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {Array.from({ length: totalPages }).map((_, index) => {
                const pageNumber = index + 1;
                const active = pageNumber === currentPage;
                return (
                  <button
                    key={pageNumber}
                    type="button"
                    onClick={() => setCurrentPage(pageNumber)}
                    className={`grid h-10 w-10 place-items-center rounded-xl border text-sm font-semibold transition ${
                      active
                        ? "border-[#0f766e] bg-[#0f766e] text-white"
                        : "border-[#d7e4e1] bg-white text-[#29424b] hover:border-[#0f766e] hover:text-[#0f766e]"
                    }`}
                  >
                    {pageNumber}
                  </button>
                );
              })}
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
              disabled={currentPage === totalPages}
              className="h-10 rounded-xl border-[#d7e4e1] px-3 text-[#29424b]"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

type DoctorSearchSectionProps = {
  query: string;
  stateId: string;
  city: string;
  specialty: string;
  states: IndiaState[];
  cities: string[];
  specialties: string[];
  doctors: LandingDoctor[];
  loading: boolean;
  error: string;
  citiesLoading: boolean;
  onQueryChange: (value: string) => void;
  onStateChange: (value: string) => void;
  onCityChange: (value: string) => void;
  onSpecialtyChange: (value: string) => void;
  onSearch: () => void;
  onRetry: () => void;
  onVideoClick: (doctor: LandingDoctor) => void;
};

export function DoctorSearchSection(props: DoctorSearchSectionProps) {
  const stateOptions = Array.isArray(props.states) ? props.states : [];
  const cityValues = Array.isArray(props.cities) ? props.cities : [];
  const specialtyValues = Array.isArray(props.specialties) ? props.specialties : [];

  const cityOptions = useMemo(
    () => ["all", ...cityValues.filter(Boolean).map((item) => item.toLowerCase())]
      .filter((value, index, array) => array.indexOf(value) === index),
    [cityValues],
  );
  const specialtyOptions = useMemo(
    () => ["all", ...specialtyValues.filter(Boolean).map((item) => item.toLowerCase())]
      .filter((value, index, array) => array.indexOf(value) === index),
    [specialtyValues],
  );
  const searchHandlerRef = useRef(props.onSearch);
  const initialFiltersRef = useRef(true);

  useEffect(() => {
    searchHandlerRef.current = props.onSearch;
  }, [props.onSearch]);

  useEffect(() => {
    if (initialFiltersRef.current) {
      initialFiltersRef.current = false;
      return;
    }

    const timer = window.setTimeout(() => searchHandlerRef.current(), 350);
    return () => window.clearTimeout(timer);
  }, [props.query, props.stateId, props.city, props.specialty]);

  return (
    <div className="mx-auto mt-8 max-w-7xl rounded-[24px] border border-[#d7e7e3] bg-[#f7fbfa] p-2.5 sm:mt-10 sm:rounded-[30px] sm:p-6">
      <div className="rounded-[20px] border border-[#d6e7e3] bg-white p-2.5 shadow-[0_10px_30px_rgba(15,118,110,0.05)] sm:rounded-[24px] sm:p-3">
        <div className="grid grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)] gap-2 sm:grid-cols-2 xl:grid-cols-[minmax(0,1.5fr)_repeat(3,minmax(0,1fr))]">
          <div className="relative col-span-2 xl:col-span-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5b7079]" />
            <Input
              value={props.query}
              onChange={(event) => props.onQueryChange(event.target.value)}
              placeholder="Search doctors, specialties"
              className="h-12 rounded-xl border-[#e3ecea] pl-9 pr-10 text-xs text-[#233a43] shadow-sm placeholder:text-[#5b7079] sm:text-sm"
            />
            {props.query ? (
              <button type="button" onClick={() => props.onQueryChange("")} aria-label="Clear doctor search" title="Clear search" className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-[#607883] transition hover:bg-[#eaf6f3] hover:text-[#0f766e]">
                <X className="h-4 w-4" />
              </button>
            ) : null}
          </div>
          <SearchableDropdown value={props.stateId} onChange={props.onStateChange} icon={MapPin} placeholder="Select state" searchPlaceholder="Search state..." options={[{ value: "all", label: "All States" }, ...stateOptions.map((state) => ({ value: String(state.id), label: state.state_name }))]} />
          <SearchableDropdown value={props.city} onChange={props.onCityChange} icon={MapPin} disabled={props.stateId === "all" || props.citiesLoading} placeholder={props.stateId === "all" ? "Select state first" : props.citiesLoading ? "Loading cities..." : "Select city"} searchPlaceholder="Search city..." options={cityOptions.map((option) => ({ value: option, label: option === "all" ? "All Cities" : option.replace(/\b\w/g, (char) => char.toUpperCase()) }))} />
          <div className="col-span-2 grid min-w-0 grid-cols-[minmax(0,1fr)_48px] gap-2 xl:col-span-1">
            <SearchableDropdown value={props.specialty} onChange={props.onSpecialtyChange} icon={Sparkles} placeholder="All Specialities" searchPlaceholder="Search speciality..." options={specialtyOptions.map((option) => ({ value: option, label: option === "all" ? "All Specialities" : option.replace(/\b\w/g, (char) => char.toUpperCase()) }))} />
            <button
              type="button"
              aria-label="Clear all doctor filters"
              title="Clear filters"
              disabled={props.stateId === "all" && props.city === "all" && props.specialty === "all"}
              onClick={() => {
                props.onStateChange("all");
                props.onCityChange("all");
                props.onSpecialtyChange("all");
              }}
              className="grid min-h-12 w-12 place-items-center rounded-xl border border-[#cfe3df] bg-[#eef9f7] text-[#0f766e] shadow-sm transition hover:border-[#0f766e] hover:bg-[#0f766e] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
            >
              <FilterX className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      <DoctorList
        doctors={props.doctors}
        loading={props.loading}
        error={props.error}
        onRetry={props.onRetry}
        onVideoClick={props.onVideoClick}
      />
    </div>
  );
}
