import { API_ROOT } from "@/config/api";
import { fetchMyClinics } from "@/services/api/clinics/myClinics";
import { fetchClinicLogoBlob } from "@/services/api/clinics/clinicLogo";
import { type ChangeEvent, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { buildDashboardPath } from "@/features/dashboard/utils/dashboardLinks";
import { format } from "date-fns";
import { useAuth } from "@/contexts/AuthContext";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "@/hooks/use-toast";
import { useObjectPermission } from "@/features/permissions/useObjectPermission";
import { useClinicCreatePermission } from "@/hooks/useClinicCreatePermission";
import { cn } from "@/lib/utils";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { SearchableDropdown } from "@/components/landing/doctorSearch";
import { FACILITY_CATEGORIES, getFacilityLabels } from "@/utils/facilityHelper";
import { fetchFacilityCategories } from "@/services/api/auth/signupService";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { RefreshButton } from "@/components/common/RefreshButton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ListPagination } from "@/components/ui/list-pagination";
import { DEFAULT_PAGE_SIZE } from "@/config/pagination";
import { Calendar as CalendarPicker } from "@/components/ui/calendar";
import { createTimeOptions, SearchableTimeSelect } from "@/components/ui/searchable-time-select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  DropdownMenu,
  ColumnMenuContent,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Building2,
  Search,
  MoreVertical,
  Edit,
  Trash2,
  Mail,
  Phone,
  MapPin,
  LocateFixed,
  Calendar,
  Users,
  Plus,
  Eye,
  EyeOff,
  UserCog,
  Loader2,
  User,
  KeyRound,
  Camera,
  CalendarDays,
  CheckCircle2,
  XCircle,
  IndianRupee,
  Pill,
  RefreshCw,
  Columns3,
  X,
} from "lucide-react";
import {
  isTenDigitPhone,
  TEN_DIGIT_PHONE_MESSAGE,
} from "@/utils/phoneValidation";

interface Clinic {
  id: string;
  name: string;
  logo_url?: string;
  city?: string;
  state?: string;
  country?: string | null;
  city_id?: string | number;
  state_id?: string | number;
  website?: string | null;
  license_number?: string | null;
  available_days?: string | null;
  available_from?: string | null;
  available_to?: string | null;
  plan_id?: string | number | null;
  plan_name?: string | null;
  plan_type?: string | null;
  billing_cycle?: string | null;
  plan_started_at?: string | null;
  plan_ends_at?: string | null;
  plan_status?: string | null;
  plan_price?: string | number | null;
  amount_paid?: string | number | null;
  subscription_plan?: string;
  subscription_status?: string;
  address: string;
  entity_type?: string | null;
  facility_category?: string | null;
  registration_number?: string | null;
  accreditation_number?: string | null;
  bed_capacity?: string | number | null;
  parent_org_id?: string | number | null;
  latitude?: string | number | null;
  longitude?: string | number | null;
  phone: string;
  email: string;
  created_at: string;
  updated_at: string;
  is_active: boolean;
  admin_count: string;
  staff_count?: string | number;
  status?: string;
  active?: boolean | number | string;
}

interface ClinicAdmin {
  id: string;
  email: string;
  full_name: string;
  phone: string;
  address: string;
  clinic_id?: string;
  clinic_name?: string;
  primary_clinic_id?: string | number;
  primary_clinic_name?: string;
  mapped_clinic_id?: string | number;
  mapped_clinic_name?: string;
  is_active: boolean;
  created_at: string;
}

interface Pagination {
  total: number;
  page: number;
  limit: number;
  pages: number;
}

type ClinicColumnKey =
  | "name"
  | "address"
  | "contact"
  | "created"
  | "country"
  | "website"
  | "license_number"
  | "available_days"
  | "available_from"
  | "available_to"
  | "admins"
  | "status"
  | "actions";

const clinicColumnOptions: Array<{
  key: ClinicColumnKey;
  label: string;
  defaultVisible: boolean;
}> = [
  { key: "name", label: "Clinic Name", defaultVisible: true },
  { key: "address", label: "Address", defaultVisible: true },
  { key: "contact", label: "Contact", defaultVisible: true },
  { key: "created", label: "Created", defaultVisible: false },
  { key: "country", label: "Country", defaultVisible: false },
  { key: "website", label: "Website", defaultVisible: false },
  { key: "license_number", label: "License Number", defaultVisible: false },
  { key: "available_days", label: "Available Days", defaultVisible: false },
  { key: "available_from", label: "Available From", defaultVisible: false },
  { key: "available_to", label: "Available To", defaultVisible: false },
  { key: "admins", label: "Admins", defaultVisible: true },
  { key: "status", label: "Status", defaultVisible: true },
  { key: "actions", label: "Actions", defaultVisible: true },
];

const clinicTimeOptions = createTimeOptions();
const CLINIC_TIME_PATTERN = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

const toClinicApiTime = (value: string) =>
  value ? `${value}:00` : null;

const ClinicViewField = ({
  label,
  value,
  className,
  delay = 0,
}: {
  label: string;
  value?: string | number | null;
  className?: string;
  delay?: number;
}) => (
  <div
    className={cn(
      "min-w-0 animate-in space-y-1 fade-in slide-in-from-bottom-2 duration-500",
      className,
    )}
    style={{ animationDelay: `${delay}ms`, animationFillMode: "both" }}
  >
    <p className="text-xs font-bold tracking-wide text-foreground/80">
      {label}
    </p>
    <div className="break-words text-sm font-normal leading-relaxed text-muted-foreground sm:text-[15px]">
      {value === null || value === undefined || value === "" ? "—" : value}
    </div>
  </div>
);

interface ClinicDashboardStats {
  appointments_today: number;
  completed_today: number;
  cancelled_today: number;
  treatment_revenue_today: number;
  medicine_revenue_today: number;
  total_active_patients: number;
  low_stock_medicines: number;
  pending_lab_tests: number;
}

interface SubscriptionPlan {
  id: number;
  plan_name: string;
  max_staff?: number;
  max_patients?: number;
}

interface UserRoleRecord {
  role_id: string | number;
  role_name: string;
}

interface IndiaState {
  id: number;
  state_code: string;
  state_name: string;
}

interface IndiaCity {
  id: number;
  city_name: string;
}

// Form schema for clinic admin
const clinicAdminFormSchema = z.object({
  email: z
    .string()
    .trim()
    .email({ message: "Please enter a valid email address" })
    .max(255, { message: "Email must be less than 255 characters" }),
  password: z
    .string()
    .min(6, { message: "Password must be at least 6 characters" }),
  full_name: z
    .string()
    .trim()
    .min(2, { message: "Name must be at least 2 characters" })
    .max(100, { message: "Name must be less than 100 characters" }),
  phone: z
    .string()
    .trim()
    .refine(isTenDigitPhone, { message: TEN_DIGIT_PHONE_MESSAGE }),
  address: z
    .string()
    .trim()
    .max(500, { message: "Address must be less than 500 characters" }),
});

// Form schema for editing clinic admin
const editClinicAdminFormSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(2, { message: "Name must be at least 2 characters" })
    .max(100, { message: "Name must be less than 100 characters" }),
  phone: z
    .string()
    .trim()
    .refine(isTenDigitPhone, { message: TEN_DIGIT_PHONE_MESSAGE }),
  address: z
    .string()
    .trim()
    .max(500, { message: "Address must be less than 500 characters" }),
  is_active: z
    .preprocess((value) => {
      if (value === 1 || value === "1" || value === "true") return true;
      if (value === 0 || value === "0" || value === "false") return false;
      return value;
    }, z.boolean())
    .optional(),
});

// Form schema for editing clinic
const editClinicFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, { message: "Clinic name must be at least 2 characters" })
    .max(255, { message: "Clinic name must be less than 255 characters" }),
  email: z
    .string()
    .trim()
    .email({ message: "Please enter a valid email address" })
    .max(255, { message: "Email must be less than 255 characters" }),
  phone: z
    .string()
    .trim()
    .refine(isTenDigitPhone, { message: TEN_DIGIT_PHONE_MESSAGE }),
  address: z
    .string()
    .trim()
    .min(5, { message: "Address must be at least 5 characters" })
    .max(500, { message: "Address must be less than 500 characters" }),
  city: z
    .string()
    .trim()
    .min(2, { message: "City is required" })
    .max(100, { message: "City must be less than 100 characters" }),
  state: z
    .string()
    .trim()
    .min(2, { message: "State is required" })
    .max(100, { message: "State must be less than 100 characters" }),
  country: z
    .string()
    .trim()
    .min(2, { message: "Country is required" })
    .max(100, { message: "Country must be less than 100 characters" }),
  website: z
    .string()
    .trim()
    .max(255, { message: "Website must be less than 255 characters" }),
  license_number: z
    .string()
    .trim()
    .max(100, { message: "License number must be less than 100 characters" }),
  available_days: z
    .string()
    .trim()
    .max(50, { message: "Available days must be less than 50 characters" }),
  available_from: z
    .string()
    .refine((value) => !value || CLINIC_TIME_PATTERN.test(value), {
      message: "Select a valid opening time",
    }),
  available_to: z
    .string()
    .refine((value) => !value || CLINIC_TIME_PATTERN.test(value), {
      message: "Select a valid closing time",
    }),
  logo_url: z.string().trim().optional(),
  latitude: z
    .string()
    .trim()
    .optional()
    .refine(
      (v) => !v || (Number.isFinite(Number(v)) && Number(v) >= -90 && Number(v) <= 90),
      { message: "Latitude must be between -90 and 90" },
    ),
  longitude: z
    .string()
    .trim()
    .optional()
    .refine(
      (v) => !v || (Number.isFinite(Number(v)) && Number(v) >= -180 && Number(v) <= 180),
      { message: "Longitude must be between -180 and 180" },
    ),
  entity_type: z.enum(["clinic", "hospital"]).optional(),
  facility_category: z.string().trim().max(120).optional(),
  registration_number: z.string().trim().max(100).optional(),
  accreditation_number: z.string().trim().max(100).optional(),
  bed_capacity: z.string().trim().optional(),
}).refine(
  (values) =>
    !values.available_from ||
    !values.available_to ||
    values.available_from < values.available_to,
  {
    message: "Available To must be later than Available From",
    path: ["available_to"],
  },
);

const createClinicFormSchema = z.object({
  name: z.string().trim().min(2),
  email: z.string().trim().email(),
  phone: z.string().trim().refine(isTenDigitPhone, {
    message: TEN_DIGIT_PHONE_MESSAGE,
  }),
  city: z.string().trim().min(2),
  state: z.string().trim().min(2),
  subscription_plan: z.string().trim().min(2),
  logo_url: z.string().trim().optional(),
});

type ClinicAdminFormValues = z.infer<typeof clinicAdminFormSchema>;
type EditClinicAdminFormValues = z.infer<typeof editClinicAdminFormSchema>;
type EditClinicFormValues = z.infer<typeof editClinicFormSchema>;
type CreateClinicFormValues = z.infer<typeof createClinicFormSchema>;

type CreateClinicAdminPayload = {
  clinic_id: string;
  role_id: number;
  full_name: string;
  email: string;
  phone: string;
  password: string;
  address: string;
};

type UpdateStaffPayload = {
  full_name: string;
  phone: string;
  address: string;
  is_active?: 0 | 1;
};

const asArray = <T,>(payload: unknown): T[] => {
  if (Array.isArray(payload)) return payload as T[];
  if (payload && typeof payload === "object") {
    const data = payload as Record<string, unknown>;
    if (Array.isArray(data.data)) return data.data as T[];
    if (Array.isArray(data.rows)) return data.rows as T[];
    if (Array.isArray(data.items)) return data.items as T[];
    if (Array.isArray(data.clinics)) return data.clinics as T[];
  }
  return [];
};

const normalizeRoleName = (roleName: string) =>
  roleName
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");

const asPagination = (payload: unknown): Pagination => {
  const source =
    payload && typeof payload === "object"
      ? (payload as Record<string, unknown>)
      : {};
  const readNumber = (value: unknown, fallback: number) => {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
  };
  return {
    total: readNumber(source.total, 0),
    page: readNumber(source.page, 1),
    limit: readNumber(source.limit, DEFAULT_PAGE_SIZE),
    pages: readNumber(source.pages, 1),
  };
};

const asActiveBoolean = (value: unknown): boolean => {
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value === 1;
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    if (normalized === "1" || normalized === "true" || normalized === "active")
      return true;
    if (
      normalized === "0" ||
      normalized === "false" ||
      normalized === "inactive"
    )
      return false;
  }
  return Boolean(value);
};

const normalizeClinic = (clinic: Clinic): Clinic => {
  const statusBasedActive =
    typeof clinic.status === "string"
      ? clinic.status.trim().toLowerCase() === "active"
      : undefined;
  return {
    ...clinic,
    is_active:
      typeof clinic.is_active !== "undefined"
        ? asActiveBoolean(clinic.is_active)
        : typeof statusBasedActive === "boolean"
          ? statusBasedActive
          : asActiveBoolean(clinic.active),
  };
};

const ALLOWED_LOGO_TYPES = ["image/jpeg", "image/png"] as const;
const MAX_LOGO_SIZE_BYTES = 2 * 1024 * 1024;

export default function Clinics() {
  const perm = useObjectPermission("clinics");
  const { canCreate, showUpgradeHint } = useClinicCreatePermission();
  const { activeClinic, activeClinicId, role, switchClinic, refreshClinics } = useAuth();
  const facilityLabels = useMemo(
    () => getFacilityLabels(activeClinic?.entity_type, role),
    [activeClinic?.entity_type, role],
  );
  const canManageActions = perm.canEdit || perm.canDelete;
  const navigate = useNavigate();
  const location = useLocation();
  const cameFromDashboard = Boolean(
    (location.state as { fromDashboard?: boolean } | null)?.fromDashboard,
  );
  const openDashboardModule = (path: string) => {
    navigate(path, {
      state: {
        fromClinicManagement: true,
        clinicManagementFromDashboard: cameFromDashboard,
      },
    });
  };
  const [clinics, setClinics] = useState<Clinic[]>([]);
  const [clinicAdmins, setClinicAdmins] = useState<ClinicAdmin[]>([]);
  const [filteredClinics, setFilteredClinics] = useState<Clinic[]>([]);
  const [visibleClinicColumns, setVisibleClinicColumns] = useState<Set<ClinicColumnKey>>(
    () =>
      new Set(
        clinicColumnOptions
          .filter((column) => column.defaultVisible)
          .map((column) => column.key),
      ),
  );
  const [searchQuery, setSearchQuery] = useState("");
  const dashboardClinicStatus = new URLSearchParams(location.search).get("status");
  const [statusFilter, setStatusFilter] = useState<string>(
    dashboardClinicStatus === "all" || dashboardClinicStatus === "inactive"
      ? dashboardClinicStatus
      : "active",
  );
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingAdmins, setIsLoadingAdmins] = useState(false);

  // Dialog states
  const [isAddClinicAdminOpen, setIsAddClinicAdminOpen] = useState(false);
  const [isViewClinicOpen, setIsViewClinicOpen] = useState(false);
  const [isEditClinicAdminOpen, setIsEditClinicAdminOpen] = useState(false);
  const [isEditClinicOpen, setIsEditClinicOpen] = useState(false);
  const [isCreateClinicOpen, setIsCreateClinicOpen] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [isViewAdminsOpen, setIsViewAdminsOpen] = useState(false);

  const [selectedClinic, setSelectedClinic] = useState<Clinic | null>(null);
  const [viewingClinic, setViewingClinic] = useState<Clinic | null>(null);
  const [selectedClinicAdmin, setSelectedClinicAdmin] =
    useState<ClinicAdmin | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isTogglingClinicId, setIsTogglingClinicId] = useState<string | null>(
    null,
  );
  const [pagination, setPagination] = useState<Pagination>({
    total: 0,
    page: 1,
    limit: DEFAULT_PAGE_SIZE,
    pages: 1,
  });
  const [selectedClinicId, setSelectedClinicId] = useState<string>("");
  const [selectedDashboardDate, setSelectedDashboardDate] = useState<Date>(
    () => new Date(),
  );
  const [clinicDashboardStats, setClinicDashboardStats] =
    useState<ClinicDashboardStats | null>(null);
  const [dashboardLoading, setDashboardLoading] = useState(false);
  const [isResettingPassword, setIsResettingPassword] = useState(false);
  const [isResetPasswordOpen, setIsResetPasswordOpen] = useState(false);
  const [resetPasswordValue, setResetPasswordValue] = useState("");
  const [resetPasswordConfirm, setResetPasswordConfirm] = useState("");
  const [showResetPassword, setShowResetPassword] = useState(false);
  const [showResetPasswordConfirm, setShowResetPasswordConfirm] = useState(false);
  const [resetPasswordErrors, setResetPasswordErrors] = useState<
    Record<string, string>
  >({});
  const [isUploadingCreateLogo, setIsUploadingCreateLogo] = useState(false);
  const [isUploadingEditLogo, setIsUploadingEditLogo] = useState(false);
  const [createLogoError, setCreateLogoError] = useState("");
  const [editLogoError, setEditLogoError] = useState("");
  const [createLogoPreviewUrl, setCreateLogoPreviewUrl] = useState("");
  const [editLogoPreviewUrl, setEditLogoPreviewUrl] = useState("");
  const [indiaStates, setIndiaStates] = useState<IndiaState[]>([]);
  const [indiaCities, setIndiaCities] = useState<IndiaCity[]>([]);
  const [selectedCreateStateId, setSelectedCreateStateId] = useState("");
  const [selectedEditStateId, setSelectedEditStateId] = useState("");
  const [selectedEditCityId, setSelectedEditCityId] = useState("");
  const [pendingEditStateValue, setPendingEditStateValue] = useState("");
  const [pendingEditCityValue, setPendingEditCityValue] = useState("");
  const [editIndiaCities, setEditIndiaCities] = useState<IndiaCity[]>([]);
  const [clinicCategoryOptions, setClinicCategoryOptions] = useState<string[]>([...FACILITY_CATEGORIES.clinic]);
  const [hospitalCategoryOptions, setHospitalCategoryOptions] = useState<string[]>([...FACILITY_CATEGORIES.hospital]);

  useEffect(() => {
    let active = true;
    fetchFacilityCategories("clinic")
      .then((rows) => {
        if (!active) return;
        const names = rows.map((r: { name?: string }) => String(r?.name || "").trim()).filter(Boolean);
        if (names.length > 0) setClinicCategoryOptions(names);
      })
      .catch(() => undefined);
    fetchFacilityCategories("hospital")
      .then((rows) => {
        if (!active) return;
        const names = rows.map((r: { name?: string }) => String(r?.name || "").trim()).filter(Boolean);
        if (names.length > 0) setHospitalCategoryOptions(names);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);
  const [statesLoading, setStatesLoading] = useState(false);
  const [citiesLoading, setCitiesLoading] = useState(false);
  const [editCitiesLoading, setEditCitiesLoading] = useState(false);
  const [clinicTableLogoPreviews, setClinicTableLogoPreviews] = useState<
    Record<string, string>
  >({});
  const [adminCountsByClinic, setAdminCountsByClinic] = useState<
    Record<string, number>
  >({});
  const [totalAdminCount, setTotalAdminCount] = useState(0);
  const clearAuthAndRedirect = () => {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("accessToken");
    sessionStorage.removeItem("user");
    sessionStorage.removeItem("role");
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");
    sessionStorage.removeItem("activeClinicId");
    sessionStorage.removeItem("clinics");
    sessionStorage.removeItem("permissions");
    sessionStorage.removeItem("plan");
    window.location.href = "/login";
  };

  // Forms
  const addAdminForm = useForm<ClinicAdminFormValues>({
    resolver: zodResolver(clinicAdminFormSchema),
    mode: "onChange",
    reValidateMode: "onChange",
    defaultValues: {
      email: "",
      password: "",
      full_name: "",
      phone: "",
      address: "",
    },
  });

  const editAdminForm = useForm<EditClinicAdminFormValues>({
    resolver: zodResolver(editClinicAdminFormSchema),
    mode: "onChange",
    reValidateMode: "onChange",
    defaultValues: {
      full_name: "",
      phone: "",
      address: "",
      is_active: true,
    },
  });

  const editClinicForm = useForm<EditClinicFormValues>({
    resolver: zodResolver(editClinicFormSchema),
    mode: "onChange",
    reValidateMode: "onChange",
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      address: "",
      city: "",
      state: "",
      country: "India",
      website: "",
      license_number: "",
      available_days: "",
      available_from: "",
      available_to: "",
      logo_url: "",
      latitude: "",
      longitude: "",
      entity_type: "clinic",
      facility_category: "",
      registration_number: "",
      accreditation_number: "",
      bed_capacity: "0",
    },
  });
  const createClinicForm = useForm<CreateClinicFormValues>({
    resolver: zodResolver(createClinicFormSchema),
    mode: "onChange",
    reValidateMode: "onChange",
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      city: "",
      state: "",
      subscription_plan: "basic",
      logo_url: "",
    },
  });

  useEffect(() => {
    let mounted = true;

    const loadStates = async () => {
      setStatesLoading(true);
      try {
        const response = await fetch(`${API_ROOT}/location/states`);
        const result = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(result?.message || "Failed to load states");
        }
        if (mounted) {
          setIndiaStates(Array.isArray(result?.data) ? result.data : []);
        }
      } catch (error) {
        console.error("Error loading states:", error);
        if (mounted) setIndiaStates([]);
      } finally {
        if (mounted) setStatesLoading(false);
      }
    };

    void loadStates();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    let mounted = true;

    if (!selectedCreateStateId) {
      setIndiaCities([]);
      return () => {
        mounted = false;
      };
    }

    const loadCities = async () => {
      setCitiesLoading(true);
      try {
        const response = await fetch(
          `${API_ROOT}/location/cities/${encodeURIComponent(selectedCreateStateId)}`,
        );
        const result = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(result?.message || "Failed to load cities");
        }
        if (mounted) {
          setIndiaCities(Array.isArray(result?.data) ? result.data : []);
        }
      } catch (error) {
        console.error("Error loading cities:", error);
        if (mounted) setIndiaCities([]);
      } finally {
        if (mounted) setCitiesLoading(false);
      }
    };

    void loadCities();
    return () => {
      mounted = false;
    };
  }, [selectedCreateStateId]);

  useEffect(() => {
    let mounted = true;
    if (!selectedEditStateId) {
      setEditIndiaCities([]);
      return () => {
        mounted = false;
      };
    }

    setEditCitiesLoading(true);
    fetch(`${API_ROOT}/location/cities/${encodeURIComponent(selectedEditStateId)}`)
      .then(async (response) => {
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result?.message || "Failed to load cities");
        if (mounted) setEditIndiaCities(Array.isArray(result?.data) ? result.data : []);
      })
      .catch(() => mounted && setEditIndiaCities([]))
      .finally(() => mounted && setEditCitiesLoading(false));

    return () => {
      mounted = false;
    };
  }, [selectedEditStateId]);

  useEffect(() => {
    if (
      !isEditClinicOpen ||
      !pendingEditStateValue ||
      indiaStates.length === 0
    ) {
      return;
    }

    const normalizedStateValue = pendingEditStateValue.trim().toLowerCase();
    const matchedState = indiaStates.find(
      (state) =>
        String(state.id) === pendingEditStateValue ||
        state.state_name.trim().toLowerCase() === normalizedStateValue,
    );

    if (!matchedState) return;

    setSelectedEditStateId(String(matchedState.id));
    editClinicForm.setValue("state", matchedState.state_name, {
      shouldValidate: true,
    });
    setPendingEditStateValue("");
  }, [
    editClinicForm,
    indiaStates,
    isEditClinicOpen,
    pendingEditStateValue,
  ]);

  useEffect(() => {
    if (
      !isEditClinicOpen ||
      !pendingEditCityValue ||
      editIndiaCities.length === 0
    ) {
      return;
    }

    const normalizedCityValue = pendingEditCityValue.trim().toLowerCase();
    const matchedCity = editIndiaCities.find(
      (city) =>
        String(city.id) === pendingEditCityValue ||
        city.city_name.trim().toLowerCase() === normalizedCityValue,
    );

    if (!matchedCity) return;

    setSelectedEditCityId(String(matchedCity.id));
    editClinicForm.setValue("city", matchedCity.city_name, {
      shouldValidate: true,
    });
    setPendingEditCityValue("");
  }, [
    editClinicForm,
    editIndiaCities,
    isEditClinicOpen,
    pendingEditCityValue,
  ]);

  const handleCreateStateChange = (stateId: string) => {
    const selectedState = indiaStates.find(
      (state) => String(state.id) === stateId,
    );
    setSelectedCreateStateId(stateId);
    setIndiaCities([]);
    createClinicForm.setValue("state", selectedState?.state_name || "", {
      shouldDirty: true,
      shouldValidate: true,
    });
    createClinicForm.setValue("city", "", {
      shouldDirty: true,
      shouldValidate: true,
    });
  };

  const handleCreateCityChange = (cityId: string) => {
    const selectedCity = indiaCities.find((city) => String(city.id) === cityId);
    createClinicForm.setValue("city", selectedCity?.city_name || "", {
      shouldDirty: true,
      shouldValidate: true,
    });
  };

  const handleEditStateChange = (stateId: string) => {
    const selectedState = indiaStates.find(
      (state) => String(state.id) === stateId,
    );
    setSelectedEditStateId(stateId);
    setSelectedEditCityId("");
    setPendingEditStateValue("");
    setPendingEditCityValue("");
    setEditIndiaCities([]);
    editClinicForm.setValue("state", selectedState?.state_name || "", {
      shouldDirty: true,
      shouldValidate: true,
    });
    editClinicForm.setValue("city", "", {
      shouldDirty: true,
      shouldValidate: true,
    });
  };

  const handleEditCityChange = (cityId: string) => {
    const selectedCity = editIndiaCities.find(
      (city) => String(city.id) === cityId,
    );
    setSelectedEditCityId(cityId);
    setPendingEditCityValue("");
    editClinicForm.setValue("city", selectedCity?.city_name || "", {
      shouldDirty: true,
      shouldValidate: true,
    });
  };

  const resetCreateLocationFields = () => {
    setSelectedCreateStateId("");
    setIndiaCities([]);
  };

  const resetEditLocationFields = () => {
    setSelectedEditStateId("");
    setSelectedEditCityId("");
    setPendingEditStateValue("");
    setPendingEditCityValue("");
    setEditIndiaCities([]);
  };

  const createLogoInputRef = useRef<HTMLInputElement | null>(null);
  const editLogoInputRef = useRef<HTMLInputElement | null>(null);
  const clinicAdminRoleIdCacheRef = useRef<Record<string, number>>({});

  const getClinicAdminRoleId = async (clinicId: string | number) => {
    const clinicKey = String(clinicId).trim();
    if (!clinicKey) {
      throw new Error("Clinic id is required to resolve admin role");
    }

    const cached = clinicAdminRoleIdCacheRef.current[clinicKey];
    if (cached) {
      return cached;
    }

    const token =
      sessionStorage.getItem("token") || sessionStorage.getItem("token");
    const response = await fetch(
      `${API_ROOT}/user_role/list?clinic_id=${encodeURIComponent(clinicKey)}`,
      {
        headers: { Authorization: `Bearer ${token}` },
      },
    );
    const result = await response.json();

    if (!response.ok) {
      throw new Error(result?.message || "Failed to fetch clinic roles");
    }

    const roles = asArray<UserRoleRecord>(result?.data ?? result);
    const clinicAdminRole = roles.find(
      (item) =>
        normalizeRoleName(String(item.role_name || "")) === "clinic_admin",
    );
    const roleId = Number(clinicAdminRole?.role_id);

    if (!Number.isFinite(roleId) || roleId <= 0) {
      throw new Error("Clinic admin role not found for this clinic");
    }

    clinicAdminRoleIdCacheRef.current[clinicKey] = roleId;
    return roleId;
  };

  // Fetch clinics on component mount
  useEffect(() => {
    fetchClinics();
  }, [pagination.limit, pagination.page]);

  useEffect(() => {
    void fetchClinicAdminCounts();
  }, []);

  useEffect(() => {
    if (!selectedClinicId) return;
    void fetchClinicDashboard(
      selectedClinicId,
      format(selectedDashboardDate, "yyyy-MM-dd"),
    );
  }, [selectedClinicId, selectedDashboardDate]);

  useEffect(() => {
    if (!activeClinicId) return;
    setSelectedClinicId(String(activeClinicId));
  }, [activeClinicId]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const shouldOpenCreate = params.get("create") === "1";
    const planIdParam = params.get("plan_id");
    if (!shouldOpenCreate || !planIdParam) return;

    const applyPlanToForm = async () => {
      try {
        const planId = Number(planIdParam);
        if (!Number.isFinite(planId)) return;

        const token =
          sessionStorage.getItem("token") || sessionStorage.getItem("token");
        const response = await fetch(`${API_ROOT}/subscriptionPlans/`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        const result = await response.json();
        const plans = asArray<SubscriptionPlan>(
          result?.result ?? result?.data ?? result,
        );
        const selected = plans.find((p) => Number(p.id) === planId);
        if (!selected) return;

        const normalizedPlanName = String(selected.plan_name || "basic")
          .trim()
          .toLowerCase();

        createClinicForm.setValue(
          "subscription_plan",
          ["free", "basic", "professional", "enterprise"].includes(
            normalizedPlanName,
          )
            ? normalizedPlanName
            : "basic",
        );
        setIsCreateClinicOpen(true);
      } catch (error) {
        console.error("Failed to auto-apply plan:", error);
      }
    };

    void applyPlanToForm();
  }, [location.search]);

  // Filter clinics when search or filter changes
  useEffect(() => {
    filterClinics();
  }, [clinics, searchQuery, statusFilter]);

  const fetchClinics = async (force = false) => {
    setIsLoading(true);
    try {
      const token =
        sessionStorage.getItem("token") || sessionStorage.getItem("token");
      let myClinicsResult: { clinics?: unknown[]; message?: string; error?: string } = {};
      let myClinicsLoaded = false;
      try {
        const myClinics = await fetchMyClinics({ force });
        myClinicsResult = { clinics: myClinics };
        myClinicsLoaded = true;
      } catch (error) {
        myClinicsResult = {
          message: error instanceof Error ? error.message : "Failed to fetch assigned clinics",
        };
      }

      if (myClinicsLoaded && Array.isArray(myClinicsResult.clinics)) {
        const clinicsData = asArray<Clinic>(myClinicsResult.clinics).map(normalizeClinic);
        setClinics(clinicsData);
        setPagination({
          total: clinicsData.length,
          page: 1,
          limit: clinicsData.length || DEFAULT_PAGE_SIZE,
          pages: 1,
        });
        if (clinicsData.length > 0) {
          setSelectedClinicId(
            (current) => current || String(clinicsData[0].id),
          );
        }
        return clinicsData;
      }

      const params = new URLSearchParams({
        page: String(pagination.page),
        limit: String(pagination.limit),
      });
      const response = await fetch(`${API_ROOT}/clinics?${params}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const result = await response.json();
      const clinicsData = asArray<Clinic>(result?.data ?? result).map(
        normalizeClinic,
      );
      if (response.ok) {
        setClinics(clinicsData);
        setPagination(asPagination(result?.data ?? result));
        if (clinicsData.length > 0) {
          setSelectedClinicId(
            (current) => current || String(clinicsData[0].id),
          );
        }
        return clinicsData;
      } else {
        if (response.status === 401) {
          clearAuthAndRedirect();
          return [];
        }
        const myClinicsMsg = String(
          myClinicsResult?.message || myClinicsResult?.error || "",
        ).trim();
        const clinicsMsg = String(
          result?.message || result?.error || "",
        ).trim();
        throw new Error(
          clinicsMsg ||
            myClinicsMsg ||
            `Failed to fetch clinics (${response.status})`,
        );
      }
    } catch (error) {
      console.error("Error fetching clinics:", error);
      toast({
        title: "Error",
        description: "Failed to load clinics",
        variant: "destructive",
      });
      return [];
    } finally {
      setIsLoading(false);
    }
  };

  const fetchClinicDashboard = async (clinicId: string, dashboardDate: string) => {
    setDashboardLoading(true);
    try {
      const token =
        sessionStorage.getItem("token") || sessionStorage.getItem("token");
      const headers = { Authorization: `Bearer ${token}` };
      const response = await fetch(
        `${API_ROOT}/dashboard?clinic_id=${encodeURIComponent(clinicId)}&date=${encodeURIComponent(dashboardDate)}`,
        { headers },
      );
      const result = await response.json();
      if (!response.ok || !result?.success) {
        throw new Error(result?.message || "Failed to load clinic dashboard");
      }

      setClinicDashboardStats(result?.data?.stats || null);
    } catch (error) {
      console.error("Error fetching clinic dashboard:", error);
      setClinicDashboardStats(null);
      toast({
        title: "Error",
        description: "Failed to load clinic dashboard stats",
        variant: "destructive",
      });
    } finally {
      setDashboardLoading(false);
    }
  };

  const fetchClinicById = async (clinicId: string) => {
    const token =
      sessionStorage.getItem("token") || sessionStorage.getItem("token");
    const response = await fetch(`${API_ROOT}/clinics/${clinicId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const result = await response.json();
    if (!response.ok) {
      throw new Error(result?.message || "Failed to fetch clinic details");
    }
    const clinicFromPayload =
      result?.data?.clinic ??
      result?.clinic ??
      (result?.data && !Array.isArray(result.data) ? result.data : null);
    if (clinicFromPayload && typeof clinicFromPayload === "object") {
      return clinicFromPayload as Clinic;
    }
    const rows = asArray<Clinic>(result?.data ?? result);
    return rows[0] || (result?.data as Clinic) || null;
  };

  const fetchClinicAdminById = async (adminId: string) => {
    const token =
      sessionStorage.getItem("token") || sessionStorage.getItem("token");
    const response = await fetch(`${API_ROOT}/staff/${adminId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const result = await response.json();
    if (!response.ok) {
      throw new Error(
        result?.message || "Failed to fetch clinic admin details",
      );
    }
    const adminFromPayload =
      result?.data?.staff ??
      result?.staff ??
      (result?.data && !Array.isArray(result.data) ? result.data : null);
    if (adminFromPayload && typeof adminFromPayload === "object") {
      return adminFromPayload as ClinicAdmin;
    }
    const rows = asArray<ClinicAdmin>(result?.data ?? result);
    return rows[0] || (result?.data as ClinicAdmin) || null;
  };

  const fetchClinicAdmins = async (clinicId?: string) => {
    setIsLoadingAdmins(true);
    setClinicAdmins([]);
    try {
      if (!clinicId) {
        setClinicAdmins([]);
        return;
      }
      const token =
        sessionStorage.getItem("token") || sessionStorage.getItem("token");
      const response = await fetch(
        `${API_ROOT}/staff/clinic/${encodeURIComponent(clinicId)}/admin-network`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      const result = await response.json();
      if (response.ok) {
        const admins = asArray<ClinicAdmin>(result?.data ?? result);
        const filtered = admins.filter(
          (admin) =>
            String(
              admin.mapped_clinic_id ??
                admin.clinic_id ??
                admin.primary_clinic_id ??
                "",
            ).trim() === String(clinicId),
        );
        setClinicAdmins(filtered);
      } else {
        throw new Error("Failed to fetch clinic admins");
      }
    } catch (error) {
      console.error("Error fetching clinic admins:", error);
      toast({
        title: "Error",
        description: "Failed to load clinic admins",
        variant: "destructive",
      });
    } finally {
      setIsLoadingAdmins(false);
    }
  };

  const filterClinics = () => {
    let filtered = [...clinics];

    // Apply search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();

      filtered = filtered.filter((clinic) => {
        const name = String(clinic.name || "").toLowerCase();
        const email = String(clinic.email || "").toLowerCase();
        const address = String(clinic.address || "").toLowerCase();
        const phone = String(clinic.phone || "");

        return (
          name.includes(query) ||
          email.includes(query) ||
          phone.includes(searchQuery) ||
          address.includes(query)
        );
      });
    }

    // Apply status filter
    if (statusFilter !== "all") {
      filtered = filtered.filter(
        (clinic) =>
          asActiveBoolean(clinic.is_active) === (statusFilter === "active"),
      );
    }

    setFilteredClinics(filtered);
  };

  const handleDeleteClinic = async () => {
    if (!selectedClinic) return;

    setIsSubmitting(true);
    try {
      const token =
        sessionStorage.getItem("token") || sessionStorage.getItem("token");
      const response = await fetch(`${API_ROOT}/clinics/${selectedClinic.id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const result = await response.json();

      if (result.success) {
        toast({
          title: "Success",
          description: "Clinic deleted successfully",
        });
        fetchClinics(true); // Refresh the list after mutation
        fetchClinicAdminCounts();
        setIsDeleteConfirmOpen(false);
        setSelectedClinic(null);
      } else {
        throw new Error(result.message || "Failed to delete clinic");
      }
    } catch (error) {
      console.error("Error deleting clinic:", error);
      toast({
        title: "Error",
        description:
          error instanceof Error ? error.message : "Failed to delete clinic",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
      setIsTogglingClinicId(null);
    }
  };

  const handleDeleteClinicAdmin = async () => {
    if (!selectedClinicAdmin) return;

    setIsSubmitting(true);
    try {
      const token =
        sessionStorage.getItem("token") || sessionStorage.getItem("token");
      const response = await fetch(
        `${API_ROOT}/staff/${selectedClinicAdmin.id}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      const result = await response.json();

      if (result.success) {
        toast({
          title: "Success",
          description: "Clinic admin deleted successfully",
        });

        // Refresh admins list if view is open
        if (isViewAdminsOpen && selectedClinic) {
          fetchClinicAdmins(selectedClinic.id);
        }

        fetchClinics(); // Refresh to update admin count
        fetchClinicAdminCounts();
        setIsDeleteConfirmOpen(false);
        setSelectedClinicAdmin(null);
      } else {
        throw new Error(result.message || "Failed to delete clinic admin");
      }
    } catch (error) {
      console.error("Error deleting clinic admin:", error);
      toast({
        title: "Error",
        description:
          error instanceof Error
            ? error.message
            : "Failed to delete clinic admin",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAddClinicAdmin = (clinic: Clinic) => {
    setSelectedClinic(clinic);
    addAdminForm.reset({
      email: "",
      password: "",
      full_name: "",
      phone: "",
      address: "",
    });
    setIsAddClinicAdminOpen(true);
  };

  const handleEditClinicAdmin = async (admin: ClinicAdmin) => {
    try {
      const adminById = await fetchClinicAdminById(admin.id);
      const target = adminById || admin;
      setSelectedClinicAdmin(target);
      editAdminForm.reset({
        full_name: target.full_name ?? "",
        phone: target.phone ?? "",
        address: target.address || selectedClinic?.address || "",
        is_active: Boolean(target.is_active),
      });
      setResetPasswordValue("");
      setIsEditClinicAdminOpen(true);
    } catch (error) {
      toast({
        title: "Error",
        description:
          error instanceof Error
            ? error.message
            : "Failed to load clinic admin details",
        variant: "destructive",
      });
    }
  };

  const handleToggleClinicStatus = async (clinic: Clinic) => {
    const nextStatus = !asActiveBoolean(clinic.is_active);
    const shouldProceed = window.confirm(
      `Are you sure you want to ${nextStatus ? "activate" : "deactivate"} clinic "${clinic.name}"?`,
    );
    if (!shouldProceed) return;

    setIsSubmitting(true);
    try {
      const token =
        sessionStorage.getItem("token") || sessionStorage.getItem("token");
      const response = await fetch(`${API_ROOT}/clinics/${clinic.id}`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          is_active: nextStatus ? 1 : 0,
        }),
      });
      const result = await response.json();
      if (!response.ok || !result?.success) {
        throw new Error(result?.message || "Failed to update clinic status");
      }
      toast({
        title: "Success",
        description: `Clinic ${nextStatus ? "activated" : "deactivated"} successfully`,
      });
      fetchClinics(true);
    } catch (error) {
      toast({
        title: "Error",
        description:
          error instanceof Error
            ? error.message
            : "Failed to update clinic status",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const fetchClinicAdminCounts = async () => {
    try {
      const token =
        sessionStorage.getItem("token") || sessionStorage.getItem("token");
      const clinicRows = clinics.length > 0 ? clinics : await fetchClinics();
      const uniqueAdminIds = new Set<string>();
      const countEntries = await Promise.all(
        clinicRows.map(async (clinic) => {
          const clinicKey = String(clinic.id ?? clinic.clinic_id ?? "").trim();
          if (!clinicKey) return [clinicKey, 0] as const;

          const response = await fetch(
            `${API_ROOT}/staff/clinic/${encodeURIComponent(
              clinicKey,
            )}/admin-network`,
            {
              headers: { Authorization: `Bearer ${token}` },
            },
          );
          const result = await response.json();

          if (!response.ok) {
            if (response.status === 401) {
              clearAuthAndRedirect();
              return [clinicKey, 0] as const;
            }
            const msg = String(
              result?.message || result?.error || "",
            ).toLowerCase();
            if (
              msg.includes("token expired") ||
              msg.includes("invalid token") ||
              msg.includes("login again")
            ) {
              clearAuthAndRedirect();
              return [clinicKey, 0] as const;
            }
            throw new Error(result?.message || "Failed to fetch admin counts");
          }

          const admins = asArray<ClinicAdmin>(result?.data ?? result);
          admins.forEach((admin) => {
            if (admin.id !== undefined && admin.id !== null) {
              uniqueAdminIds.add(String(admin.id));
            }
          });
          return [
            clinicKey,
            admins.filter(
              (admin) =>
                String(
                  admin.mapped_clinic_id ??
                    admin.clinic_id ??
                    admin.primary_clinic_id ??
                    "",
                ).trim() === clinicKey,
            ).length,
          ] as const;
        }),
      );
      const counts = countEntries.reduce<Record<string, number>>(
        (acc, [clinicId, count]) => {
          if (clinicId) acc[clinicId] = count;
          return acc;
        },
        {},
      );
      setAdminCountsByClinic(counts);
      setTotalAdminCount(uniqueAdminIds.size);
    } catch (error) {
      const msg = String((error as Error)?.message || "").toLowerCase();
      if (
        msg.includes("token expired") ||
        msg.includes("invalid token") ||
        msg.includes("login again")
      ) {
        clearAuthAndRedirect();
        return;
      }
      console.error("Error fetching clinic admin counts:", error);
      setAdminCountsByClinic({});
      setTotalAdminCount(0);
    }
  };

  const getClinicAdminCount = (clinic: Clinic) => {
    const clinicId = String(clinic.id);
    if (adminCountsByClinic[clinicId] !== undefined)
      return adminCountsByClinic[clinicId];
    const countFromApi = Number.parseInt(String(clinic.admin_count ?? ""), 10);
    if (Number.isFinite(countFromApi)) return countFromApi;
    const countFromStaff = Number.parseInt(
      String(clinic.staff_count ?? ""),
      10,
    );
    if (Number.isFinite(countFromStaff)) return countFromStaff;
    return 0;
  };

  const toggleClinicColumn = (column: ClinicColumnKey) => {
    setVisibleClinicColumns((current) => {
      const next = new Set(current);
      if (next.has(column)) next.delete(column);
      else next.add(column);
      return next;
    });
  };

  const createClinicAdmin = async (payload: CreateClinicAdminPayload) => {
    const token =
      sessionStorage.getItem("token") || sessionStorage.getItem("token");
    const response = await fetch(`${API_ROOT}/staff`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });
    const result = await response.json();
    console.log("Result ", result);
    if (!response.ok) {
      throw new Error(
        result?.message || result.error || "Failed to create clinic admin",
      );
    }
    return result;
  };

  const updateStaffById = async (
    staffId: string | number,
    payload: UpdateStaffPayload,
  ) => {
    const token =
      sessionStorage.getItem("token") || sessionStorage.getItem("token");
    const response = await fetch(
      `${API_ROOT}/staff/${encodeURIComponent(String(staffId))}`,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      },
    );
    const result = await response.json();
    if (!response.ok) {
      throw new Error(result?.message || "Failed to update staff");
    }
    return result;
  };

  const handleViewClinic = async (clinic: Clinic) => {
    try {
      const clinicById = await fetchClinicById(clinic.id);
      setViewingClinic(clinicById ? { ...clinic, ...clinicById } : clinic);
      setIsViewClinicOpen(true);
    } catch (error) {
      toast({
        title: "Error",
        description:
          error instanceof Error
            ? error.message
            : "Failed to load clinic details",
        variant: "destructive",
      });
    }
  };

  const handleEditClinic = async (clinic: Clinic) => {
    try {
      const clinicById = await fetchClinicById(clinic.id);
      const target = clinicById || clinic;
      const storedStateValue = String(target.state_id ?? target.state ?? "");
      const storedCityValue = String(target.city_id ?? target.city ?? "");
      setSelectedClinic(target);
      setSelectedEditStateId("");
      setSelectedEditCityId("");
      setEditIndiaCities([]);
      setPendingEditStateValue(storedStateValue);
      setPendingEditCityValue(storedCityValue);
      editClinicForm.reset({
        name: target.name ?? "",
        email: target.email ?? "",
        phone: target.phone ?? "",
        address: target.address ?? "",
        city: target.city ?? "",
        state: target.state ?? "",
        country: "India",
        website: target.website ?? "",
        license_number: target.license_number ?? "",
        available_days: target.available_days ?? "",
        available_from: target.available_from
          ? String(target.available_from).slice(0, 5)
          : "",
        available_to: target.available_to
          ? String(target.available_to).slice(0, 5)
          : "",
        logo_url: target.logo_url ?? "",
        latitude:
          target.latitude !== null && target.latitude !== undefined
            ? String(target.latitude)
            : "",
        longitude:
          target.longitude !== null && target.longitude !== undefined
            ? String(target.longitude)
            : "",
        entity_type:
          String(target.entity_type || "clinic").toLowerCase() === "hospital"
            ? "hospital"
            : "clinic",
        facility_category: target.facility_category ?? "",
        registration_number: target.registration_number ?? "",
        accreditation_number: target.accreditation_number ?? "",
        bed_capacity:
          target.bed_capacity !== null && target.bed_capacity !== undefined
            ? String(target.bed_capacity)
            : "0",
      });
      setIsEditClinicOpen(true);
    } catch (error) {
      toast({
        title: "Error",
        description:
          error instanceof Error
            ? error.message
            : "Failed to load clinic details",
        variant: "destructive",
      });
    }
  };

  const handleViewClinicAdmins = async (clinic: Clinic) => {
    try {
      const clinicById = await fetchClinicById(clinic.id);
      setSelectedClinic(clinicById || clinic);
      fetchClinicAdmins(clinic.id);
      setIsViewAdminsOpen(true);
    } catch (error) {
      toast({
        title: "Error",
        description:
          error instanceof Error
            ? error.message
            : "Failed to load clinic details",
        variant: "destructive",
      });
    }
  };

  const handleCreateClinic = async (data: CreateClinicFormValues) => {
    setIsSubmitting(true);
    try {
      const token =
        sessionStorage.getItem("token") || sessionStorage.getItem("token");
      const addPayload = {
        name: data.name,
        phone: data.phone,
        email: data.email,
        address: data.city,
        city: data.city,
        state: data.state,
      };

      const addResponse = await fetch(`${API_ROOT}/clinics/add`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(addPayload),
      });
      const addResult = await addResponse.json().catch(() => ({}));
      console.log(addResult);
      if (!addResponse.ok) {
        throw new Error(addResult?.error || "Failed to create clinic");
      }

      toast({
        title: "Success",
        description: "Clinic created successfully",
      });
      setIsCreateClinicOpen(false);
      createClinicForm.reset();
      resetCreateLocationFields();
      fetchClinics(true);
      fetchClinicAdminCounts();
    } catch (error) {
      toast({
        title: "Error",
        description:
          error instanceof Error ? error.message : "Failed to create clinic",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const uploadClinicLogo = async (file: File): Promise<string> => {
    const token =
      sessionStorage.getItem("token") || sessionStorage.getItem("token");
    const formData = new FormData();
    formData.append("logo", file);
    const response = await fetch(`${API_ROOT}/clinics/upload_logo`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    });
    const result = await response.json();
    if (!response.ok || !result?.status || !result?.logo_url) {
      throw new Error(result?.msg || "Failed to upload clinic logo");
    }
    return String(result.logo_url);
  };

  const fetchClinicLogoPreview = async (logoUrl: string): Promise<string> => {
    return URL.createObjectURL(await fetchClinicLogoBlob(logoUrl));
  };

  const validateLogoFile = (file: File): string | null => {
    if (
      !ALLOWED_LOGO_TYPES.includes(
        file.type as (typeof ALLOWED_LOGO_TYPES)[number],
      )
    ) {
      return "Only PNG and JPG files are allowed.";
    }
    if (file.size > MAX_LOGO_SIZE_BYTES) {
      return "Logo size must be 2MB or less.";
    }
    return null;
  };

  const handleCreateLogoSelect = async (
    event: ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setCreateLogoError("");
    const validationError = validateLogoFile(file);
    if (validationError) {
      setCreateLogoError(validationError);
      toast({
        title: "Validation Error",
        description: validationError,
        variant: "destructive",
      });
      event.target.value = "";
      return;
    }
    setIsUploadingCreateLogo(true);
    try {
      const logoUrl = await uploadClinicLogo(file);
      createClinicForm.setValue("logo_url", logoUrl, { shouldDirty: true });
      setCreateLogoError("");
      toast({
        title: "Success",
        description: "Clinic logo uploaded successfully",
      });
    } catch (error) {
      setCreateLogoError(
        error instanceof Error ? error.message : "Failed to upload clinic logo",
      );
      toast({
        title: "Error",
        description:
          error instanceof Error
            ? error.message
            : "Failed to upload clinic logo",
        variant: "destructive",
      });
    } finally {
      setIsUploadingCreateLogo(false);
      event.target.value = "";
    }
  };

  const handleEditLogoSelect = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setEditLogoError("");
    const validationError = validateLogoFile(file);
    if (validationError) {
      setEditLogoError(validationError);
      toast({
        title: "Validation Error",
        description: validationError,
        variant: "destructive",
      });
      event.target.value = "";
      return;
    }
    setIsUploadingEditLogo(true);
    try {
      const logoUrl = await uploadClinicLogo(file);
      editClinicForm.setValue("logo_url", logoUrl, { shouldDirty: true });
      setEditLogoError("");
      toast({
        title: "Success",
        description: "Clinic logo updated successfully",
      });
    } catch (error) {
      setEditLogoError(
        error instanceof Error ? error.message : "Failed to upload clinic logo",
      );
      toast({
        title: "Error",
        description:
          error instanceof Error
            ? error.message
            : "Failed to upload clinic logo",
        variant: "destructive",
      });
    } finally {
      setIsUploadingEditLogo(false);
      event.target.value = "";
    }
  };

  const handleClearCreateLogo = () => {
    createClinicForm.setValue("logo_url", "", { shouldDirty: true });
    setCreateLogoError("");
    if (createLogoInputRef.current) {
      createLogoInputRef.current.value = "";
    }
  };

  const handleClearEditLogo = () => {
    editClinicForm.setValue("logo_url", "", { shouldDirty: true });
    setEditLogoError("");
    if (editLogoInputRef.current) {
      editLogoInputRef.current.value = "";
    }
  };

  const createLogoValue = createClinicForm.watch("logo_url");
  const editLogoValue = editClinicForm.watch("logo_url");

  useEffect(() => {
    const raw = String(createLogoValue || "").trim();
    if (!raw) {
      setCreateLogoPreviewUrl("");
      return;
    }
    let cancelled = false;
    let objectUrl = "";
    const loadPreview = async () => {
      try {
        objectUrl = await fetchClinicLogoPreview(raw);
        if (!cancelled) {
          setCreateLogoPreviewUrl(objectUrl);
        }
      } catch {
        if (!cancelled) {
          setCreateLogoPreviewUrl("");
        }
      }
    };
    void loadPreview();
    return () => {
      cancelled = true;
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [createLogoValue]);

  useEffect(() => {
    const raw = String(editLogoValue || "").trim();
    if (!raw) {
      setEditLogoPreviewUrl("");
      return;
    }
    let cancelled = false;
    let objectUrl = "";
    const loadPreview = async () => {
      try {
        objectUrl = await fetchClinicLogoPreview(raw);
        if (!cancelled) {
          setEditLogoPreviewUrl(objectUrl);
        }
      } catch {
        if (!cancelled) {
          setEditLogoPreviewUrl("");
        }
      }
    };
    void loadPreview();
    return () => {
      cancelled = true;
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [editLogoValue]);

  useEffect(() => {
    let cancelled = false;
    const objectUrls: string[] = [];

    const loadTableLogos = async () => {
      const entries = clinics
        .filter((clinic) => String(clinic.logo_url || "").trim())
        .map(async (clinic) => {
          try {
            const previewUrl = await fetchClinicLogoPreview(
              String(clinic.logo_url || "").trim(),
            );
            objectUrls.push(previewUrl);
            return [clinic.id, previewUrl] as const;
          } catch {
            return [clinic.id, ""] as const;
          }
        });

      const resolved = await Promise.all(entries);
      if (cancelled) return;

      const next: Record<string, string> = {};
      for (const [clinicId, previewUrl] of resolved) {
        if (previewUrl) {
          next[String(clinicId)] = previewUrl;
        }
      }
      setClinicTableLogoPreviews(next);
    };

    void loadTableLogos();

    return () => {
      cancelled = true;
      objectUrls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [clinics]);

  const handleSubmitClinicAdmin = async (data: ClinicAdminFormValues) => {
    if (!selectedClinic) return;

    setIsSubmitting(true);
    try {
      const clinicAdminRoleId = await getClinicAdminRoleId(selectedClinic.id);
      await createClinicAdmin({
        clinic_id: selectedClinic.id,
        role_id: clinicAdminRoleId,
        full_name: data.full_name.trim(),
        email: data.email.trim(),
        phone: data.phone.trim(),
        password: data.password,
        address: data.address.trim(),
      });

      toast({
        title: "Success!",
        description: `Clinic admin "${data.full_name}" created successfully for ${selectedClinic.name}`,
      });

      setIsAddClinicAdminOpen(false);
      setSelectedClinic(null);
      addAdminForm.reset();
      fetchClinics(); // Refresh to update admin count
      fetchClinicAdminCounts();
    } catch (error) {
      console.error("Error creating clinic admin:", error);
      toast({
        title: "Error",
        description:
          error instanceof Error
            ? error.message
            : "Failed to create clinic admin",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateClinicAdmin = async (data: EditClinicAdminFormValues) => {
    if (!selectedClinicAdmin) {
      toast({
        title: "Error",
        description: "Clinic admin context missing. Please reopen edit form.",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      await updateStaffById(selectedClinicAdmin.id, {
        full_name: data.full_name.trim(),
        phone: data.phone.trim(),
        address: data.address.trim(),
        is_active:
          typeof data.is_active === "boolean"
            ? data.is_active
              ? 1
              : 0
            : undefined,
      });

      toast({
        title: "Success!",
        description: `Clinic admin "${data.full_name}" updated successfully`,
      });

      setIsEditClinicAdminOpen(false);
      setSelectedClinicAdmin(null);
      editAdminForm.reset();

      // Refresh admins list if view is open
      if (isViewAdminsOpen && selectedClinic) {
        fetchClinicAdmins(selectedClinic.id);
      }

      fetchClinics(); // Refresh to update admin count
      fetchClinicAdminCounts();
    } catch (error) {
      console.error("Error updating clinic admin:", error);
      toast({
        title: "Error",
        description:
          error instanceof Error
            ? error.message
            : "Failed to update clinic admin",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const submitEditClinicAdmin = editAdminForm.handleSubmit(
    handleUpdateClinicAdmin,
  );

  const openClinicAdminResetPasswordDialog = () => {
    if (!selectedClinicAdmin) {
      toast({
        title: "Error",
        description: "Clinic admin context missing. Please reopen edit form.",
        variant: "destructive",
      });
      return;
    }
    setResetPasswordValue("");
    setResetPasswordConfirm("");
    setShowResetPassword(false);
    setShowResetPasswordConfirm(false);
    setResetPasswordErrors({});
    setIsResetPasswordOpen(true);
  };

  const handleResetClinicAdminPassword = async () => {
    if (!selectedClinicAdmin) {
      toast({
        title: "Error",
        description: "Clinic admin context missing. Please reopen edit form.",
        variant: "destructive",
      });
      return;
    }

    const nextErrors: Record<string, string> = {};
    if (!resetPasswordValue) {
      nextErrors.password = "New password is required.";
    } else if (resetPasswordValue.length < 8) {
      nextErrors.password = "Password must contain at least 8 characters.";
    }
    if (!resetPasswordConfirm) {
      nextErrors.confirm = "Please confirm the new password.";
    } else if (resetPasswordConfirm !== resetPasswordValue) {
      nextErrors.confirm = "Passwords do not match.";
    }
    if (Object.keys(nextErrors).length > 0) {
      setResetPasswordErrors(nextErrors);
      return;
    }

    setIsResettingPassword(true);
    try {
      const token =
        sessionStorage.getItem("token") || sessionStorage.getItem("token");
      const response = await fetch(
        `${API_ROOT}/staff/${encodeURIComponent(String(selectedClinicAdmin.id))}/reset-password`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ newPassword: resetPasswordValue }),
        },
      );
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result?.message || "Failed to reset password");
      }
      toast({
        title: "Success",
        description: `Password reset successfully for ${selectedClinicAdmin.full_name}`,
      });
      setIsResetPasswordOpen(false);
      setResetPasswordValue("");
      setResetPasswordConfirm("");
      setResetPasswordErrors({});
    } catch (error) {
      toast({
        title: "Error",
        description:
          error instanceof Error ? error.message : "Failed to reset password",
        variant: "destructive",
      });
    } finally {
      setIsResettingPassword(false);
    }
  };

  const handleUpdateClinic = async (data: EditClinicFormValues) => {
    if (!selectedClinic) return;

    if (!selectedEditStateId || !selectedEditCityId) {
      toast({
        title: "Location required",
        description: "Please select both state and city.",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const token =
        sessionStorage.getItem("token") || sessionStorage.getItem("token");
      const response = await fetch(`${API_ROOT}/clinics/${selectedClinic.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...data,
          state: selectedEditStateId,
          city: selectedEditCityId,
          country: data.country.trim(),
          website: data.website.trim() || null,
          license_number: data.license_number.trim() || null,
          available_days: data.available_days.trim() || null,
          // The UI displays 12-hour labels, while MySQL TIME uses 24-hour HH:mm:ss.
          available_from: toClinicApiTime(data.available_from),
          available_to: toClinicApiTime(data.available_to),
          latitude: data.latitude?.trim() ? Number(data.latitude.trim()) : null,
          longitude: data.longitude?.trim() ? Number(data.longitude.trim()) : null,
          entity_type: data.entity_type || "clinic",
          facility_category: data.facility_category?.trim() || null,
          registration_number: data.registration_number?.trim() || null,
          accreditation_number: data.accreditation_number?.trim() || null,
          bed_capacity: data.entity_type === "hospital" && data.bed_capacity?.trim() ? Math.max(0, Math.floor(Number(data.bed_capacity))) : 0,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Failed to update clinic");
      }

      toast({
        title: "Success!",
        description: `Clinic "${data.name}" updated successfully`,
      });

      await refreshClinics().catch(() => undefined);
      window.dispatchEvent(
        new CustomEvent("orbodoc:clinic-branding-updated", {
          detail: {
            clinicId: selectedClinic.id,
            logoUrl: data.logo_url || "",
          },
        }),
      );

      setIsEditClinicOpen(false);
      setSelectedClinic(null);
      editClinicForm.reset();
      resetEditLocationFields();
      fetchClinics(true); // Refresh the list after mutation
    } catch (error) {
      console.error("Error updating clinic:", error);
      toast({
        title: "Error",
        description:
          error instanceof Error ? error.message : "Failed to update clinic",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const dashboardDateValue = format(selectedDashboardDate, "yyyy-MM-dd");

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading clinics...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
              <Building2 className="w-6 h-6" />
              {facilityLabels.management}
            </h1>
            <p className="text-muted-foreground">
              Manage all {facilityLabels.lowerPlural} and their administrators
            </p>
          </div>
          <div className="flex items-center gap-3">
            {canCreate && (
              <Button onClick={() => setIsCreateClinicOpen(true)}>
                <Plus className="w-4 h-4 mr-2" />
                Create {facilityLabels.singular}
              </Button>
            )}
            {showUpgradeHint && (
              <p className="text-xs text-muted-foreground">
                Multiple clinics ke liye{" "}
                <a className="text-primary underline" href="/register/plan">
                  plan upgrade karo
                </a>
              </p>
            )}
          </div>
        </div>

        <Card className="clinic-command-center relative overflow-hidden border-primary/15 shadow-[0_20px_55px_-35px_rgba(13,148,136,0.5)]">
          <CardHeader className="relative border-b border-primary/10 bg-gradient-to-r from-teal-50/90 via-cyan-50/50 to-blue-50/60 pb-4">
            <div className="grid min-w-0 grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1fr)_auto] xl:items-end">
              <div className="grid min-w-0 grid-cols-1 gap-3 md:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    {facilityLabels.singular}
                  </label>
                  <Select
                    value={selectedClinicId}
                    onValueChange={(value) => {
                      setSelectedClinicId(value);
                      void switchClinic(Number(value));
                    }}
                  >
                    <SelectTrigger className="clinic-select-trigger h-11 bg-background shadow-sm">
                      <SelectValue placeholder={`Select ${facilityLabels.lower}`} />
                    </SelectTrigger>
                    <SelectContent>
                      {clinics.map((clinic) => (
                        <SelectItem key={clinic.id} value={String(clinic.id)}>
                          {clinic.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-foreground">
                    Performance Date
                  </label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        type="button"
                        variant="outline"
                        className="h-11 w-full justify-start bg-background text-left font-medium shadow-sm"
                      >
                        <CalendarDays className="mr-2 h-4 w-4 shrink-0 text-primary" />
                        <span className="truncate">
                          {format(selectedDashboardDate, "EEEE, MMMM d, yyyy")}
                        </span>
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <CalendarPicker
                        mode="single"
                        selected={selectedDashboardDate}
                        onSelect={(date) => date && setSelectedDashboardDate(date)}
                        disabled={{ after: new Date() }}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <RefreshButton
                  onRefresh={() => fetchClinicDashboard(selectedClinicId, dashboardDateValue)}
                  loading={dashboardLoading}
                  disabled={!selectedClinicId}
                  label="Refresh dashboard"
                  className="h-11 bg-background"
                />
              </div>
            </div>
          </CardHeader>

          <CardContent className="relative space-y-6 p-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-semibold text-foreground">Daily Performance</h3>
                <p className="text-xs text-muted-foreground">
                  Results for {format(selectedDashboardDate, "MMM d, yyyy")}
                </p>
              </div>
              {dashboardLoading ? (
                <span className="flex items-center gap-2 text-xs font-medium text-primary">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" /> Updating KPIs
                </span>
              ) : null}
            </div>

            {dashboardLoading ? (
              <div className="clinic-performance-kpi-grid grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {[0, 1, 2, 3].map((item) => (
                  <div key={item} className="h-32 animate-pulse rounded-xl border bg-muted/40" />
                ))}
              </div>
            ) : clinicDashboardStats ? (
              <div
                key={`${selectedClinicId}-${dashboardDateValue}`}
                className="clinic-performance-kpi-grid dashboard-kpi-grid grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
              >
                {[
                  {
                    label: "Appointments",
                    value: clinicDashboardStats.appointments_today,
                    helper: "Scheduled on this date",
                    path: buildDashboardPath("/appointments", {
                      clinic_id: selectedClinicId,
                      date: dashboardDateValue,
                    }),
                    icon: CalendarDays,
                    tone: "bg-cyan-500/10 text-cyan-700",
                  },
                  {
                    label: "Completed",
                    value: clinicDashboardStats.completed_today,
                    helper: "Visits completed",
                    path: buildDashboardPath("/appointments", {
                      clinic_id: selectedClinicId,
                      date: dashboardDateValue,
                      status: "complete",
                    }),
                    icon: CheckCircle2,
                    tone: "bg-emerald-500/10 text-emerald-700",
                  },
                  {
                    label: "Cancelled",
                    value: clinicDashboardStats.cancelled_today,
                    helper: "Appointments cancelled",
                    path: buildDashboardPath("/appointments", {
                      clinic_id: selectedClinicId,
                      date: dashboardDateValue,
                      status: "cancel",
                    }),
                    icon: XCircle,
                    tone: "bg-rose-500/10 text-rose-700",
                  },
                  {
                    label: "Total Revenue",
                    value: new Intl.NumberFormat("en-IN", {
                      style: "currency",
                      currency: "INR",
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    }).format(
                      Number(clinicDashboardStats.treatment_revenue_today || 0) +
                        Number(clinicDashboardStats.medicine_revenue_today || 0),
                    ),
                    helper: "Treatment + medicine",
                    path: buildDashboardPath("/billing/treatment", {
                      clinic_id: selectedClinicId,
                      date: dashboardDateValue,
                    }),
                    icon: IndianRupee,
                    tone: "bg-violet-500/10 text-violet-700",
                  },
                ].map((item, index) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => openDashboardModule(item.path)}
                      className="animate-slide-up min-w-0 rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                      style={{ animationDelay: `${index * 70}ms` }}
                      aria-label={`Open ${item.label}`}
                    >
                      <Card className="dashboard-kpi-card h-full cursor-pointer">
                        <CardContent className="flex h-full items-start justify-between gap-3 p-4">
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-muted-foreground">{item.label}</p>
                            <p className="mt-1 break-words text-2xl font-bold text-foreground">{item.value}</p>
                            <p className="mt-3 text-xs text-muted-foreground">{item.helper}</p>
                          </div>
                          <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${item.tone}`}>
                            <Icon className="h-5 w-5" />
                          </span>
                        </CardContent>
                      </Card>
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
                No dashboard data available for the selected clinic and date.
              </p>
            )}

            {clinicDashboardStats ? (
              <div className="space-y-3 border-t border-border/60 pt-5">
                <div>
                  <h3 className="font-semibold text-foreground">Live Operational Snapshot</h3>
                  <p className="text-xs text-muted-foreground">Current {facilityLabels.lower} health, independent of the selected date.</p>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {[
                    { label: "Active Patients", value: clinicDashboardStats.total_active_patients, path: buildDashboardPath("/patients", { clinic_id: selectedClinicId, status: "active" }), icon: Users, tone: "text-teal-700 bg-teal-500/10" },
                    { label: "Pending Lab Tests", value: clinicDashboardStats.pending_lab_tests, path: buildDashboardPath("/lab/tests", { clinic_id: selectedClinicId, status: "pending" }), icon: Calendar, tone: "text-amber-700 bg-amber-500/10" },
                    { label: "Low Stock Medicines", value: clinicDashboardStats.low_stock_medicines, path: buildDashboardPath("/medicines", { clinic_id: selectedClinicId, stock: "low" }), icon: Pill, tone: "text-orange-700 bg-orange-500/10" },
                  ].map((item, index) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.label}
                        type="button"
                        onClick={() => openDashboardModule(item.path)}
                        className="group flex items-center gap-3 rounded-xl border bg-secondary/30 p-3 text-left transition-all duration-200 hover:border-primary/35 hover:bg-primary/5 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        style={{ animationDelay: `${index * 80}ms` }}
                      >
                        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-transform group-hover:scale-110 ${item.tone}`}>
                          <Icon className="h-5 w-5" />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-xl font-bold text-foreground">{item.value}</span>
                          <span className="block truncate text-xs text-muted-foreground">{item.label}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}
          </CardContent>
        </Card>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-primary/10">
                  <Building2 className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{pagination.total}</p>
                  <p className="text-sm text-muted-foreground">Total {facilityLabels.plural}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-success/10">
                  <Building2 className="w-5 h-5 text-success" />
                </div>
                <div>
                  <p className="text-2xl font-bold">
                    {clinics.filter((c) => asActiveBoolean(c.is_active)).length}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Active {facilityLabels.plural}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-warning/10">
                  <Users className="w-5 h-5 text-warning" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{totalAdminCount}</p>
                  <p className="text-sm text-muted-foreground">
                    Total Clinic Admins
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-destructive/10">
                  <Building2 className="w-5 h-5 text-destructive" />
                </div>
                <div>
                  <p className="text-2xl font-bold">
                    {
                      clinics.filter((c) => !asActiveBoolean(c.is_active))
                        .length
                    }
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Inactive Clinics
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="p-4">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  type="search"
                  placeholder="Search clinics by name, email, phone or address..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-full sm:w-40">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Clinics Table */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-3 pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Building2 className="h-5 w-5" />
              {pagination.total === 1
                ? "Clinic (1)"
                : `All Clinics (${filteredClinics.length} of ${pagination.total})`}
            </CardTitle>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="shrink-0 gap-2">
                  <Columns3 className="h-4 w-4" />
                  <span className="hidden sm:inline">Columns</span>
                </Button>
              </DropdownMenuTrigger>
              <ColumnMenuContent>
                <DropdownMenuLabel>Show / Hide Columns</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {clinicColumnOptions
                  .filter((column) => column.key !== "actions" || canManageActions)
                  .map((column) => (
                  <DropdownMenuCheckboxItem
                    key={column.key}
                    checked={visibleClinicColumns.has(column.key)}
                    onCheckedChange={() => toggleClinicColumn(column.key)}
                  >
                    {column.label}
                  </DropdownMenuCheckboxItem>
                  ))}
              </ColumnMenuContent>
            </DropdownMenu>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    {visibleClinicColumns.has("name") && <TableHead>Clinic Name</TableHead>}
                    {visibleClinicColumns.has("address") && <TableHead>Address</TableHead>}
                    {visibleClinicColumns.has("contact") && <TableHead>Contact</TableHead>}
                    {visibleClinicColumns.has("created") && <TableHead>Created</TableHead>}
                    {visibleClinicColumns.has("country") && <TableHead>Country</TableHead>}
                    {visibleClinicColumns.has("website") && <TableHead>Website</TableHead>}
                    {visibleClinicColumns.has("license_number") && <TableHead>License Number</TableHead>}
                    {visibleClinicColumns.has("available_days") && <TableHead>Available Days</TableHead>}
                    {visibleClinicColumns.has("available_from") && <TableHead>Available From</TableHead>}
                    {visibleClinicColumns.has("available_to") && <TableHead>Available To</TableHead>}
                    {visibleClinicColumns.has("admins") && <TableHead>Admins</TableHead>}
                    {visibleClinicColumns.has("status") && <TableHead>Status</TableHead>}
                    {canManageActions && visibleClinicColumns.has("actions") && (
                      <TableHead className="w-12">Actions</TableHead>
                    )}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredClinics.map((clinic) => (
                    <TableRow
                      key={clinic.id}
                      className="cursor-pointer hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                      tabIndex={0}
                      aria-label={`View ${clinic.name}`}
                      onClick={(event) => {
                        const target = event.target as HTMLElement;
                        if (target.closest("button, a, input, [role='menuitem'], [role='switch']")) return;
                        void handleViewClinic(clinic);
                      }}
                      onKeyDown={(event) => {
                        if (
                          event.target === event.currentTarget &&
                          (event.key === "Enter" || event.key === " ")
                        ) {
                          event.preventDefault();
                          void handleViewClinic(clinic);
                        }
                      }}
                    >
                      {visibleClinicColumns.has("name") && <TableCell className="min-w-64">
                        <div className="flex items-center gap-3">
                          {clinicTableLogoPreviews[String(clinic.id)] ? (
                            <div className="w-10 h-10 rounded-lg overflow-hidden border bg-white">
                              <img
                                src={clinicTableLogoPreviews[String(clinic.id)]}
                                alt={clinic.name}
                                className="h-full w-full object-cover"
                              />
                            </div>
                          ) : (
                            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                              <Building2 className="w-5 h-5 text-primary" />
                            </div>
                          )}
                          <div>
                            <p className="font-medium text-foreground hover:text-primary hover:underline">
                              <span>{clinic.name}</span>
                              {String(clinic.entity_type || "").toLowerCase() === "hospital" ? (
                                <Badge className="ml-2 border-indigo-200 bg-indigo-50 text-[10px] font-semibold text-indigo-700 hover:bg-indigo-50">
                                  Hospital{Number(clinic.bed_capacity) > 0 ? ` · ${clinic.bed_capacity} beds` : ""}
                                </Badge>
                              ) : null}
                            </p>
                          </div>
                        </div>
                      </TableCell>}
                      {visibleClinicColumns.has("address") && <TableCell className="min-w-56">
                        <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                          <MapPin className="w-3.5 h-3.5 flex-shrink-0" />
                          <span className="truncate max-w-48">
                            {clinic.address}
                          </span>
                        </div>
                      </TableCell>}
                      {visibleClinicColumns.has("contact") && <TableCell className="min-w-48">
                        <div className="flex flex-col gap-1">
                          <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                            <Mail className="w-3.5 h-3.5" />
                            <span className="truncate max-w-32">
                              {clinic.email}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                            <Phone className="w-3.5 h-3.5" />
                            {clinic.phone}
                          </div>
                        </div>
                      </TableCell>}
                      {visibleClinicColumns.has("created") && <TableCell className="whitespace-nowrap">
                        <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                          <Calendar className="w-3.5 h-3.5" />
                          {formatDate(clinic.created_at)}
                        </div>
                      </TableCell>}
                      {visibleClinicColumns.has("country") && <TableCell>
                        <span className="text-sm text-muted-foreground">
                          {clinic.country || "—"}
                        </span>
                      </TableCell>}
                      {visibleClinicColumns.has("website") && <TableCell className="min-w-44">
                        <span className="block max-w-40 truncate text-sm text-muted-foreground" title={clinic.website || undefined}>
                          {clinic.website || "—"}
                        </span>
                      </TableCell>}
                      {visibleClinicColumns.has("license_number") && <TableCell className="min-w-40">
                        <span className="block max-w-36 truncate text-sm text-muted-foreground" title={clinic.license_number || undefined}>
                          {clinic.license_number || "—"}
                        </span>
                      </TableCell>}
                      {visibleClinicColumns.has("available_days") && <TableCell className="min-w-44">
                        <span className="block max-w-40 truncate text-sm text-muted-foreground" title={clinic.available_days || undefined}>
                          {clinic.available_days || "—"}
                        </span>
                      </TableCell>}
                      {visibleClinicColumns.has("available_from") && <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                        {clinic.available_from
                          ? String(clinic.available_from).slice(0, 5)
                          : "—"}
                      </TableCell>}
                      {visibleClinicColumns.has("available_to") && <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                        {clinic.available_to
                          ? String(clinic.available_to).slice(0, 5)
                          : "—"}
                      </TableCell>}
                      {visibleClinicColumns.has("admins") && <TableCell>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="gap-1"
                          onClick={() => handleViewClinicAdmins(clinic)}
                        >
                          <Users className="w-3 h-3" />
                          {getClinicAdminCount(clinic)}
                        </Button>
                      </TableCell>}
                      {visibleClinicColumns.has("status") && <TableCell className="min-w-52">
                        <div className="flex items-center gap-3">
                          <Badge
                            variant={
                              asActiveBoolean(clinic.is_active)
                                ? "default"
                                : "secondary"
                            }
                            className={cn(
                              asActiveBoolean(clinic.is_active)
                                ? "bg-green-100 text-green-700 hover:bg-green-100 dark:bg-green-900/30 dark:text-green-400"
                                : "bg-gray-100 text-gray-600 hover:bg-gray-100 dark:bg-gray-800 dark:text-gray-400",
                            )}
                          >
                            {asActiveBoolean(clinic.is_active)
                              ? "Active"
                              : "Inactive"}
                          </Badge>
                          {canManageActions && (
                            <div className="flex items-center gap-2">
                              <Switch
                                checked={asActiveBoolean(clinic.is_active)}
                                disabled={
                                  isTogglingClinicId === String(clinic.id)
                                }
                                onCheckedChange={() =>
                                  void handleToggleClinicStatus(clinic)
                                }
                              />
                              {isTogglingClinicId === String(clinic.id) && (
                                <Loader2 className="w-3.5 h-3.5 animate-spin text-muted-foreground" />
                              )}
                            </div>
                          )}
                        </div>
                      </TableCell>}
                      {canManageActions && visibleClinicColumns.has("actions") && (
                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                              >
                                <MoreVertical className="w-4 h-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem
                                className="gap-2"
                                onClick={() => void handleViewClinic(clinic)}
                              >
                                <Eye className="h-4 w-4" />
                                View Clinic
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                className="gap-2"
                                onClick={() => handleViewClinicAdmins(clinic)}
                              >
                                <Users className="w-4 h-4" />
                                View Admins
                              </DropdownMenuItem>
                              {perm.canEdit && (
                                <DropdownMenuItem
                                  className="gap-2"
                                  onClick={() => handleEditClinic(clinic)}
                                >
                                  <Edit className="w-4 h-4" />
                                  Edit Clinic
                                </DropdownMenuItem>
                              )}
                              {perm.canAdd && (
                                <DropdownMenuItem
                                  className="gap-2"
                                  onClick={() => handleAddClinicAdmin(clinic)}
                                >
                                  <UserCog className="w-4 h-4" />
                                  Add Admin
                                </DropdownMenuItem>
                              )}
                              {perm.canDelete && (
                                <DropdownMenuItem
                                  className={cn(
                                    "gap-2",
                                    asActiveBoolean(clinic.is_active)
                                      ? "text-destructive"
                                      : "text-emerald-600",
                                  )}
                                  onClick={() =>
                                    void handleToggleClinicStatus(clinic)
                                  }
                                >
                                  <Trash2 className="w-4 h-4" />
                                  {asActiveBoolean(clinic.is_active)
                                    ? "Deactivate Clinic"
                                    : "Activate Clinic"}
                                </DropdownMenuItem>
                              )}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      )}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <ListPagination
                currentPage={pagination.page}
                itemLabel="clinics"
                onPageChange={(page) =>
                  setPagination((previous) => ({ ...previous, page }))
                }
                onPageSizeChange={(limit) =>
                  setPagination((previous) => ({ ...previous, limit, page: 1 }))
                }
                pageSize={pagination.limit}
                totalItems={pagination.total}
              />
            </div>

            {filteredClinics.length === 0 && (
              <div className="text-center py-12">
                <Building2 className="w-12 h-12 text-muted-foreground/50 mx-auto mb-4" />
                <p className="text-muted-foreground">
                  No clinics found matching your criteria
                </p>
                {searchQuery && (
                  <Button
                    variant="link"
                    onClick={() => {
                      setSearchQuery("");
                      setStatusFilter("all");
                    }}
                  >
                    Clear filters
                  </Button>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* View Clinic Dialog */}
      <Dialog
        open={isViewClinicOpen}
        onOpenChange={(open) => {
          setIsViewClinicOpen(open);
          if (!open) setViewingClinic(null);
        }}
      >
        <DialogContent className="max-h-[calc(100dvh-2rem)] max-w-5xl gap-0 overflow-y-auto bg-background/95 p-0 shadow-2xl backdrop-blur-xl [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <DialogHeader className="sr-only">
            <DialogTitle>Clinic details</DialogTitle>
            <DialogDescription>Clinic profile and availability details.</DialogDescription>
          </DialogHeader>

          {viewingClinic && (
            <div className="space-y-3 p-4 sm:p-5">
              <div className="animate-in fade-in zoom-in-95 flex items-center gap-4 rounded-2xl bg-gradient-to-r from-primary/10 via-primary/5 to-muted/40 p-4 shadow-sm duration-500">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-background shadow-md ring-1 ring-primary/10">
                  {clinicTableLogoPreviews[String(viewingClinic.id)] ? (
                    <img
                      src={clinicTableLogoPreviews[String(viewingClinic.id)]}
                      alt={`${viewingClinic.name} logo`}
                      className="h-full w-full object-contain p-1"
                    />
                  ) : (
                    <Building2 className="h-6 w-6 text-muted-foreground" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="break-words text-lg font-bold tracking-tight sm:text-xl">
                    {viewingClinic.name}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                    {viewingClinic.city && <span>{viewingClinic.city}</span>}
                    {viewingClinic.city && viewingClinic.country && <span>•</span>}
                    {viewingClinic.country && <span>{viewingClinic.country}</span>}
                  </div>
                  <Badge
                    variant="secondary"
                    className={cn(
                      "mt-2 rounded-full px-2.5 py-0.5 shadow-sm",
                      asActiveBoolean(viewingClinic.is_active)
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-rose-100 text-rose-700",
                    )}
                  >
                    {asActiveBoolean(viewingClinic.is_active) ? "Active" : "Inactive"}
                  </Badge>
                </div>
              </div>

              <div className="grid gap-3 md:grid-cols-[0.9fr_1.1fr]">
                <div className="animate-in fade-in slide-in-from-bottom-3 rounded-2xl bg-muted/35 p-4 duration-500">
                  <div className="mb-3 flex items-center gap-2">
                    <Mail className="h-4 w-4 text-primary" />
                    <h3 className="font-bold">Contact & Identity</h3>
                  </div>
                  <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2">
                    <ClinicViewField label="Email Address" value={viewingClinic.email} delay={60} />
                    <ClinicViewField label="Phone Number" value={viewingClinic.phone} delay={90} />
                    <ClinicViewField label="Website" value={viewingClinic.website} delay={120} />
                    <ClinicViewField label="License Number" value={viewingClinic.license_number} delay={150} />
                  </div>
                </div>

                <div className="animate-in fade-in slide-in-from-bottom-3 rounded-2xl bg-muted/35 p-4 duration-500">
                  <div className="mb-3 flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-primary" />
                    <h3 className="font-bold">Location</h3>
                  </div>
                  <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
                    <ClinicViewField label="Address" value={viewingClinic.address} className="sm:col-span-2" delay={180} />
                    <ClinicViewField label="City" value={viewingClinic.city} delay={210} />
                    <ClinicViewField label="State" value={viewingClinic.state} delay={240} />
                    <ClinicViewField label="Country" value={viewingClinic.country} delay={270} />
                    <ClinicViewField label="Created" value={formatDate(viewingClinic.created_at)} delay={300} />
                  </div>
                </div>
              </div>

              <div className="animate-in fade-in slide-in-from-bottom-3 rounded-2xl bg-primary/[0.06] p-4 duration-500">
                <div className="mb-3 flex items-center gap-2">
                  <CalendarDays className="h-4 w-4 text-primary" />
                  <h3 className="font-bold">Availability</h3>
                </div>
                <div className="grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-3">
                  <ClinicViewField label="Available Days" value={viewingClinic.available_days} delay={330} />
                  <ClinicViewField label="Available From" value={viewingClinic.available_from?.slice(0, 5)} delay={360} />
                  <ClinicViewField label="Available To" value={viewingClinic.available_to?.slice(0, 5)} delay={390} />
                </div>
              </div>

              <div className="flex justify-end pt-1">
                <Button type="button" className="min-w-24 rounded-xl" onClick={() => setIsViewClinicOpen(false)}>
                  Close
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Add Clinic Admin Dialog */}
      <Dialog
        open={isAddClinicAdminOpen}
        onOpenChange={setIsAddClinicAdminOpen}
      >
        <DialogContent className="flex h-[calc(100dvh-1.5rem)] w-[calc(100vw-1.5rem)] max-w-none flex-col gap-0 overflow-hidden rounded-md border border-slate-200 border-t-4 border-t-teal-500 p-0 shadow-2xl sm:h-auto sm:max-h-[90dvh] sm:w-[calc(100vw-2rem)] sm:max-w-2xl">
          <DialogHeader className="shrink-0 border-b border-slate-200 bg-white px-4 py-4 pr-12 text-left sm:px-6 sm:py-5 sm:pr-14">
            <DialogTitle className="flex items-start gap-2 break-words pr-1 text-lg leading-6 sm:text-xl">
              <UserCog className="w-5 h-5" />
              Add Clinic Admin for {selectedClinic?.name}
            </DialogTitle>
            <DialogDescription>
              Create a new clinic administrator account. They will have full
              access to manage this clinic.
            </DialogDescription>
          </DialogHeader>

          <Form {...addAdminForm}>
            <form
              onSubmit={addAdminForm.handleSubmit(handleSubmitClinicAdmin)}
              noValidate
              className="flex min-h-0 flex-1 flex-col"
              autoComplete="off"
            >
              <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain bg-white px-4 py-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:px-6 sm:py-6">
              <div className="space-y-3">
                <h3 className="font-semibold text-foreground">
                  Admin Information
                </h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <FormField
                    control={addAdminForm.control}
                    name="full_name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>
                          Full Name <span className="text-destructive">*</span>
                        </FormLabel>
                        <FormControl>
                          <Input placeholder="Enter full name" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={addAdminForm.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>
                          Email Address <span className="text-destructive">*</span>
                        </FormLabel>
                        <FormControl>
                          <Input
                            type="email"
                            placeholder="admin@clinic.com"
                            {...field}
                            autoComplete="off"
                            data-1p-ignore="true"
                            data-lpignore="true"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={addAdminForm.control}
                    name="phone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>
                          Phone Number <span className="text-destructive">*</span>
                        </FormLabel>
                        <FormControl>
                          <Input
                            type="tel"
                            placeholder="9876543210"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={addAdminForm.control}
                    name="password"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>
                          Password <span className="text-destructive">*</span>
                        </FormLabel>
                        <FormControl>
                          <Input
                            type="password"
                            placeholder="Enter secure password"
                            {...field}
                            autoComplete="new-password"
                            data-1p-ignore="true"
                            data-lpignore="true"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

              </div>

              <div className="space-y-3">
                <FormField
                  control={addAdminForm.control}
                  name="address"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Address</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Enter clinic admin's address (optional)"
                          className="min-h-16 resize-none"
                          rows={2}
                          {...field}
                          autoComplete="off"
                          data-1p-ignore="true"
                          data-lpignore="true"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Clinic Info (Read-only) */}
              <div className="space-y-1.5 rounded-lg bg-primary/5 p-3">
                <p className="text-sm font-medium text-foreground">
                  Assigned Clinic
                </p>
                <div className="flex items-center gap-2 text-sm">
                  <Building2 className="w-4 h-4 text-primary" />
                  <span className="font-medium">{selectedClinic?.name}</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <MapPin className="w-4 h-4" />
                  <span>{selectedClinic?.address}</span>
                </div>
              </div>
              </div>

              {/* Submit Buttons */}
              <div className="grid shrink-0 grid-cols-[minmax(0,.75fr)_minmax(0,1.85fr)] gap-2 border-t border-slate-200 bg-white px-4 py-3 sm:flex sm:justify-end sm:gap-3 sm:px-6 sm:py-4">
                <Button
                  type="button"
                  variant="outline"
                  className="h-11 w-full sm:w-auto sm:min-w-28"
                  onClick={() => {
                    setIsAddClinicAdminOpen(false);
                    setSelectedClinic(null);
                    addAdminForm.reset();
                  }}
                  disabled={isSubmitting}
                >
                  Cancel
                </Button>
                <Button type="submit" className="h-11 w-full bg-teal-600 text-white hover:bg-teal-700 sm:w-auto sm:min-w-48" disabled={isSubmitting}>
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    <>
                      <UserCog className="w-4 h-4 mr-2" />
                      Create Clinic Admin
                    </>
                  )}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Edit Clinic Dialog */}
      <Dialog
        open={isCreateClinicOpen}
        onOpenChange={(open) => {
          setIsCreateClinicOpen(open);
          if (!open) {
            setCreateLogoError("");
            resetCreateLocationFields();
          }
        }}
      >
        <DialogContent className="flex max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] max-w-2xl flex-col overflow-hidden p-4 sm:p-6">
          <DialogHeader className="shrink-0 pr-6">
            <DialogTitle className="text-xl flex items-center gap-2">
              <Plus className="w-5 h-5" />
              Create Clinic
            </DialogTitle>
            <DialogDescription>Add a new clinic.</DialogDescription>
          </DialogHeader>

          <Form {...createClinicForm}>
            <form
              onSubmit={createClinicForm.handleSubmit(handleCreateClinic)}
              noValidate
              className="flex min-h-0 flex-1 flex-col"
            >
              <div className="grid min-h-0 grid-cols-1 gap-4 overflow-y-auto pr-1 sm:grid-cols-2 sm:pr-2">
                <div className="sm:col-span-2 flex justify-center">
                  <div className="w-full max-w-xs rounded-lg border bg-muted/20 px-4 py-3 sm:py-4">
                    <div className="flex flex-col items-center gap-2 text-center">
                      <p className="text-sm font-medium text-foreground">
                        Clinic Logo
                      </p>
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => createLogoInputRef.current?.click()}
                          disabled={isSubmitting || isUploadingCreateLogo}
                          className="h-20 w-20 rounded-full border-2 border-dashed border-muted-foreground/40 overflow-hidden bg-muted/30 flex items-center justify-center hover:border-primary transition-colors disabled:opacity-60 sm:h-24 sm:w-24"
                        >
                          {createClinicForm.watch("logo_url") &&
                          createLogoPreviewUrl ? (
                            <img
                              src={createLogoPreviewUrl}
                              alt="Clinic logo"
                              className="h-full w-full object-cover"
                            />
                          ) : isUploadingCreateLogo ? (
                            <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
                          ) : (
                            <Camera className="w-5 h-5 text-muted-foreground" />
                          )}
                        </button>
                        {createClinicForm.watch("logo_url") ? (
                          <button
                            type="button"
                            onClick={handleClearCreateLogo}
                            disabled={isSubmitting || isUploadingCreateLogo}
                            className="absolute -top-1 -right-1 h-6 w-6 rounded-full bg-background border shadow-sm flex items-center justify-center text-muted-foreground hover:text-destructive transition-colors disabled:opacity-60"
                            aria-label="Remove logo"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        ) : null}
                      </div>
                      <input
                        ref={createLogoInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleCreateLogoSelect}
                      />
                      <p className="text-xs text-muted-foreground">
                        {createClinicForm.watch("logo_url")
                          ? "Change logo"
                          : "Upload logo"}
                      </p>
                      <p
                        className={cn(
                          "text-[11px]",
                          createLogoError
                            ? "text-destructive"
                            : "text-muted-foreground",
                        )}
                      >
                        {createLogoError || "PNG/JPG only, max 2MB"}
                      </p>
                    </div>
                  </div>
                </div>
                <FormField
                  control={createClinicForm.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem className="min-w-0">
                      <FormLabel>Name *</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={createClinicForm.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem className="min-w-0">
                      <FormLabel>Email *</FormLabel>
                      <FormControl>
                        <Input type="email" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={createClinicForm.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem className="min-w-0">
                      <FormLabel>Phone *</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={createClinicForm.control}
                  name="state"
                  render={({ field }) => (
                    <FormItem className="min-w-0">
                      <FormLabel>State *</FormLabel>
                      <Select
                        value={selectedCreateStateId}
                        onValueChange={handleCreateStateChange}
                        disabled={statesLoading}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue
                              placeholder={
                                statesLoading
                                  ? "Loading states..."
                                  : "Select state / UT"
                              }
                            />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {indiaStates.map((state) => (
                            <SelectItem key={state.id} value={String(state.id)}>
                              {state.state_name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <input type="hidden" {...field} />
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={createClinicForm.control}
                  name="city"
                  render={({ field }) => (
                    <FormItem className="min-w-0">
                      <FormLabel>City *</FormLabel>
                      <Select
                        value={
                          indiaCities.find((city) => city.city_name === field.value)
                            ? String(
                                indiaCities.find(
                                  (city) => city.city_name === field.value,
                                )?.id,
                              )
                            : ""
                        }
                        onValueChange={handleCreateCityChange}
                        disabled={!selectedCreateStateId || citiesLoading}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue
                              placeholder={
                                !selectedCreateStateId
                                  ? "Select state first"
                                  : citiesLoading
                                    ? "Loading cities..."
                                    : "Select city"
                              }
                            />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {indiaCities.map((city) => (
                            <SelectItem key={city.id} value={String(city.id)}>
                              {city.city_name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <input type="hidden" {...field} />
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={createClinicForm.control}
                  name="subscription_plan"
                  render={({ field }) => (
                    <FormItem className="min-w-0 sm:col-span-2">
                      <FormLabel>Subscription Plan *</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid shrink-0 grid-cols-2 gap-2 border-t bg-background pt-4 sm:flex sm:justify-end sm:gap-3">
                <Button
                  type="button"
                  variant="outline"
                  className="w-full sm:w-auto sm:min-w-28"
                  onClick={() => setIsCreateClinicOpen(false)}
                  disabled={isSubmitting}
                >
                  Cancel
                </Button>
                <Button type="submit" className="w-full sm:w-auto sm:min-w-28" disabled={isSubmitting}>
                  {isSubmitting ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <Plus className="w-4 h-4 mr-2" />
                  )}
                  Create
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Edit Clinic Dialog */}
      <Dialog
        open={isEditClinicOpen}
        onOpenChange={(open) => {
          setIsEditClinicOpen(open);
          if (!open) {
            setEditLogoError("");
            resetEditLocationFields();
          }
        }}
      >
        <DialogContent className="flex h-[calc(100dvh-2rem)] max-h-[760px] w-[calc(100vw-2rem)] max-w-2xl flex-col gap-0 overflow-hidden rounded-xl p-0 sm:w-full">
          <DialogHeader className="shrink-0 border-b px-4 py-4 pr-12 sm:px-6 sm:pr-12">
            <DialogTitle className="flex items-center gap-2 text-lg sm:text-xl">
              <Edit className="w-5 h-5" />
              Edit Clinic: {selectedClinic?.name}
            </DialogTitle>
            <DialogDescription>
              Update clinic information.
            </DialogDescription>
          </DialogHeader>

          <Form {...editClinicForm}>
            <form
              onSubmit={editClinicForm.handleSubmit(handleUpdateClinic)}
              noValidate
              className="flex min-h-0 flex-1 flex-col"
            >
              <div className="grid min-h-0 flex-1 grid-cols-1 content-start gap-4 overflow-x-hidden overflow-y-auto overscroll-contain px-4 py-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] sm:px-6">
                <div className="col-span-1 flex justify-center sm:col-span-2">
                  <div className="w-full max-w-[220px] rounded-2xl border bg-muted/20 px-3 py-3">
                    <div className="flex flex-col items-center gap-2 text-center">
                      <p className="text-sm font-medium text-foreground">
                        Clinic Logo
                      </p>
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => editLogoInputRef.current?.click()}
                          disabled={isSubmitting || isUploadingEditLogo}
                          className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-muted-foreground/40 bg-muted/30 transition-colors hover:border-primary disabled:opacity-60"
                        >
                          {editClinicForm.watch("logo_url") &&
                          editLogoPreviewUrl ? (
                            <img
                              src={editLogoPreviewUrl}
                              alt="Clinic logo"
                              className="h-full w-full object-cover"
                            />
                          ) : isUploadingEditLogo ? (
                            <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
                          ) : (
                            <Camera className="w-5 h-5 text-muted-foreground" />
                          )}
                        </button>
                        {editClinicForm.watch("logo_url") ? (
                          <button
                            type="button"
                            onClick={handleClearEditLogo}
                            disabled={isSubmitting || isUploadingEditLogo}
                            className="absolute -top-1 -right-1 h-6 w-6 rounded-full bg-background border shadow-sm flex items-center justify-center text-muted-foreground hover:text-destructive transition-colors disabled:opacity-60"
                            aria-label="Remove logo"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        ) : null}
                      </div>
                      <input
                        ref={editLogoInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleEditLogoSelect}
                      />
                      <p className="text-xs text-muted-foreground">
                        {editClinicForm.watch("logo_url")
                          ? "Change logo"
                          : "Upload logo"}
                      </p>
                      <p
                        className={cn(
                          "text-[11px]",
                          editLogoError
                            ? "text-destructive"
                            : "text-muted-foreground",
                        )}
                      >
                        {editLogoError || "PNG/JPG only, max 2MB"}
                      </p>
                    </div>
                  </div>
                </div>
                <FormField
                  control={editClinicForm.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Clinic Name <span className="text-destructive">*</span>
                      </FormLabel>
                      <FormControl>
                        <Input placeholder="Enter clinic name" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="space-y-3 rounded-xl border border-indigo-100 bg-indigo-50/40 p-3.5">
                  <p className="text-sm font-semibold text-slate-800">Facility Type &amp; Registration</p>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <FormField
                      control={editClinicForm.control}
                      name="entity_type"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs">Facility Type</FormLabel>
                          <Select value={field.value || "clinic"} onValueChange={field.onChange}>
                            <FormControl>
                              <SelectTrigger className="bg-white">
                                <SelectValue placeholder="Select type" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="clinic">Clinic</SelectItem>
                              <SelectItem value="hospital">Hospital</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={editClinicForm.control}
                      name="facility_category"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs">Category</FormLabel>
                          <FormControl>
                                                        <SearchableDropdown
                              value={field.value || ""}
                              onChange={field.onChange}
                              icon={Building2}
                              placeholder={editClinicForm.watch("entity_type") === "hospital" ? "Select hospital category" : "Select clinic category"}
                              searchPlaceholder="Search category..."
                              options={(
                                (() => {
                                  const list = editClinicForm.watch("entity_type") === "hospital" ? hospitalCategoryOptions : clinicCategoryOptions;
                                  return field.value && !list.includes(field.value) ? [field.value, ...list] : list;
                                })()
                              ).map((cat) => ({ value: cat, label: cat }))}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  {editClinicForm.watch("entity_type") === "hospital" ? (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <FormField
                        control={editClinicForm.control}
                        name="registration_number"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-xs">Registration No.</FormLabel>
                            <FormControl>
                              <Input className="bg-white" placeholder="Est. Reg. No." {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={editClinicForm.control}
                        name="accreditation_number"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-xs">NABH / Accred. No.</FormLabel>
                            <FormControl>
                              <Input className="bg-white" placeholder="Optional" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={editClinicForm.control}
                        name="bed_capacity"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-xs">Bed Capacity</FormLabel>
                            <FormControl>
                              <Input className="bg-white" type="number" min="0" placeholder="0" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  ) : null}
                </div>

                <>
                  <FormField
                    control={editClinicForm.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>
                          Email Address {" "}
                          <span className="text-destructive">*</span>
                        </FormLabel>
                        <FormControl>
                          <Input
                            type="email"
                            placeholder="clinic@example.com"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={editClinicForm.control}
                    name="phone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>
                          Phone Number {" "}
                          <span className="text-destructive">*</span>
                        </FormLabel>
                        <FormControl>
                          <Input
                            type="tel"
                            placeholder="9876543210"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </>

                <FormField
                  control={editClinicForm.control}
                  name="address"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Address <span className="text-destructive">*</span>
                      </FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Enter clinic address"
                          className="resize-none"
                          rows={3}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <>
                  <FormField
                    control={editClinicForm.control}
                    name="state"
                    render={({ fieldState }) => (
                      <FormItem>
                        <FormLabel>State <span className="text-destructive">*</span></FormLabel>
                        <FormControl>
                          <SearchableDropdown
                            value={selectedEditStateId}
                            options={indiaStates.map((state) => ({
                              value: String(state.id),
                              label: state.state_name,
                            }))}
                            placeholder={statesLoading ? "Loading states..." : "Select state / UT"}
                            searchPlaceholder="Search state..."
                            disabled={statesLoading}
                            invalid={Boolean(fieldState.error)}
                            icon={MapPin}
                            onChange={handleEditStateChange}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={editClinicForm.control}
                    name="city"
                    render={({ fieldState }) => (
                      <FormItem>
                        <FormLabel>City <span className="text-destructive">*</span></FormLabel>
                        <FormControl>
                          <SearchableDropdown
                            value={selectedEditCityId}
                            options={editIndiaCities.map((city) => ({
                              value: String(city.id),
                              label: city.city_name,
                            }))}
                            placeholder={
                              !selectedEditStateId
                                ? "Select state first"
                                : editCitiesLoading
                                  ? "Loading cities..."
                                  : "Select city"
                            }
                            searchPlaceholder="Search city..."
                            disabled={!selectedEditStateId || editCitiesLoading}
                            invalid={Boolean(fieldState.error)}
                            icon={MapPin}
                            onChange={handleEditCityChange}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </>

                <div className="space-y-3 rounded-xl border border-teal-100 bg-teal-50/40 p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="flex items-center gap-1.5 text-sm font-semibold text-slate-800">
                        <MapPin className="h-4 w-4 text-teal-600" />
                        GPS Coordinates (for Nearby Search)
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Optional — helps patients find your clinic by distance.
                      </p>
                    </div>
                    <Button
                      type="button"
                      permissionIgnore
                      variant="outline"
                      size="sm"
                      className="h-8 gap-1.5 border-teal-200 bg-white text-teal-700 hover:bg-teal-50"
                      onClick={() => {
                        if (!navigator.geolocation) {
                          toast({
                            title: "Not supported",
                            description: "Geolocation is not supported in this browser.",
                            variant: "destructive",
                          });
                          return;
                        }
                        navigator.geolocation.getCurrentPosition(
                          (pos) => {
                            editClinicForm.setValue("latitude", pos.coords.latitude.toFixed(6), {
                              shouldDirty: true,
                              shouldValidate: true,
                            });
                            editClinicForm.setValue("longitude", pos.coords.longitude.toFixed(6), {
                              shouldDirty: true,
                              shouldValidate: true,
                            });
                            toast({
                              title: "Location captured",
                              description: "Click Update Clinic to save coordinates.",
                            });
                          },
                          (err) => {
                            toast({
                              title: "Location access failed",
                              description:
                                err.message || "Please allow browser location permission.",
                              variant: "destructive",
                            });
                          },
                          { enableHighAccuracy: true, timeout: 10000 },
                        );
                      }}
                    >
                      <LocateFixed className="h-3.5 w-3.5" />
                      Use Current Location
                    </Button>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <FormField
                      control={editClinicForm.control}
                      name="latitude"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs">Latitude</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g. 22.719568" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={editClinicForm.control}
                      name="longitude"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs">Longitude</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g. 75.857726" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>

                <FormField
                  control={editClinicForm.control}
                  name="country"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Country <span className="text-destructive">*</span>
                      </FormLabel>
                      <Select value={field.value || "India"} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select country" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="India">India</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={editClinicForm.control}
                  name="website"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Website</FormLabel>
                      <FormControl>
                        <Input
                          inputMode="url"
                          placeholder="https://clinic.example.com"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={editClinicForm.control}
                  name="license_number"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>License Number</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter clinic license number" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={editClinicForm.control}
                  name="available_days"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Available Days</FormLabel>
                      <FormControl>
                        <Input placeholder="Mon,Tue,Wed,Thu,Fri" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={editClinicForm.control}
                  name="available_from"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Available From</FormLabel>
                      <FormControl>
                        <SearchableTimeSelect
                          value={field.value}
                          onValueChange={field.onChange}
                          options={clinicTimeOptions}
                          placeholder="Select opening time"
                        />
                      </FormControl>
                      {field.value && (
                        <FormDescription>
                          API time: {toClinicApiTime(field.value)} (24-hour format)
                        </FormDescription>
                      )}
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={editClinicForm.control}
                  name="available_to"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Available To</FormLabel>
                      <FormControl>
                        <SearchableTimeSelect
                          value={field.value}
                          onValueChange={field.onChange}
                          options={clinicTimeOptions}
                          placeholder="Select closing time"
                        />
                      </FormControl>
                      {field.value && (
                        <FormDescription>
                          API time: {toClinicApiTime(field.value)} (24-hour format)
                        </FormDescription>
                      )}
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid shrink-0 grid-cols-2 gap-3 border-t bg-background px-3 py-3 sm:flex sm:justify-end sm:px-6 sm:py-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsEditClinicOpen(false);
                    setSelectedClinic(null);
                    editClinicForm.reset();
                    resetEditLocationFields();
                  }}
                  disabled={isSubmitting}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Updating...
                    </>
                  ) : (
                    <>
                      <Edit className="w-4 h-4 mr-2" />
                      Update Clinic
                    </>
                  )}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* View Clinic Admins Dialog */}
      <Dialog open={isViewAdminsOpen} onOpenChange={setIsViewAdminsOpen}>
        <DialogContent className="flex h-[calc(100dvh-1.5rem)] w-[calc(100vw-1.5rem)] max-w-none flex-col gap-0 overflow-hidden rounded-md border border-slate-200 border-t-4 border-t-teal-500 p-0 shadow-2xl sm:h-auto sm:max-h-[90dvh] sm:w-[calc(100vw-2rem)] sm:max-w-4xl">
          <DialogHeader className="shrink-0 border-b border-slate-200 bg-white px-4 py-4 pr-12 text-left sm:px-6 sm:py-5 sm:pr-14">
            <div className="flex min-w-0 items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-teal-600 text-white shadow-sm">
                <Users className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <DialogTitle className="break-words text-lg leading-6 text-slate-950 sm:text-xl">
                  Clinic Admins<span className="text-slate-500"> — {selectedClinic?.name}</span>
                </DialogTitle>
                <DialogDescription className="mt-1 text-sm">
                  Manage administrators for this clinic
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain bg-slate-50/70 px-4 py-4 sm:px-6 sm:py-5">
            <div className="flex justify-end">
              <Button
                onClick={() => {
                  setIsViewAdminsOpen(false);
                  handleAddClinicAdmin(selectedClinic!);
                }}
                size="sm"
                className="w-full bg-teal-600 text-white hover:bg-teal-700 sm:w-auto"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add New Admin
              </Button>
            </div>

            {isLoadingAdmins ? (
              <div className="flex justify-center py-8">
                <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
              </div>
            ) : clinicAdmins.length > 0 ? (
              <>
              <div className="hidden overflow-x-auto rounded-lg border bg-white sm:block">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50">
                      <TableHead>Name</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Phone</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="w-24">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {clinicAdmins.map((admin) => (
                      <TableRow key={admin.id}>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                              <User className="w-4 h-4 text-primary" />
                            </div>
                            <span className="font-medium">
                              {admin.full_name}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>{admin.email}</TableCell>
                        <TableCell>{admin.phone}</TableCell>
                        <TableCell>
                          <Badge
                            variant={admin.is_active ? "default" : "secondary"}
                            className={cn(
                              admin.is_active
                                ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                                : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400",
                            )}
                          >
                            {admin.is_active ? "Active" : "Inactive"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => {
                                setIsViewAdminsOpen(false);
                                handleEditClinicAdmin(admin);
                              }}
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-destructive"
                              onClick={() => {
                                setSelectedClinicAdmin(admin);
                                setIsDeleteConfirmOpen(true);
                              }}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <div className="space-y-3 sm:hidden">
                {clinicAdmins.map((admin) => (
                  <div key={admin.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                    <div className="flex min-w-0 items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-teal-50 text-teal-700">
                          <User className="h-5 w-5" aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                          <p className="break-words font-semibold text-slate-900">{admin.full_name}</p>
                          <Badge
                            variant={admin.is_active ? "default" : "secondary"}
                            className={cn(
                              "mt-1",
                              admin.is_active
                                ? "bg-green-100 text-green-700 hover:bg-green-100"
                                : "bg-gray-100 text-gray-600 hover:bg-gray-100",
                            )}
                          >
                            {admin.is_active ? "Active" : "Inactive"}
                          </Badge>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 space-y-2 border-t border-slate-100 pt-3 text-sm">
                      <div className="grid grid-cols-[4rem_minmax(0,1fr)] gap-2">
                        <span className="text-slate-500">Email</span>
                        <span className="break-all text-slate-800">{admin.email || "—"}</span>
                      </div>
                      <div className="grid grid-cols-[4rem_minmax(0,1fr)] gap-2">
                        <span className="text-slate-500">Phone</span>
                        <span className="break-words text-slate-800">{admin.phone || "—"}</span>
                      </div>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setIsViewAdminsOpen(false);
                          handleEditClinicAdmin(admin);
                        }}
                      >
                        <Edit className="mr-2 h-4 w-4" />
                        Edit
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="border-red-200 text-destructive hover:bg-red-50 hover:text-destructive"
                        onClick={() => {
                          setSelectedClinicAdmin(admin);
                          setIsDeleteConfirmOpen(true);
                        }}
                      >
                        <Trash2 className="mr-2 h-4 w-4" />
                        Delete
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
              </>
            ) : (
              <div className="rounded-xl border border-dashed bg-white py-10 text-center">
                <User className="mx-auto mb-3 h-10 w-10 text-muted-foreground/50" />
                <p className="px-4 text-sm text-muted-foreground">
                  No clinic admins found for this clinic
                </p>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Clinic Admin Dialog */}
      <Dialog
        open={isEditClinicAdminOpen}
        onOpenChange={setIsEditClinicAdminOpen}
      >
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-xl flex items-center gap-2">
              <Edit className="w-5 h-5" />
              Edit Clinic Admin: {selectedClinicAdmin?.full_name}
            </DialogTitle>
            <DialogDescription>
              Update clinic administrator information
            </DialogDescription>
          </DialogHeader>

          <Form {...editAdminForm}>
            <form onSubmit={submitEditClinicAdmin} className="space-y-6" noValidate>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField
                  control={editAdminForm.control}
                  name="full_name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Full Name <span className="text-destructive">*</span>
                      </FormLabel>
                      <FormControl>
                        <Input placeholder="Enter full name" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={editAdminForm.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Phone Number <span className="text-destructive">*</span>
                      </FormLabel>
                      <FormControl>
                        <Input type="tel" placeholder="9876543210" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

              </div>

              <FormField
                control={editAdminForm.control}
                name="address"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Address</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Enter clinic admin's address (optional)"
                        className="resize-none"
                        rows={2}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-1 items-end gap-4 sm:grid-cols-2">
                <FormItem>
                  <FormLabel>Email Address</FormLabel>
                  <FormControl>
                    <Input
                      type="email"
                      value={selectedClinicAdmin?.email || ""}
                      className="cursor-not-allowed bg-muted/60 text-muted-foreground"
                      readOnly
                      disabled
                      aria-readonly="true"
                    />
                  </FormControl>
                </FormItem>

                <FormField
                  control={editAdminForm.control}
                  name="is_active"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between gap-3 rounded-lg border px-3 py-2.5">
                      <div className="space-y-0.5">
                        <FormLabel className="text-sm">Active Status</FormLabel>
                        <div className="text-xs text-muted-foreground">
                          Enable or disable this admin's access
                        </div>
                      </div>
                      <FormControl>
                        <Select
                          value={field.value ? "true" : "false"}
                          onValueChange={(value) =>
                            field.onChange(value === "true")
                          }
                        >
                          <SelectTrigger className="h-9 w-28">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="true">Active</SelectItem>
                            <SelectItem value="false">Inactive</SelectItem>
                          </SelectContent>
                        </Select>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="flex flex-col gap-4 rounded-xl border border-teal-100 bg-teal-50/40 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="font-medium">Reset Password</p>
                  <p className="text-sm text-muted-foreground">
                    Set a secure temporary password for this clinic admin.
                  </p>
                </div>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full shrink-0 border-teal-200 bg-white text-teal-700 hover:bg-teal-50 sm:w-auto"
                    onClick={openClinicAdminResetPasswordDialog}
                    disabled={isSubmitting || isResettingPassword}
                  >
                    <KeyRound className="mr-2 h-4 w-4" />
                    Reset Password
                  </Button>
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsEditClinicAdminOpen(false);
                    setSelectedClinicAdmin(null);
                    editAdminForm.reset();
                    setResetPasswordValue("");
                  }}
                  disabled={isSubmitting || isResettingPassword}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  onClick={submitEditClinicAdmin}
                  disabled={isSubmitting || isResettingPassword}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Updating...
                    </>
                  ) : (
                    <>
                      <Edit className="w-4 h-4 mr-2" />
                      Update Admin
                    </>
                  )}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={isResetPasswordOpen}
        onOpenChange={(open) => {
          if (isResettingPassword) return;
          setIsResetPasswordOpen(open);
          if (!open) setResetPasswordErrors({});
        }}
      >
        <DialogContent className="w-[calc(100vw-2rem)] max-w-md overflow-hidden border-0 p-0 shadow-2xl sm:rounded-3xl">
          <form
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              void handleResetClinicAdminPassword();
            }}
          >
            <DialogHeader className="border-b bg-gradient-to-br from-teal-50 via-white to-cyan-50 px-5 py-6 pr-12 text-left sm:px-7">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-teal-600 text-white shadow-lg shadow-teal-200/70">
                  <KeyRound className="h-6 w-6" />
                </div>
                <div className="min-w-0">
                  <DialogTitle className="text-xl font-bold text-slate-900 sm:text-2xl">
                    Reset Password
                  </DialogTitle>
                  <DialogDescription className="mt-1.5 text-sm leading-5 text-slate-600">
                    Set a secure temporary password for {selectedClinicAdmin?.full_name || "this clinic admin"}.
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>

            <div className="space-y-5 bg-white px-5 py-6 sm:px-7">
              <div className="space-y-2">
                <Label htmlFor="clinic-admin-reset-password" className="font-semibold text-slate-800">
                  New password <span className="text-red-500">*</span>
                </Label>
                <div className="relative">
                  <Input
                    id="clinic-admin-reset-password"
                    type={showResetPassword ? "text" : "password"}
                    autoComplete="new-password"
                    autoFocus
                    value={resetPasswordValue}
                    onChange={(event) => {
                      setResetPasswordValue(event.target.value);
                      setResetPasswordErrors((previous) => ({
                        ...previous,
                        password: "",
                        confirm:
                          resetPasswordConfirm && resetPasswordConfirm !== event.target.value
                            ? previous.confirm
                            : "",
                      }));
                    }}
                    placeholder="Enter at least 8 characters"
                    aria-invalid={Boolean(resetPasswordErrors.password)}
                    className={cn(
                      "h-12 rounded-xl bg-slate-50 pr-12 transition-all focus:bg-white",
                      resetPasswordErrors.password &&
                        "border-red-500 ring-2 ring-red-100 focus-visible:ring-red-200",
                    )}
                  />
                  <button
                    type="button"
                    onClick={() => setShowResetPassword((visible) => !visible)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-200 hover:text-slate-800"
                    aria-label={showResetPassword ? "Hide new password" : "Show new password"}
                  >
                    {showResetPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {resetPasswordErrors.password ? (
                  <p className="animate-in slide-in-from-top-1 text-xs font-medium text-red-600">
                    {resetPasswordErrors.password}
                  </p>
                ) : null}
              </div>

              <div className="space-y-2">
                <Label htmlFor="clinic-admin-reset-password-confirm" className="font-semibold text-slate-800">
                  Confirm password <span className="text-red-500">*</span>
                </Label>
                <div className="relative">
                  <Input
                    id="clinic-admin-reset-password-confirm"
                    type={showResetPasswordConfirm ? "text" : "password"}
                    autoComplete="new-password"
                    value={resetPasswordConfirm}
                    onChange={(event) => {
                      setResetPasswordConfirm(event.target.value);
                      setResetPasswordErrors((previous) => ({ ...previous, confirm: "" }));
                    }}
                    placeholder="Re-enter the new password"
                    aria-invalid={Boolean(resetPasswordErrors.confirm)}
                    className={cn(
                      "h-12 rounded-xl bg-slate-50 pr-12 transition-all focus:bg-white",
                      resetPasswordErrors.confirm &&
                        "border-red-500 ring-2 ring-red-100 focus-visible:ring-red-200",
                    )}
                  />
                  <button
                    type="button"
                    onClick={() => setShowResetPasswordConfirm((visible) => !visible)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-200 hover:text-slate-800"
                    aria-label={showResetPasswordConfirm ? "Hide confirmed password" : "Show confirmed password"}
                  >
                    {showResetPasswordConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {resetPasswordErrors.confirm ? (
                  <p className="animate-in slide-in-from-top-1 text-xs font-medium text-red-600">
                    {resetPasswordErrors.confirm}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 border-t bg-slate-50 px-5 py-4 sm:px-7">
              <Button
                type="button"
                variant="outline"
                className="h-11 w-full rounded-xl"
                onClick={() => setIsResetPasswordOpen(false)}
                disabled={isResettingPassword}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="h-11 w-full rounded-xl shadow-sm"
                disabled={isResettingPassword}
              >
                {isResettingPassword ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <KeyRound className="mr-2 h-4 w-4" />
                )}
                {isResettingPassword ? "Resetting..." : "Reset Password"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={isDeleteConfirmOpen} onOpenChange={setIsDeleteConfirmOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl flex items-center gap-2 text-destructive">
              <Trash2 className="w-5 h-5" />
              Confirm Deletion
            </DialogTitle>
            <DialogDescription>
              {selectedClinicAdmin ? (
                <>
                  Are you sure you want to delete clinic admin{" "}
                  <span className="font-medium text-foreground">
                    {selectedClinicAdmin.full_name}
                  </span>
                  ? This action cannot be undone.
                </>
              ) : selectedClinic ? (
                <>
                  Are you sure you want to delete clinic{" "}
                  <span className="font-medium text-foreground">
                    {selectedClinic.name}
                  </span>
                  ? This will also soft delete all associated data. This action
                  cannot be undone.
                </>
              ) : null}
            </DialogDescription>
          </DialogHeader>

          <div className="flex justify-end gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setIsDeleteConfirmOpen(false);
                setSelectedClinic(null);
                setSelectedClinicAdmin(null);
              }}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={
                selectedClinicAdmin
                  ? handleDeleteClinicAdmin
                  : handleDeleteClinic
              }
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Deleting...
                </>
              ) : (
                <>
                  <Trash2 className="w-4 h-4 mr-2" />
                  Delete
                </>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
