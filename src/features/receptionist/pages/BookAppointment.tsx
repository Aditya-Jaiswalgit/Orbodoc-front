import * as React from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { API_ROOT } from "@/config/api";
import { DEFAULT_PAGE_SIZE } from "@/config/pagination";
import { useAuth as useAuthContext } from "@/contexts/AuthContext";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ReferPatientDialog, type ReferPatientTarget } from "@/components/patients/ReferPatientDialog";
import { PatientDocumentsCard } from "@/components/patients/PatientDocumentsCard";
import { UploadPatientDocumentDialog } from "@/components/patients/UploadPatientDocumentDialog";
import { RescheduleAppointmentDialog, type RescheduleTarget } from "@/components/appointments/RescheduleAppointmentDialog";
import { OpdConsultationDialog, type ConsultationPrefillPayload } from "@/components/opd/OpdConsultationDialog";
import { InlineVitalsAndClinicalPanel, type InlineClinicalFields } from "@/components/opd/InlineVitalsAndClinicalPanel";
import { opdConsultationService, type PatientVitals } from "@/services/api/opdConsultationService";
import { opdQueueService } from "@/services/api/opdQueueService";
import { toast } from "@/hooks/use-toast";
import { useObjectPermission } from "@/features/permissions/useObjectPermission";
import { format, isValid, parse } from "date-fns";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Textarea } from "@/components/ui/textarea";
import {
  CalendarDays,
  Clock,
  User,
  Stethoscope,
  Phone,
  Mail,
  MapPin,
  Droplets,
  Activity,
  Search,
  Plus,
  Check,
  Pencil,
  CheckCircle,
  Loader2,
  RefreshCw,
  X,
  MoreVertical,
  Trash2,
  Download,
  Printer,
  MessageCircle,
  FilterX,
  Receipt,
  Columns3,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";
import {
  isTenDigitPhone,
  phoneDigits,
  TEN_DIGIT_PHONE_MESSAGE,
} from "@/utils/phoneValidation";
import { AppointmentsSection } from "@/features/receptionist/book-appointment/AppointmentsSection";
import { BillingDialog } from "@/features/receptionist/book-appointment/BillingDialog";
import { BILL_STATUSES, PAYMENT_METHODS, columnDefinitions } from "@/features/receptionist/book-appointment/constants";
import { PrescriptionDialog } from "@/features/receptionist/book-appointment/PrescriptionDialog";
import type { ApiResponse, Appointment, BillItem, Doctor, LabTestDraft, MedicineItem, MedicineOption, PaginationInfo, Patient, Prescription, TreatmentBill } from "@/features/receptionist/book-appointment/types";
import {
  cleanDepartment,
  cleanDisplayName,
  formatDisplayDate,
} from "@/features/receptionist/book-appointment/utils";

export default function BookAppointment() {
  const { useEffect, useMemo, useRef, useState } = React;
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { token, isLoading, user, role, activeClinicId, assignedClinics } =
    useAuthContext();
  const appointmentAccess = useObjectPermission("appointments");
  const prescriptionAccess = useObjectPermission("prescriptions");
  const patientAccess = useObjectPermission("patients");
  const documentAccess = useObjectPermission("patient_documents");
  const referralAccess = useObjectPermission("referrals");
  const opdQueueAccess = useObjectPermission("opd_queue");
  const opdConsultationAccess = useObjectPermission("opd_consultation");
  const [consultOpen, setConsultOpen] = useState(false);
  const [consultApptId, setConsultApptId] = useState<string | null>(null);
  const emptyInlineVitals: PatientVitals = {
    bp_systolic: "", bp_diastolic: "", pulse_rate: "", temperature: "",
    spo2: "", respiratory_rate: "", height_cm: "", weight_kg: "", notes: "",
  };
  const emptyInlineClinical: InlineClinicalFields = {
    medical_history_notes: "", clinical_examination: "", treatment_plan: "",
    doctor_notes: "", follow_up_advice: "",
  };
  const [inlineVitals, setInlineVitals] = useState<PatientVitals>(emptyInlineVitals);
  const [inlineClinical, setInlineClinical] = useState<InlineClinicalFields>(emptyInlineClinical);
  const [inlineVitalsRecordedBy, setInlineVitalsRecordedBy] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [appointmentsLoading, setAppointmentsLoading] = useState(false);
  const [addingPatient, setAddingPatient] = useState(false);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [prescriptionByAppointment, setPrescriptionByAppointment] = useState<
    Record<string, string>
  >({});

  // Pagination state
  const [pagination, setPagination] = useState<PaginationInfo>({
    total: 0,
    page: 1,
    limit: DEFAULT_PAGE_SIZE,
  });
  const [pageSize, setPageSize] = useState<string>(String(DEFAULT_PAGE_SIZE));

  // Column visibility state
  const [visibleColumns, setVisibleColumns] = useState<Set<string>>(() => {
    const defaultVisible = new Set<string>(
      columnDefinitions
        .filter((col) => col.defaultVisible)
        .map((col) => col.key),
    );
    return defaultVisible;
  });

  const userFromStorage = (() => {
    const raw = sessionStorage.getItem("user");
    if (!raw) return null;
    try {
      return JSON.parse(raw) as Record<string, unknown>;
    } catch {
      return null;
    }
  })();

  const currentRole = String(
    role ||
      (user as { role?: string; roleName?: string; role_name?: string } | null)
        ?.role ||
      (user as { role?: string; roleName?: string; role_name?: string } | null)
        ?.roleName ||
      (user as { role?: string; roleName?: string; role_name?: string } | null)
        ?.role_name ||
      (userFromStorage?.role as string) ||
      (userFromStorage?.roleName as string) ||
      (userFromStorage?.role_name as string) ||
      sessionStorage.getItem("role") ||
      "",
  )
    .toLowerCase()
    .replace(/[\s-]+/g, "_");

  const clinicId = String(
    activeClinicId ??
      (
        user as {
          clinicId?: string | number;
          clinic_id?: string | number;
        } | null
      )?.clinicId ??
      (
        user as {
          clinicId?: string | number;
          clinic_id?: string | number;
        } | null
      )?.clinic_id ??
      (userFromStorage?.clinicId as string) ??
      (userFromStorage?.clinic_id as string) ??
      sessionStorage.getItem("clinic_id") ??
      "",
  );
  const dashboardClinicId = String(searchParams.get("clinic_id") || "").trim();
  const [selectedClinicId, setSelectedClinicId] = useState<string>(
    dashboardClinicId || clinicId,
  );
  const [appointmentClinicFilter, setAppointmentClinicFilter] = useState<string>(
    currentRole === "patient" ? "all" : dashboardClinicId || clinicId || "all",
  );
  const [clinicOptions, setClinicOptions] = useState<
    Array<{ id: string; name: string }>
  >([]);
  const effectiveClinicId = selectedClinicId || clinicId;

  const handleAppointmentClinicFilterChange = (value: string) => {
    setAppointmentClinicFilter(value);
    setPagination((previous) => ({ ...previous, page: 1 }));
  };

  // Toggle column visibility
  const toggleColumnVisibility = (columnKey: string) => {
    setVisibleColumns((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(columnKey)) {
        newSet.delete(columnKey);
      } else {
        newSet.add(columnKey);
      }
      return newSet;
    });
  };

  useEffect(() => {
    let mounted = true;

    const normalizeClinics = (rows: unknown) =>
      (Array.isArray(rows) ? rows : [])
        .map((clinic: any) => ({
          id: String(clinic?.id ?? clinic?.clinic_id ?? "").trim(),
          name: String(clinic?.name ?? clinic?.clinic_name ?? "Clinic"),
        }))
        .filter((clinic) => clinic.id);

    const mergeClinics = (
      ...groups: Array<Array<{ id: string; name: string }>>
    ) => {
      const map = new Map<string, { id: string; name: string }>();
      groups.flat().forEach((clinic) => {
        if (!map.has(clinic.id)) map.set(clinic.id, clinic);
      });
      return Array.from(map.values());
    };

    const loadClinicOptions = async () => {
      let storedClinics: Array<{ id: string; name: string }> = [];
      try {
        storedClinics = normalizeClinics(
          JSON.parse(sessionStorage.getItem("clinics") || "[]"),
        );
      } catch {
        storedClinics = [];
      }

      let apiClinics: Array<{ id: string; name: string }> = [];
      if (
        token &&
        (currentRole === "clinic_admin" || currentRole === "super_admin")
      ) {
        try {
          const endpoint =
            currentRole === "super_admin" ? "/clinics" : "/clinics/my-clinics";
          const response = await fetch(`${API_ROOT}${endpoint}`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          const result = await response.json().catch(() => ({}));
          if (response.ok) {
            const rows = Array.isArray(result?.clinics)
              ? result.clinics
              : Array.isArray(result?.data?.clinics)
                ? result.data.clinics
                : Array.isArray(result?.data)
                  ? result.data
                  : Array.isArray(result)
                    ? result
                    : [];
            apiClinics = normalizeClinics(rows);
          }
        } catch (error) {
          console.warn("Failed to load appointment clinic options:", error);
        }
      }

      const mapped = mergeClinics(
        normalizeClinics(assignedClinics),
        storedClinics,
        apiClinics,
      );

      if (!mounted) return;
      setClinicOptions(mapped);
      const currentStillAvailable = mapped.some(
        (clinic) => clinic.id === selectedClinicId,
      );
      if ((!selectedClinicId || !currentStillAvailable) && mapped[0]?.id) {
        setSelectedClinicId(
          mapped.find((clinic) => clinic.id === clinicId)?.id || mapped[0].id,
        );
      }
      setAppointmentClinicFilter((current) => {
        if (current === "all") return current;
        if (mapped.some((clinic) => clinic.id === current)) return current;
        return currentRole === "patient"
          ? "all"
          : mapped.find((clinic) => clinic.id === clinicId)?.id ||
              mapped[0]?.id ||
              "all";
      });
      if (mapped.length > storedClinics.length) {
        sessionStorage.setItem("clinics", JSON.stringify(mapped));
      }
    };

    void loadClinicOptions();
    return () => {
      mounted = false;
    };
  }, [assignedClinics, clinicId, currentRole, selectedClinicId, token]);

  // Form state
  const [patientSearch, setPatientSearch] = useState("");
  const [patientPhoneSearch, setPatientPhoneSearch] = useState("");
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [selectedDoctor, setSelectedDoctor] = useState("");
  const [appointmentDate, setAppointmentDate] = useState<Date | undefined>(
    undefined,
  );
  const [dateInputValue, setDateInputValue] = useState("");
  const [selectedTime, setSelectedTime] = useState("");
  const [appointmentType, setAppointmentType] = useState("");
  const [bookingSource, setBookingSource] = useState("");
  const [reason, setReason] = useState("");
  const [symptoms, setSymptoms] = useState("");
  const [notes, setNotes] = useState("");
  const [duration, setDuration] = useState("30");
  const [showPatientResults, setShowPatientResults] = useState(false);
  const [showAddPatientForm, setShowAddPatientForm] = useState(true);
  const [appointmentSearch, setAppointmentSearch] = useState("");
  const initialAppointmentStatus = String(searchParams.get("status") || "all")
    .trim()
    .toLowerCase();
  const [appointmentStatusFilter, setAppointmentStatusFilter] = useState(
    ["approved", "pending", "complete", "cancel"].includes(initialAppointmentStatus)
      ? initialAppointmentStatus
      : "all",
  );
  const [appointmentDoctorFilter, setAppointmentDoctorFilter] =
    useState("all");
  const initialAppointmentDate = (() => {
    const value = String(searchParams.get("date") || "").trim();
    if (!value) return undefined;
    const parsedDate = parse(value, "yyyy-MM-dd", new Date());
    return isValid(parsedDate) ? parsedDate : undefined;
  })();
  const [appointmentFilterDate, setAppointmentFilterDate] = useState<Date | undefined>(
    initialAppointmentDate,
  );
  const [appointmentDateFrom, setAppointmentDateFrom] = useState(
    String(searchParams.get("date_from") || "").trim(),
  );
  const [appointmentDateTo, setAppointmentDateTo] = useState(
    String(searchParams.get("date_to") || "").trim(),
  );
  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [newPatient, setNewPatient] = useState({
    full_name: "",
    email: "",
    phone: "",
    date_of_birth: "",
    blood_group: "",
    address: "",
  });

  // Prescription state
  const [prescriptionModalOpen, setPrescriptionModalOpen] = useState(false);
  const [patientPhotoFile, setPatientPhotoFile] = useState<File | null>(null);
  const [editingPrescriptionId, setEditingPrescriptionId] = useState<
    string | null
  >(null);
  const [selectedAppointmentId, setSelectedAppointmentId] =
    useState<string>("");

  React.useEffect(() => {
    if (!prescriptionModalOpen || !selectedAppointmentId || !opdConsultationAccess.canView) {
      if (!prescriptionModalOpen) {
        setInlineVitals({
          bp_systolic: "", bp_diastolic: "", pulse_rate: "", temperature: "",
          spo2: "", respiratory_rate: "", height_cm: "", weight_kg: "", notes: "",
        });
        setInlineClinical({
          medical_history_notes: "", clinical_examination: "", treatment_plan: "",
          doctor_notes: "", follow_up_advice: "",
        });
        setInlineVitalsRecordedBy(null);
      }
      return;
    }
    let active = true;
    opdConsultationService
      .getByAppointment(selectedAppointmentId)
      .then((bundle) => {
        if (!active || !bundle) return;
        const v = bundle.vitals;
        setInlineVitals({
          bp_systolic: v?.bp_systolic ?? "",
          bp_diastolic: v?.bp_diastolic ?? "",
          pulse_rate: v?.pulse_rate ?? "",
          temperature: v?.temperature ?? "",
          spo2: v?.spo2 ?? "",
          respiratory_rate: v?.respiratory_rate ?? "",
          height_cm: v?.height_cm ?? "",
          weight_kg: v?.weight_kg ?? "",
          notes: v?.notes ?? "",
        });
        setInlineVitalsRecordedBy(v?.recorded_by_name || null);
        const c = bundle.consultation;
        setInlineClinical({
          medical_history_notes: c?.medical_history_notes || "",
          clinical_examination: c?.clinical_examination || "",
          treatment_plan: c?.treatment_plan || "",
          doctor_notes: c?.doctor_notes || "",
          follow_up_advice: c?.follow_up_advice || "",
        });
      })
      .catch(() => {
        // non-blocking when module disabled or offline
      });
    return () => {
      active = false;
    };
  }, [opdConsultationAccess.canView, prescriptionModalOpen, selectedAppointmentId]);

  const [prescriptionLoading, setPrescriptionLoading] = useState(false);
  const [prescriptionData, setPrescriptionData] = useState<Prescription>({
    clinic_id: parseInt(effectiveClinicId) || 1,
    appointment_id: "",
    patient_id: "",
    doctor_id: "",
    symptoms: "",
    diagnosis: "",
    advice: "",
    follow_up_days: null,
    items: [],
  });
  const [medicineInput, setMedicineInput] = useState<MedicineItem>({
    medicine_id: "",
    medicine_name: "",
    dosage: "",
    frequency: "",
    duration: "",
    quantity: 1,
    instruction: "",
  });
  const [medicineCatalog, setMedicineCatalog] = useState<MedicineOption[]>([]);
  const [medicineSearchTerm, setMedicineSearchTerm] = useState("");
  const [medicineCatalogLoading, setMedicineCatalogLoading] = useState(false);
  const [showMedicineDropdown, setShowMedicineDropdown] = useState(false);
  const [showCustomMedicineForm, setShowCustomMedicineForm] = useState(false);
  const [showMedicineForm, setShowMedicineForm] = useState(false);
  const [editingMedicineIndex, setEditingMedicineIndex] = useState<
    number | null
  >(null);
  const [customMedicineType, setCustomMedicineType] = useState("Tablet");
  const [labTestCatalog, setLabTestCatalog] = useState<LabTestDraft[]>([]);
  const [labTestInputName, setLabTestInputName] = useState("");
  const [selectedLabTests, setSelectedLabTests] = useState<LabTestDraft[]>([]);
  const [showLabTestForm, setShowLabTestForm] = useState(false);
  const [editingLabTestIndex, setEditingLabTestIndex] = useState<number | null>(
    null,
  );
  const [editingMedicineRow, setEditingMedicineRow] = useState<number | null>(
    null,
  );
  const [medicineSuggestRow, setMedicineSuggestRow] = useState<number | null>(
    null,
  );

  // ---- Treatment Bill state ----
  const [billModalOpen, setBillModalOpen] = useState(false);
  const [billLoading, setBillLoading] = useState(false);
  const [billAppointmentId, setBillAppointmentId] = useState<string>("");
  const [existingBillId, setExistingBillId] = useState<string | null>(null);
  const [billData, setBillData] = useState<TreatmentBill>({
    clinic_id: parseInt(effectiveClinicId) || 1,
    patient_id: "",
    appointment_id: "",
    accountant_id: "",
    subtotal: 0,
    discount_amount: 0,
    tax_amount: 0,
    total_amount: 0,
    paid_amount: 0,
    payment_method: "cash",
    status: "pending",
    description: "",
    items: [],
  });
  const [billItemInput, setBillItemInput] = useState<BillItem>({
    service_name: "",
    service_code: "",
    quantity: 1,
    unit_price: 0,
    discount_pct: 0,
    tax_pct: 0,
    total_price: 0,
  });

  const canManageAppointmentActions =
    appointmentAccess.canEdit ||
    appointmentAccess.canDelete ||
    prescriptionAccess.canAdd ||
    prescriptionAccess.canEdit ||
    prescriptionAccess.canView ||
    documentAccess.canAdd ||
    documentAccess.canView ||
    referralAccess.canAdd;

  useEffect(() => {
    if (!isLoading && token) {
      fetchPatients();
      fetchDoctors();
      fetchAppointments();
    }
  }, [isLoading, token, effectiveClinicId]);

  useEffect(() => {
    if (!isLoading && token) {
      const timer = setTimeout(() => {
        fetchAppointments();
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [
    appointmentSearch,
    appointmentStatusFilter,
    appointmentDoctorFilter,
    appointmentFilterDate,
    appointmentDateFrom,
    appointmentDateTo,
    appointmentClinicFilter,
    isLoading,
    token,
    effectiveClinicId,
    pagination.page,
    pagination.limit,
  ]);

  const fetchPatients = async () => {
    try {
      const params = new URLSearchParams();
      if (effectiveClinicId) params.append("clinic_id", effectiveClinicId);
      if (effectiveClinicId) params.append("limit", "500");
      const response = await fetch(
        `${API_ROOT}/patients${params.toString() ? `?${params.toString()}` : ""}`,
        { headers: { Authorization: `Bearer ${token}` } },
      );
      const result = await response.json().catch(() => ({}));
      if (response.status === 401 || response.status === 403) {
        setPatients([]);
        return;
      }
      if (!response.ok)
        throw new Error(result?.message || "Failed to fetch patients");
      if (result.success) {
        const rows = Array.isArray(result?.data?.patients)
          ? result.data.patients
          : Array.isArray(result?.data?.data)
            ? result.data.data
            : Array.isArray(result?.data)
              ? result.data
              : [];
        setPatients(rows);
      }
    } catch (error) {
      console.error("Error fetching patients:", error);
      toast({
        title: "Error",
        description:
          error instanceof Error ? error.message : "Failed to load patients",
        variant: "destructive",
      });
    }
  };

  const fetchDoctors = async () => {
    try {
      const params = new URLSearchParams();
      if (effectiveClinicId) params.append("clinic_id", effectiveClinicId);
      const response = await fetch(
        `${API_ROOT}/staff/doctors${params.toString() ? `?${params.toString()}` : ""}`,
        { headers: { Authorization: `Bearer ${token}` } },
      );
      if (!response.ok) throw new Error("Failed to fetch doctors");
      const result = await response.json();
      if (result.success) {
        const rows = Array.isArray(result?.data?.doctors)
          ? result.data.doctors
          : Array.isArray(result?.doctors)
            ? result.doctors
            : Array.isArray(result?.data)
              ? result.data
              : [];
        setDoctors(rows);
      }
    } catch (error) {
      console.error("Error fetching doctors:", error);
      toast({
        title: "Error",
        description: "Failed to load doctors",
        variant: "destructive",
      });
    }
  };

  const filteredPatients = patients.filter(
    (p) =>
      p.full_name?.toLowerCase().includes(patientSearch.toLowerCase()) ||
      p.phone?.includes(patientSearch),
  );

  const handleSelectPatient = (patient: Patient) => {
    setSelectedPatient(patient);
    setPatientSearch(cleanDisplayName(patient.full_name));
    setShowPatientResults(false);
    setShowAddPatientForm(false);
  };

  const fetchAppointments = async () => {
    try {
      setAppointmentsLoading(true);
      const params = new URLSearchParams();
      params.append("page", pagination.page.toString());
      params.append("limit", pagination.limit.toString());
      if (appointmentClinicFilter && appointmentClinicFilter !== "all") {
        params.append("clinic_id", appointmentClinicFilter);
      }
      if (appointmentStatusFilter !== "all")
        params.append("status", appointmentStatusFilter);
      if (appointmentDoctorFilter !== "all")
        params.append("doctor_id", appointmentDoctorFilter);
      if (appointmentSearch.trim())
        params.append("search", appointmentSearch.trim());
      if (appointmentFilterDate)
        params.append("date", format(appointmentFilterDate, "yyyy-MM-dd"));
      if (!appointmentFilterDate && appointmentDateFrom)
        params.append("date_from", appointmentDateFrom);
      if (!appointmentFilterDate && appointmentDateTo)
        params.append("date_to", appointmentDateTo);
      const response = await fetch(
        `${API_ROOT}/appointments?${params.toString()}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      if (!response.ok) throw new Error("Failed to fetch appointments");
      const result: ApiResponse<{ data?: Appointment[]; total?: number }> =
        await response.json();
      if (result.success) {
        const rows = Array.isArray(result?.data?.data)
          ? result.data.data
          : Array.isArray(result?.data)
            ? result.data
            : [];
        setAppointments(rows as Appointment[]);

        // Update pagination info from API response
        if (result.data?.total !== undefined) {
          setPagination((prev) => ({
            ...prev,
            total: result.data?.total || 0,
          }));
        }

        const nextMap = rows.reduce<Record<string, string>>((acc, row) => {
          const appointmentId = String(row?.id ?? "");
          const prescriptionId = row?.prescription_id;
          if (
            appointmentId &&
            prescriptionId !== null &&
            prescriptionId !== undefined &&
            String(prescriptionId).trim() !== ""
          ) {
            acc[appointmentId] = String(prescriptionId);
          }
          return acc;
        }, {});
        setPrescriptionByAppointment(nextMap);
      } else {
        setPrescriptionByAppointment({});
      }
    } catch (error) {
      console.error("Error fetching appointments:", error);
      toast({
        title: "Error",
        description: "Failed to load appointments",
        variant: "destructive",
      });
    } finally {
      setAppointmentsLoading(false);
    }
  };

  const openAppointmentCall = async (appointment: Appointment) => {
    try {
      const response = await fetch(
        `${API_ROOT}/appointments/${appointment.id}/start-call`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        },
      );

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(result?.message || "Failed to start video call");
      }

      const videoRoomId = String(
        result?.videoRoomId || appointment.video_room_id || "",
      ).trim();

      fetchAppointments();
      navigate(
        `/appointments/video-call/${appointment.id}${
          videoRoomId
            ? `?roomId=${encodeURIComponent(videoRoomId)}&autocall=1&caller=${currentRole === "patient" ? "patient" : "doctor"}`
            : `?autocall=1&caller=${currentRole === "patient" ? "patient" : "doctor"}`
        }`,
      );
    } catch (error) {
      toast({
        title: "Error",
        description:
          (error as Error).message || "Failed to start video call",
        variant: "destructive",
      });
    }
  };

  // Pagination handlers
  const handlePageChange = (newPage: number) => {
    if (
      newPage < 1 ||
      newPage > Math.ceil(pagination.total / pagination.limit)
    ) {
      return;
    }
    setPagination((prev) => ({ ...prev, page: newPage }));
  };

  const handlePageSizeChange = (size: string) => {
    const newLimit = parseInt(size, 10);
    setPageSize(size);
    setPagination((prev) => ({
      ...prev,
      limit: newLimit,
      page: 1,
    }));
  };

  const updateAppointmentNotes = async (appointmentId: string) => {
    const nextNotes = window.prompt("Update notes");
    if (nextNotes === null) return;
    if (!nextNotes.trim()) {
      toast({
        title: "Validation",
        description: "Notes cannot be empty",
        variant: "destructive",
      });
      return;
    }
    try {
      const response = await fetch(
        `${API_ROOT}/appointments/${appointmentId}`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ notes: nextNotes.trim() }),
        },
      );
      const result = await response.json();
      if (!response.ok || !result.success)
        throw new Error(result.message || "Failed to update notes");
      toast({ title: "Success", description: "Appointment notes updated" });
      fetchAppointments();
    } catch (error) {
      toast({
        title: "Error",
        description: (error as Error).message || "Failed to update notes",
        variant: "destructive",
      });
    }
  };

  const markAppointmentCompleted = async (appointment: Appointment) => {
    const appointmentId = String(appointment.id || "");
    const hasExistingPrescription = Boolean(
      appointment.prescription_id || prescriptionByAppointment[appointmentId],
    );

    if (!appointmentId || !appointment.patient_id || !appointment.doctor_id) {
      toast({
        title: "Missing Fields",
        description:
          "Appointment, patient, and doctor details are required to complete.",
        variant: "destructive",
      });
      return;
    }

    try {
      if (!hasExistingPrescription) {
        const prescriptionPayload = {
          clinic_id:
            Number(appointment.clinic_id) ||
            Number(effectiveClinicId) ||
            undefined,
          appointment_id: appointmentId,
          patient_id: appointment.patient_id,
          doctor_id: appointment.doctor_id,
          symptoms: "",
          diagnosis: "",
          advice: "",
          follow_up_days: null,
          items: [],
        };

        const prescriptionResponse = await fetch(`${API_ROOT}/prescriptions`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(prescriptionPayload),
        });
        const prescriptionResult = await prescriptionResponse
          .json()
          .catch(() => null);
        const duplicatePrescription =
          prescriptionResponse.status === 409 ||
          String(prescriptionResult?.message || "")
            .toLowerCase()
            .includes("already exists");

        if (!prescriptionResponse.ok || prescriptionResult?.success === false) {
          if (!duplicatePrescription) {
            throw new Error(
              prescriptionResult?.message || "Failed to create prescription",
            );
          }
        } else {
          const prescriptionId =
            prescriptionResult?.data?.prescription?.id ||
            prescriptionResult?.data?.id;
          if (prescriptionId) {
            setPrescriptionByAppointment((prev) => ({
              ...prev,
              [appointmentId]: String(prescriptionId),
            }));
          }
        }
      }

      const response = await fetch(
        `${API_ROOT}/appointments/${appointmentId}/status`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ status: "complete" }),
        },
      );
      const result = await response.json();
      if (!response.ok || !result.success)
        throw new Error(result.message || "Failed to update status");
      toast({
        title: "Success",
        description: "Appointment marked completed",
      });
      fetchAppointments();
    } catch (error) {
      toast({
        title: "Error",
        description:
          (error as Error).message || "Failed to complete appointment",
        variant: "destructive",
      });
    }
  };

  const cancelAppointment = async (appointmentId: string) => {
    const reasonText = window.prompt(
      "Cancellation reason",
      "Patient requested cancellation",
    );
    if (reasonText === null) return;
    if (!reasonText.trim()) {
      toast({
        title: "Validation",
        description: "Cancellation reason is required",
        variant: "destructive",
      });
      return;
    }
    try {
      const response = await fetch(
        `${API_ROOT}/appointments/${appointmentId}/status`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ status: "cancel", reason: reasonText.trim() }),
        },
      );
      const result = await response.json();
      if (!response.ok || !result.success)
        throw new Error(result.message || "Failed to cancel appointment");
      toast({ title: "Success", description: "Appointment cancelled" });
      fetchAppointments();
    } catch (error) {
      toast({
        title: "Error",
        description: (error as Error).message || "Failed to cancel appointment",
        variant: "destructive",
      });
    }
  };

  const normalizePhone = (value?: string | null) => phoneDigits(value);

  const handlePatientPhoneLookup = () => {
    const query = normalizePhone(patientPhoneSearch);
    if (!isTenDigitPhone(patientPhoneSearch)) {
      toast({
        title: "Invalid Number",
        description: TEN_DIGIT_PHONE_MESSAGE,
        variant: "destructive",
      });
      return;
    }
    const foundPatient = patients.find((patient) =>
      normalizePhone(patient.phone).includes(query),
    );
    if (foundPatient) {
      handleSelectPatient(foundPatient);
      setNewPatient({
        full_name: cleanDisplayName(foundPatient.full_name) || "",
        email: foundPatient.email || "",
        phone: foundPatient.phone || "",
        date_of_birth: foundPatient.date_of_birth || "",
        blood_group: foundPatient.blood_group || "",
        address: foundPatient.address || "",
      });
      setShowAddPatientForm(true);
      toast({
        title: "Patient Found",
        description: `${cleanDisplayName(foundPatient.full_name)} details autofilled`,
      });
      return;
    }
    setSelectedPatient(null);
    setShowAddPatientForm(true);
    setNewPatient((prev) => ({ ...prev, phone: patientPhoneSearch }));
    toast({
      title: "Patient Not Found",
      description: "Please add patient details below",
    });
  };

  const handleAddPatient = async () => {
    if (!newPatient.full_name.trim() || !newPatient.phone.trim()) {
      toast({
        title: "Missing Details",
        description: "Patient name and mobile number are required",
        variant: "destructive",
      });
      return false;
    }
    if (!isTenDigitPhone(newPatient.phone)) {
      toast({
        title: "Invalid Number",
        description: TEN_DIGIT_PHONE_MESSAGE,
        variant: "destructive",
      });
      return false;
    }
    try {
      setAddingPatient(true);
      if (!patientAccess.canAdd) {
        toast({
          title: "Not Allowed",
          description: "You do not have permission to add patients.",
          variant: "destructive",
        });
        return false;
      }
      const payload = {
        role: "patient",
        full_name: newPatient.full_name.trim(),
        phone: newPatient.phone.trim(),
        email:
          newPatient.email.trim() ||
          `patient${normalizePhone(newPatient.phone)}${Date.now()}@citycare.local`,
        password: "Patient@123",
        address: newPatient.address.trim() || null,
        date_of_birth: newPatient.date_of_birth || null,
        blood_group: newPatient.blood_group || null,
      };
      const response = await fetch(`${API_ROOT}/clinic-admin/users`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok || !result.success)
        throw new Error(result.message || "Failed to add patient");
      await fetchPatients();
      if (result.data?.id) {
        setSelectedPatient({
          id: result.data.id,
          full_name: result.data.full_name || newPatient.full_name.trim(),
          email: result.data.email || newPatient.email.trim(),
          phone: result.data.phone || newPatient.phone.trim(),
          address: newPatient.address || null,
          blood_group: newPatient.blood_group || null,
          date_of_birth: newPatient.date_of_birth || null,
        });
      }
      setShowAddPatientForm(false);
      setPatientSearch(newPatient.full_name.trim());
      setPatientPhoneSearch(newPatient.phone.trim());
      setNewPatient({
        full_name: "",
        email: "",
        phone: "",
        date_of_birth: "",
        blood_group: "",
        address: "",
      });
      toast({
        title: "Success",
        description: "Patient added successfully. Select from search list.",
      });
      return true;
    } catch (error) {
      console.error("Error adding patient:", error);
      toast({
        title: "Error",
        description: (error as Error).message || "Failed to add patient",
        variant: "destructive",
      });
      return false;
    } finally {
      setAddingPatient(false);
    }
  };

  const handleModalSubmit = async () => {
    if (!selectedPatient) {
      const added = await handleAddPatient();
      if (!added) return;
    }
    const booked = await handleBookAppointment();
    if (booked) setBookingModalOpen(false);
  };

  const handleDateInputChange = (value: string) => {
    setDateInputValue(value);
    const parsed = parse(value, "dd/MM/yyyy", new Date());
    if (isValid(parsed)) setAppointmentDate(parsed);
  };

  const handleCalendarSelect = (date: Date | undefined) => {
    setAppointmentDate(date);
    if (date) {
      setDateInputValue(format(date, "dd/MM/yyyy"));
      setSelectedTime("");
    }
  };

  const isTodaySelected = Boolean(
    appointmentDate &&
    format(appointmentDate, "yyyy-MM-dd") === format(new Date(), "yyyy-MM-dd"),
  );

  const getCurrentTimeHHMM = () => {
    const now = new Date();
    return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  };
  const APPOINTMENT_MIN_TIME = "08:00";
  const APPOINTMENT_MAX_TIME = "23:59";
  const getMinAllowedTime = () =>
    isTodaySelected
      ? getCurrentTimeHHMM() > APPOINTMENT_MIN_TIME
        ? getCurrentTimeHHMM()
        : APPOINTMENT_MIN_TIME
      : APPOINTMENT_MIN_TIME;

  useEffect(() => {
    if (isTodaySelected && selectedTime && selectedTime < getCurrentTimeHHMM())
      setSelectedTime("");
  }, [appointmentDate, isTodaySelected, selectedTime]);

  const handleBookAppointment = async () => {
    if (!selectedPatient) {
      toast({
        title: "Error",
        description: "Please select a patient",
        variant: "destructive",
      });
      return false;
    }
    if (!selectedDoctor) {
      toast({
        title: "Error",
        description: "Please select a doctor",
        variant: "destructive",
      });
      return false;
    }
    if (!appointmentDate) {
      toast({
        title: "Error",
        description: "Please select appointment date",
        variant: "destructive",
      });
      return false;
    }
    if (!selectedTime) {
      toast({
        title: "Error",
        description: "Please select appointment time",
        variant: "destructive",
      });
      return false;
    }
    if (
      selectedTime < APPOINTMENT_MIN_TIME ||
      selectedTime > APPOINTMENT_MAX_TIME
    ) {
      toast({
        title: "Error",
        description: "Appointment time 08:00 se 23:59 ke beech hona chahiye",
        variant: "destructive",
      });
      return false;
    }
    if (isTodaySelected && selectedTime < getCurrentTimeHHMM()) {
      toast({
        title: "Error",
        description: "Aaj ke liye past time slot allowed nahi hai",
        variant: "destructive",
      });
      return false;
    }
    try {
      setLoading(true);
      const appointmentData = {
        clinic_id: parseInt(effectiveClinicId) || 1,
        patient_id: selectedPatient.id,
        doctor_id: selectedDoctor,
        appointment_date: format(appointmentDate, "yyyy-MM-dd"),
        appointment_time: selectedTime,
        reason: reason || appointmentType,
        duration_minutes: parseInt(duration),
        type: appointmentType,
        booking_source: bookingSource,
        symptoms,
        notes,
      };
      const response = await fetch(`${API_ROOT}/appointments`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(appointmentData),
      });
      const result: ApiResponse<unknown> = await response.json();
      if (!response.ok)
        throw new Error(result.message || "Failed to book appointment");
      if (result.success) {
        toast({
          title: "Success!",
          description: `Appointment booked successfully for ${format(appointmentDate, "dd MMM yyyy")} at ${selectedTime}`,
        });
        setSelectedPatient(null);
        setPatientSearch("");
        setSelectedDoctor("");
        setAppointmentDate(undefined);
        setDateInputValue("");
        setSelectedTime("");
        setAppointmentType("");
        setBookingSource("");
        setReason("");
        setSymptoms("");
        setNotes("");
        setDuration("30");
        fetchAppointments();
        return true;
      }
    } catch (error) {
      console.error("Error booking appointment:", error);
      toast({
        title: "Error",
        description:
          (error as Error).message ||
          "Failed to book appointment. Please try again.",
        variant: "destructive",
      });
      return false;
    } finally {
      setLoading(false);
    }
    return false;
  };

  // ============ PRESCRIPTION FUNCTIONS ============

  const fetchMedicineCatalog = async (search = "") => {
    try {
      setMedicineCatalogLoading(true);
      const params = new URLSearchParams();
      params.append("limit", "100");
      if (search.trim()) params.append("search", search.trim());
      const response = await fetch(
        `${API_ROOT}/medicines?${params.toString()}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      const result = await response.json();
      if (!response.ok || !result.success)
        throw new Error(result.message || "Failed to load medicines");
      const rows = Array.isArray(result?.data?.medicines)
        ? result.data.medicines
        : Array.isArray(result?.data?.data)
          ? result.data.data
          : Array.isArray(result?.data)
            ? result.data
            : [];
      const seen = new Set<string>();
      const unique = rows
        .map((m: { id?: unknown; name?: unknown; form?: unknown }) => ({
          id: String(m.id ?? ""),
          name: String(m.name ?? "").trim(),
          form: String(m.form ?? "").trim(),
        }))
        .filter((medicine: MedicineOption) => {
          const key = `${medicine.name.toLowerCase()}|${(medicine.form || "").toLowerCase()}`;
          if (!medicine.name || seen.has(key)) return false;
          seen.add(key);
          return true;
        });
      setMedicineCatalog(unique);
    } catch (error) {
      toast({
        title: "Error",
        description:
          error instanceof Error ? error.message : "Failed to load medicines",
        variant: "destructive",
      });
    } finally {
      setMedicineCatalogLoading(false);
    }
  };

  const fetchLabTestCatalog = async (clinicId?: string | number) => {
    try {
      const params = new URLSearchParams();
      params.append("limit", "100");
      params.append("is_available", "1");
      params.append("status", "1");
      if (clinicId) params.append("clinic_id", String(clinicId));
      const response = await fetch(
        `${API_ROOT}/labs/catalog?${params.toString()}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      const result = await response.json();
      if (!response.ok || !result.success) return;
      const rows = Array.isArray(result?.data?.data)
        ? result.data.data
        : Array.isArray(result?.data)
          ? result.data
          : [];
      const seen = new Set<string>();
      const unique = rows
        .map((t: { id?: unknown; test_name?: unknown }) => ({
          id: String(t.id ?? ""),
          test_name: String(t.test_name ?? "").trim(),
          test_type: "General",
        }))
        .filter((t: LabTestDraft) => {
          const key = t.test_name.toLowerCase();
          if (!t.test_name || seen.has(key)) return false;
          seen.add(key);
          return true;
        });
      setLabTestCatalog(unique);
    } catch (_error) {
      /* optional */
    }
  };

  useEffect(() => {
    if (!prescriptionModalOpen) return;
    fetchMedicineCatalog();
    fetchLabTestCatalog(prescriptionData.clinic_id || effectiveClinicId);
  }, [prescriptionModalOpen, prescriptionData.clinic_id, effectiveClinicId]);

  useEffect(() => {
    if (!prescriptionModalOpen) return;
    const timer = window.setTimeout(
      () => fetchMedicineCatalog(medicineSearchTerm),
      250,
    );
    return () => window.clearTimeout(timer);
  }, [medicineSearchTerm, prescriptionModalOpen]);

  const filteredMedicineCatalog = useMemo(() => {
    const q = medicineSearchTerm.trim().toLowerCase();
    if (!q) return medicineCatalog.slice(0, 30);
    return medicineCatalog
      .filter((m) => m.name.toLowerCase().includes(q))
      .slice(0, 30);
  }, [medicineSearchTerm, medicineCatalog]);

  const filteredLabTestCatalog = useMemo(() => {
    const q = labTestInputName.trim().toLowerCase();
    if (!q) return labTestCatalog.slice(0, 20);
    return labTestCatalog
      .filter((t) => t.test_name.toLowerCase().includes(q))
      .slice(0, 20);
  }, [labTestInputName, labTestCatalog]);

  const resetPrescriptionForm = () => {
    setEditingPrescriptionId(null);
    setPrescriptionData({
      clinic_id: parseInt(effectiveClinicId) || 1,
      appointment_id: selectedAppointmentId || "",
      patient_id: "",
      doctor_id: "",
      symptoms: "",
      diagnosis: "",
      advice: "",
      follow_up_days: null,
      items: [],
    });
    setMedicineInput({
      medicine_id: "",
      medicine_name: "",
      dosage: "",
      frequency: "",
      duration: "",
      quantity: 1,
      instruction: "",
    });
    setMedicineSearchTerm("");
    setShowMedicineDropdown(false);
    setShowCustomMedicineForm(false);
    setShowMedicineForm(false);
    setEditingMedicineIndex(null);
    setCustomMedicineType("Tablet");
    setEditingMedicineRow(null);
    setLabTestInputName("");
    setShowLabTestForm(false);
    setEditingLabTestIndex(null);
    setSelectedLabTests([]);
  };

  const openAddPrescription = async (
    appointmentId: string,
    prefill?: ConsultationPrefillPayload,
  ) => {
    const listAppointment = appointments.find(
      (item) => String(item.id) === String(appointmentId),
    );
    let appointment = listAppointment;

    try {
      const response = await fetch(
        `${API_ROOT}/appointments/${encodeURIComponent(appointmentId)}`,
        { headers: { Authorization: `Bearer ${token}` } },
      );
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result?.success) {
        throw new Error(result?.message || "Failed to fetch appointment details");
      }
      appointment = (result?.data?.appointment || result?.data) as Appointment;
    } catch (error) {
      console.warn("Using appointment list data for prescription prefill:", error);
    }

    if (!appointment) {
      toast({
        title: "Error",
        description: "Appointment not found",
        variant: "destructive",
      });
      return;
    }
    setSelectedAppointmentId(appointmentId);
    setPrescriptionModalOpen(true);
    setEditingPrescriptionId(null);
    setPatientPhotoFile(null);
    setPrescriptionData({
      clinic_id: Number(appointment.clinic_id) || parseInt(effectiveClinicId) || 1,
      appointment_id: appointmentId,
      patient_id: appointment.patient_id || "",
      doctor_id: appointment.doctor_id || "",
      symptoms: String(prefill?.symptoms ?? appointment.reason ?? "").trim(),
      diagnosis: String(prefill?.diagnosis ?? "").trim(),
      advice: String(prefill?.advice ?? "").trim(),
      follow_up_days:
        prefill?.follow_up_days !== undefined ? prefill.follow_up_days : null,
      items: [],
    });
    setMedicineInput({
      medicine_id: "",
      medicine_name: "",
      dosage: "",
      frequency: "",
      duration: "",
      quantity: 1,
      instruction: "",
    });
    setMedicineSearchTerm("");
    setShowMedicineDropdown(false);
    setShowCustomMedicineForm(false);
    setShowMedicineForm(false);
    setEditingMedicineIndex(null);
    setEditingMedicineRow(null);
    setCustomMedicineType("Tablet");
    setLabTestInputName("");
    setShowLabTestForm(false);
    setSelectedLabTests([]);
  };

  const addMedicineItem = () => {
    if (!medicineInput.medicine_name.trim()) {
      toast({
        title: "Missing Fields",
        description: "Medicine name is required",
        variant: "destructive",
      });
      return;
    }

    const resolvedQty =
      medicineInput.quantity && medicineInput.quantity > 0
        ? medicineInput.quantity
        : computeAutoQty(medicineInput.frequency, medicineInput.duration);

    if (!resolvedQty || resolvedQty <= 0) {
      toast({
        title: "Missing Qty",
        description:
          "Qty blank hai. Frequency aur Duration me numeric value dijiye for auto-calculation.",
        variant: "destructive",
      });
      return;
    }

    const itemToSave = { ...medicineInput, quantity: resolvedQty };
    setPrescriptionData((prev) => {
      if (editingMedicineIndex !== null) {
        const nextItems = [...prev.items];
        nextItems[editingMedicineIndex] = itemToSave;
        return { ...prev, items: nextItems };
      }
      return {
        ...prev,
        items: [...prev.items, itemToSave],
      };
    });
    setMedicineInput({
      medicine_id: "",
      medicine_name: "",
      dosage: "",
      frequency: "",
      duration: "",
      quantity: 0,
      instruction: "",
    });
    setShowMedicineForm(false);
    setEditingMedicineIndex(null);
    setShowCustomMedicineForm(false);
    setShowMedicineDropdown(false);
    setMedicineSearchTerm("");
    toast({
      title: "Success",
      description:
        editingMedicineIndex !== null
          ? "Medicine item updated"
          : "Medicine item added",
    });
  };

  const openAddMedicineForm = () => {
    setEditingMedicineIndex(null);
    setMedicineInput({
      medicine_id: "",
      medicine_name: "",
      dosage: "",
      frequency: "",
      duration: "",
      quantity: 0,
      instruction: "",
    });
    setMedicineSearchTerm("");
    setShowCustomMedicineForm(false);
    setShowMedicineDropdown(false);
    setShowMedicineForm(true);
  };

  const openEditMedicineForm = (index: number) => {
    const item = prescriptionData.items[index];
    if (!item) return;
    setEditingMedicineIndex(index);
    setMedicineInput({
      medicine_id: item.medicine_id || "",
      medicine_name: item.medicine_name || "",
      dosage: item.dosage || "",
      frequency: item.frequency || "",
      duration: item.duration || "",
      quantity: Number(item.quantity) || 1,
      instruction: item.instruction || "",
    });
    setMedicineSearchTerm(item.medicine_name || "");
    setShowCustomMedicineForm(false);
    setShowMedicineDropdown(false);
    setShowMedicineForm(true);
  };

  const cancelMedicineForm = () => {
    setShowMedicineForm(false);
    setEditingMedicineIndex(null);
    setMedicineInput({
      medicine_id: "",
      medicine_name: "",
      dosage: "",
      frequency: "",
      duration: "",
      quantity: 0,
      instruction: "",
    });
    setMedicineSearchTerm("");
    setShowCustomMedicineForm(false);
    setShowMedicineDropdown(false);
  };

  const addCustomMedicineToPrescription = () => {
    const name =
      medicineInput.medicine_name.trim() || medicineSearchTerm.trim();
    if (!name) {
      toast({
        title: "Missing Name",
        description: "Enter medicine name first",
        variant: "destructive",
      });
      return;
    }
    setMedicineInput((prev) => ({
      ...prev,
      medicine_id: "",
      medicine_name: name,
    }));
    setMedicineSearchTerm(name);
    setShowCustomMedicineForm(false);
    setShowMedicineDropdown(false);
    toast({
      title: "Ready",
      description:
        "Custom medicine set. Click 'Add Medicine' to add in prescription.",
    });
  };

  const addLabTestDraft = () => {
    const test_name = labTestInputName.trim();
    const test_type = "General";
    if (!test_name) {
      toast({
        title: "Missing Test Name",
        description: "Please enter lab test name",
        variant: "destructive",
      });
      return;
    }
    const duplicate = selectedLabTests.some(
      (t, index) =>
        index !== editingLabTestIndex &&
        t.test_name.toLowerCase() === test_name.toLowerCase(),
    );
    if (duplicate) {
      toast({ title: "Info", description: "Lab test already added" });
      return;
    }
    if (editingLabTestIndex !== null) {
      setSelectedLabTests((prev) =>
        prev.map((test, index) =>
          index === editingLabTestIndex
            ? { ...test, test_name, test_type: test.test_type || test_type }
            : test,
        ),
      );
      toast({ title: "Success", description: "Lab test updated" });
    } else {
      setSelectedLabTests((prev) => [{ test_name, test_type }, ...prev]);
      toast({ title: "Success", description: "Lab test added" });
    }
    setLabTestInputName("");
    setShowLabTestForm(false);
    setEditingLabTestIndex(null);
  };

  const openEditLabTestDraft = (index: number) => {
    const test = selectedLabTests[index];
    if (!test) return;
    setEditingLabTestIndex(index);
    setLabTestInputName(test.test_name);
    setShowLabTestForm(true);
  };

  const cancelLabTestForm = () => {
    setShowLabTestForm(false);
    setLabTestInputName("");
    setEditingLabTestIndex(null);
  };

  const removeLabTestDraft = (index: number) => {
    setSelectedLabTests((prev) => prev.filter((_, i) => i !== index));
    if (editingLabTestIndex === index) {
      cancelLabTestForm();
    } else if (
      editingLabTestIndex !== null &&
      editingLabTestIndex > index
    ) {
      setEditingLabTestIndex(editingLabTestIndex - 1);
    }
  };

  const getLabTestsForPrescriptionSave = () => {
    const tests = [...selectedLabTests];
    const test_name = labTestInputName.trim();
    const test_type = "General";

    if (test_name) {
      const duplicateIndex = tests.findIndex(
        (test) => test.test_name.toLowerCase() === test_name.toLowerCase(),
      );

      if (editingLabTestIndex !== null) {
        if (tests[editingLabTestIndex]) {
          tests[editingLabTestIndex] = {
            ...tests[editingLabTestIndex],
            test_name,
            test_type: tests[editingLabTestIndex].test_type || test_type,
          };
        } else if (duplicateIndex === -1) {
          tests.push({ test_name, test_type });
        }
      } else if (duplicateIndex === -1) {
        tests.push({ test_name, test_type });
      }
    }

    return tests;
  };

  const removeMedicineItem = (index: number) => {
    setPrescriptionData((prev) => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index),
    }));
    setEditingMedicineRow((prev) => {
      if (prev === null) return null;
      if (prev === index) return null;
      return prev > index ? prev - 1 : prev;
    });
    toast({ title: "Success", description: "Medicine item removed" });
  };

  const addMedicineRow = () => {
    setPrescriptionData((prev) => {
      const nextItems = [
        {
          medicine_id: "",
          medicine_name: "",
          dosage: "",
          frequency: "",
          duration: "",
          quantity: 0,
          instruction: "",
        },
        ...prev.items,
      ];
      setEditingMedicineRow(0);
      return { ...prev, items: nextItems };
    });
  };

  const updateMedicineItemField = (
    index: number,
    key: keyof MedicineItem,
    value: string | number,
  ) => {
    setPrescriptionData((prev) => ({
      ...prev,
      items: prev.items.map((item, i) =>
        i === index ? { ...item, [key]: value } : item,
      ),
    }));
  };

  const getMedicineSuggestions = (query: string) => {
    const q = query.trim().toLowerCase();
    const seen = new Set<string>();
    return medicineCatalog
      .filter((medicine) => !q || medicine.name.toLowerCase().includes(q))
      .filter((medicine) => {
        const key = `${medicine.name.toLowerCase()}|${(medicine.form || "").toLowerCase()}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .sort((a, b) => {
        const aStarts = a.name.toLowerCase().startsWith(q);
        const bStarts = b.name.toLowerCase().startsWith(q);
        return Number(bStarts) - Number(aStarts) || a.name.localeCompare(b.name);
      })
      .slice(0, 20);
  };

  const extractPositiveInt = (value?: string | number | null) => {
    if (typeof value === "number") {
      return Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
    }
    const match = String(value || "").match(/\d+/);
    if (!match) return 0;
    const parsed = parseInt(match[0], 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  };

  const computeAutoQty = (
    frequency?: string | number | null,
    duration?: string | number | null,
  ) => {
    const f = extractPositiveInt(frequency);
    const d = extractPositiveInt(duration);
    return f > 0 && d > 0 ? f * d : 0;
  };

  const fetchPrescriptionByAppointment = async (appointmentId: string) => {
    try {
      setPrescriptionLoading(true);
      const response = await fetch(
        `${API_ROOT}/prescriptions?appointment_id=${appointmentId}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      const result = await response.json();
      if (!response.ok || !result.success) {
        toast({
          title: "Not Found",
          description: "No prescription found for this appointment.",
        });
        return;
      }
      const listRows = Array.isArray(result?.data?.data)
        ? result.data.data
        : Array.isArray(result?.data)
          ? result.data
          : [];
      const listData =
        listRows.find(
          (row: { appointment_id?: unknown }) =>
            String(row?.appointment_id) === String(appointmentId),
        ) ||
        listRows[0] ||
        null;
      const prescriptionId = listData?.id ? String(listData.id) : "";
      if (!prescriptionId) {
        toast({
          title: "Not Found",
          description: "No prescription found for this appointment.",
        });
        return;
      }
      const detailResponse = await fetch(
        `${API_ROOT}/prescriptions/${prescriptionId}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      const detailResult = await detailResponse.json();
      if (!detailResponse.ok || !detailResult.success)
        throw new Error("Failed to load prescription details");
      const data =
        detailResult?.data?.prescription || detailResult?.data || listData;
      const appointment = appointments.find((a) => a.id === appointmentId);
      const labTests: LabTestDraft[] = Array.isArray(data?.tests)
        ? data.tests
            .map(
              (test: {
                id?: unknown;
                test_name?: unknown;
                test_type?: unknown;
              }) => ({
                id: String(test.id ?? ""),
                test_name: String(test.test_name ?? "").trim(),
                test_type: String(test.test_type ?? "General").trim() || "General",
              }),
            )
            .filter((test: LabTestDraft) => Boolean(test.test_name))
        : [];
      setSelectedAppointmentId(appointmentId);
      setEditingPrescriptionId(prescriptionId);
      setPrescriptionData({
        clinic_id: data.clinic_id || parseInt(effectiveClinicId) || 1,
        appointment_id: String(data.appointment_id || appointmentId),
        patient_id: data.patient_id || appointment?.patient_id || "",
        doctor_id: data.doctor_id || appointment?.doctor_id || "",
        symptoms: data.symptoms || "",
        diagnosis: data.diagnosis || "",
        advice: data.advice || "",
        follow_up_days: data.follow_up_days ?? null,
        items: Array.isArray(data.items) ? data.items : [],
      });
      setSelectedLabTests(labTests);
      setMedicineInput({
        medicine_id: "",
        medicine_name: "",
        dosage: "",
        frequency: "",
        duration: "",
        quantity: 1,
        instruction: "",
      });
      setShowMedicineForm(false);
      setEditingMedicineIndex(null);
      setPrescriptionModalOpen(true);
      toast({ title: "Success", description: "Prescription loaded." });
    } catch (error) {
      console.error("Prescription fetch error:", error);
      toast({
        title: "Error",
        description: "Failed to fetch prescription",
        variant: "destructive",
      });
    } finally {
      setPrescriptionLoading(false);
    }
  };

  const submitPrescription = async () => {
    if (!prescriptionData.appointment_id) {
      toast({
        title: "Missing Fields",
        description: "Appointment ID is required.",
        variant: "destructive",
      });
      return;
    }
    try {
      setPrescriptionLoading(true);
      const isUpdate = Boolean(editingPrescriptionId);
      const url = isUpdate
        ? `${API_ROOT}/prescriptions/${editingPrescriptionId}`
        : `${API_ROOT}/prescriptions`;
      const method = isUpdate ? "PUT" : "POST";
      const labTestsForSave = getLabTestsForPrescriptionSave();
      const prescriptionPayload: Prescription = {
        ...prescriptionData,
        tests: labTestsForSave
          .filter((test) => test.test_name.trim())
          .map((test) => ({
            ...(test.id && /^\d+$/.test(test.id) ? { id: test.id } : {}),
            test_name: test.test_name.trim(),
            test_type:
              test.test_type && test.test_type !== "None"
                ? test.test_type
                : "General",
            urgency: "routine",
            price: 0,
          })),
      };
      const response = await fetch(url, {
        method,
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(prescriptionPayload),
      });
      const result = await response.json();
      if (!response.ok || !result.success)
        throw new Error(result.message || "Failed to save prescription");

      const appointmentIdToComplete =
        prescriptionData.appointment_id || selectedAppointmentId;

      const authToken =
        token ||
        sessionStorage.getItem("token") ||
        localStorage.getItem("token") ||
        sessionStorage.getItem("auth_token") ||
        localStorage.getItem("auth_token");

      if (patientPhotoFile && appointmentIdToComplete) {
        try {
          const photoFormData = new FormData();
          photoFormData.append("patient_photo", patientPhotoFile);
          const photoRes = await fetch(
            `${API_ROOT}/appointments/${appointmentIdToComplete}/photo`,
            {
              method: "POST",
              headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
              body: photoFormData,
            },
          );
          const photoResult = await photoRes.json().catch(() => ({}));
          if (!photoRes.ok || !photoResult?.success) {
            console.error("Photo upload error:", photoResult);
          } else {
            toast({
              title: "Success",
              description: "Patient photo uploaded successfully",
            });
          }
        } catch (photoErr) {
          console.error("Failed to upload patient photo for appointment:", photoErr);
        } finally {
          setPatientPhotoFile(null);
        }
      }

      if (
        appointmentIdToComplete &&
        opdConsultationAccess.canView &&
        (opdConsultationAccess.canAdd || opdConsultationAccess.canEdit)
      ) {
        const hasVitals = Object.values(inlineVitals).some(
          (val) => val !== undefined && val !== null && String(val).trim() !== "",
        );
        const hasClinical = Object.values(inlineClinical).some(
          (val) => val !== undefined && val !== null && String(val).trim() !== "",
        );
        if (hasVitals || hasClinical) {
          try {
            const followUpDate =
              prescriptionData.follow_up_days !== null &&
              prescriptionData.follow_up_days !== undefined &&
              Number.isFinite(Number(prescriptionData.follow_up_days))
                ? new Date(
                    Date.now() + Number(prescriptionData.follow_up_days) * 86400000,
                  )
                    .toISOString()
                    .slice(0, 10)
                : null;
            await opdConsultationService.saveConsultation(appointmentIdToComplete, {
              chief_complaints: prescriptionData.symptoms || "",
              diagnosis: prescriptionData.diagnosis || "",
              medical_history_notes: inlineClinical.medical_history_notes || "",
              clinical_examination: inlineClinical.clinical_examination || "",
              treatment_plan:
                inlineClinical.treatment_plan || prescriptionData.advice || "",
              doctor_notes: inlineClinical.doctor_notes || "",
              follow_up_date: followUpDate,
              follow_up_advice: inlineClinical.follow_up_advice || "",
              status: "completed",
              vitals: hasVitals ? inlineVitals : undefined,
            });
          } catch (consultErr) {
            console.warn("Inline vitals/consultation save warning:", consultErr);
          }
        }
      }

      if (appointmentIdToComplete) {
        try {
          const statusResponse = await fetch(
            `${API_ROOT}/appointments/${appointmentIdToComplete}/status`,
            {
              method: "PATCH",
              headers: {
                Authorization: `Bearer ${authToken}`,
                "Content-Type": "application/json",
              },
              body: JSON.stringify({ status: "complete" }),
            },
          );

          const statusResult = await statusResponse.json().catch(() => ({}));

          if (statusResponse.ok && statusResult.success) {
            toast({
              title: "Success",
              description: "Appointment marked completed",
            });
          }
        } catch (error) {
          console.error("Failed to update appointment status:", error);
        }
      }

      await fetchAppointments();

      toast({
        title: "Success",
        description: isUpdate
          ? "Prescription updated"
          : labTestsForSave.length > 0
            ? "Prescription added and lab tests ordered"
            : "Prescription added",
      });
      setPrescriptionModalOpen(false);
      resetPrescriptionForm();
    } catch (error) {
      console.error("Prescription save error:", error);
      toast({
        title: "Error",
        description: (error as Error).message || "Failed to save prescription",
        variant: "destructive",
      });
    } finally {
      setPrescriptionLoading(false);
    }
  };

  const deletePrescriptionByAppointment = async (appointmentId: string) => {
    if (!window.confirm("Are you sure you want to delete this prescription?"))
      return;
    try {
      setPrescriptionLoading(true);
      const byAppt = await fetch(
        `${API_ROOT}/prescriptions?appointment_id=${appointmentId}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      const result = await byAppt.json();
      if (!byAppt.ok || !result.success)
        throw new Error("Prescription not found");
      const data = Array.isArray(result.data) ? result.data[0] : result.data;
      if (!data?.id) throw new Error("Prescription ID not found");
      const delResponse = await fetch(`${API_ROOT}/prescriptions/${data.id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      const delResult = await delResponse.json();
      if (!delResponse.ok || !delResult.success)
        throw new Error(delResult.message || "Delete failed");
      toast({ title: "Success", description: "Prescription deleted" });
      fetchAppointments();
    } catch (error) {
      toast({
        title: "Error",
        description:
          (error as Error).message || "Failed to delete prescription",
        variant: "destructive",
      });
    } finally {
      setPrescriptionLoading(false);
    }
  };

  const printPrescription = async (prescriptionId: string) => {
    try {
      setPrescriptionLoading(true);
      const response = await fetch(
        `${API_ROOT}/prescriptions/${prescriptionId}/pdf`,
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      const contentType = response.headers.get("content-type") || "";
      if (!response.ok || !contentType.includes("application/pdf")) {
        let message = "Failed to print prescription";
        try {
          const err = await response.json();
          if (err?.message) message = err.message;
        } catch {
          // ignore parse error and keep default message
        }
        throw new Error(message);
      }
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const printWindow = window.open(url, "_blank");
      if (!printWindow) {
        window.URL.revokeObjectURL(url);
        throw new Error("Please allow popups to print prescription");
      }
      printWindow.onload = () => {
        printWindow.focus();
        printWindow.print();
      };
      setTimeout(() => window.URL.revokeObjectURL(url), 10000);
      toast({
        title: "Success",
        description: "Prescription printed successfully",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: (error as Error).message || "Failed to print prescription",
        variant: "destructive",
      });
    } finally {
      setPrescriptionLoading(false);
    }
  };

  const downloadPrescriptionPDF = async (prescriptionId: string) => {
    try {
      setPrescriptionLoading(true);
      const response = await fetch(
        `${API_ROOT}/prescriptions/${prescriptionId}/pdf`,
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      const contentType = response.headers.get("content-type") || "";
      if (!response.ok || !contentType.includes("application/pdf")) {
        let message = "Failed to download PDF";
        try {
          const err = await response.json();
          if (err?.message) message = err.message;
        } catch {
          // ignore parse error and keep default message
        }
        throw new Error(message);
      }
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `prescription-${prescriptionId}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      toast({ title: "Success", description: "PDF downloaded successfully" });
    } catch (error) {
      toast({
        title: "Error",
        description: (error as Error).message || "Failed to download PDF",
        variant: "destructive",
      });
    } finally {
      setPrescriptionLoading(false);
    }
  };

  const sharePrescriptionOnWhatsApp = (
    prescriptionId: string,
    appointment: Appointment,
  ) => {
    const patient = patients.find(
      (p) => String(p.id) === String(appointment.patient_id || ""),
    );
    const rawPhone = String(patient?.phone || "").replace(/\D/g, "");
    if (!rawPhone) {
      toast({
        title: "Phone missing",
        description: "Patient phone number not found.",
        variant: "destructive",
      });
      return;
    }

    const message =
      `Hello ${cleanDisplayName(appointment.patient_name) || "Patient"}, ` +
      `your prescription (#${prescriptionId}) is ready at ${effectiveClinicId ? "clinic" : "our clinic"}.`;
    const waUrl = `https://wa.me/${rawPhone}?text=${encodeURIComponent(message)}`;
    window.open(waUrl, "_blank", "noopener,noreferrer");
  };

  const sharePrescriptionByEmail = (
    prescriptionId: string,
    appointment: Appointment,
  ) => {
    const patient = patients.find(
      (p) => String(p.id) === String(appointment.patient_id || ""),
    );
    const email = String(patient?.email || "").trim();
    if (!email) {
      toast({
        title: "Email missing",
        description: "Patient email not found.",
        variant: "destructive",
      });
      return;
    }

    const subject = `Prescription #${prescriptionId}`;
    const body =
      `Hello ${cleanDisplayName(appointment.patient_name) || "Patient"},%0D%0A%0D%0A` +
      `Your prescription (ID: ${prescriptionId}) has been prepared.%0D%0A` +
      `Please contact the clinic for details.%0D%0A%0D%0ARegards`;
    const mailto = `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subject)}&body=${body}`;
    window.location.href = mailto;
  };

  // ============ TREATMENT BILL FUNCTIONS ============

  /** Recalculate totals whenever a bill item field changes */
  const recalcBillItem = (item: BillItem): BillItem => {
    const base = item.quantity * item.unit_price;
    const discounted = base - (base * item.discount_pct) / 100;
    const total_price = discounted + (discounted * item.tax_pct) / 100;
    return { ...item, total_price: Math.round(total_price * 100) / 100 };
  };

  const recalcBillTotals = (
    items: BillItem[],
    discount_amount: number,
    tax_amount: number,
  ) => {
    const subtotal = items.reduce((sum, i) => sum + i.total_price, 0);
    const total_amount = Math.max(0, subtotal - discount_amount + tax_amount);
    return {
      subtotal: Math.round(subtotal * 100) / 100,
      total_amount: Math.round(total_amount * 100) / 100,
    };
  };

  const handleBillItemChange = (
    field: keyof BillItem,
    value: string | number,
  ) => {
    setBillItemInput((prev) => {
      const updated = recalcBillItem({ ...prev, [field]: value });
      return updated;
    });
  };

  const addBillItem = () => {
    if (!billItemInput.service_name.trim()) {
      toast({
        title: "Missing Fields",
        description: "Service name is required",
        variant: "destructive",
      });
      return;
    }
    const newItem = recalcBillItem(billItemInput);
    setBillData((prev) => {
      const items = [...prev.items, newItem];
      const { subtotal, total_amount } = recalcBillTotals(
        items,
        prev.discount_amount,
        prev.tax_amount,
      );
      return { ...prev, items, subtotal, total_amount };
    });
    setBillItemInput({
      service_name: "",
      service_code: "",
      quantity: 1,
      unit_price: 0,
      discount_pct: 0,
      tax_pct: 0,
      total_price: 0,
    });
    toast({ title: "Success", description: "Service item added" });
  };

  const removeBillItem = (index: number) => {
    setBillData((prev) => {
      const items = prev.items.filter((_, i) => i !== index);
      const { subtotal, total_amount } = recalcBillTotals(
        items,
        prev.discount_amount,
        prev.tax_amount,
      );
      return { ...prev, items, subtotal, total_amount };
    });
  };

  /** Fetch existing bill for an appointment (if any) */
  const fetchExistingBill = async (appointmentId: string) => {
    try {
      const response = await fetch(
        `${API_ROOT}/treatment-bills?appointment_id=${appointmentId}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      if (!response.ok) return null;
      const result = await response.json();
      if (!result.success) return null;
      const rows = Array.isArray(result?.data?.data)
        ? result.data.data
        : Array.isArray(result?.data)
          ? result.data
          : result?.data
            ? [result.data]
            : [];
      return (
        rows.find(
          (b: { appointment_id?: unknown }) =>
            String(b?.appointment_id) === String(appointmentId),
        ) ||
        rows[0] ||
        null
      );
    } catch {
      return null;
    }
  };

  const openBillModal = async (appointmentId: string) => {
    const appointment = appointments.find((a) => a.id === appointmentId);
    if (!appointment) {
      toast({
        title: "Error",
        description: "Appointment not found",
        variant: "destructive",
      });
      return;
    }

    setBillLoading(true);
    setBillAppointmentId(appointmentId);

    // Try to load existing bill
    const existing = await fetchExistingBill(appointmentId);

    if (existing && existing.id) {
      setExistingBillId(String(existing.id));
      setBillData({
        clinic_id: existing.clinic_id || parseInt(effectiveClinicId) || 1,
        patient_id: existing.patient_id || appointment.patient_id || "",
        appointment_id: String(existing.appointment_id || appointmentId),
        accountant_id: existing.accountant_id || "",
        subtotal: existing.subtotal || 0,
        discount_amount: existing.discount_amount || 0,
        tax_amount: existing.tax_amount || 0,
        total_amount: existing.total_amount || 0,
        paid_amount: existing.paid_amount || 0,
        payment_method: existing.payment_method || "cash",
        status: existing.status || "pending",
        description: existing.description || "",
        items: Array.isArray(existing.items) ? existing.items : [],
      });
    } else {
      setExistingBillId(null);
      setBillData({
        clinic_id: parseInt(effectiveClinicId) || 1,
        patient_id: appointment.patient_id || "",
        appointment_id: appointmentId,
        accountant_id: "",
        subtotal: 0,
        discount_amount: 0,
        tax_amount: 0,
        total_amount: 0,
        paid_amount: 0,
        payment_method: "cash",
        status: "pending",
        description: "",
        items: [],
      });
    }

    setBillItemInput({
      service_name: "",
      service_code: "",
      quantity: 1,
      unit_price: 0,
      discount_pct: 0,
      tax_pct: 0,
      total_price: 0,
    });
    setBillLoading(false);
    setBillModalOpen(true);
  };

  const submitBill = async () => {
    if (billData.items.length === 0) {
      toast({
        title: "Missing Items",
        description: "Please add at least one service item.",
        variant: "destructive",
      });
      return;
    }

    try {
      setBillLoading(true);
      const isUpdate = Boolean(existingBillId);

      if (isUpdate) {
        // PUT — only send allowed fields per backend
        const updatePayload = {
          discount_amount: billData.discount_amount,
          tax_amount: billData.tax_amount,
          paid_amount: billData.paid_amount,
          payment_method: billData.payment_method,
          status: billData.status,
          description: billData.description,
        };

        const response = await fetch(
          `${API_ROOT}/treatment-bills/${existingBillId}`,
          {
            method: "PUT",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify(updatePayload),
          },
        );
        const result = await response.json();
        if (!response.ok || !result.success)
          throw new Error(result.message || "Failed to update bill");
        toast({ title: "Success", description: "Treatment bill updated" });
      } else {
        // POST — full bill with items
        const response = await fetch(`${API_ROOT}/treatment-bills`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(billData),
        });
        const result = await response.json();
        if (!response.ok || !result.success)
          throw new Error(result.message || "Failed to create bill");
        toast({ title: "Success", description: "Treatment bill created" });
      }

      setBillModalOpen(false);
      setExistingBillId(null);
    } catch (error) {
      console.error("Bill save error:", error);
      toast({
        title: "Error",
        description: (error as Error).message || "Failed to save bill",
        variant: "destructive",
      });
    } finally {
      setBillLoading(false);
    }
  };

  const selectedAppointment = appointments.find(
    (appointment) => appointment.id === selectedAppointmentId,
  );
  const billAppointment = appointments.find((a) => a.id === billAppointmentId);

  // Calculate pagination display values
  const totalPages = Math.ceil(pagination.total / pagination.limit);
  const startItem = (pagination.page - 1) * pagination.limit + 1;
  const endItem = Math.min(startItem + pagination.limit - 1, pagination.total);
  const appointmentDateRangeLabel =
    !appointmentFilterDate && (appointmentDateFrom || appointmentDateTo)
      ? appointmentDateFrom && appointmentDateTo
        ? `${formatDisplayDate(appointmentDateFrom)} - ${formatDisplayDate(appointmentDateTo)}`
        : appointmentDateFrom
          ? `From ${formatDisplayDate(appointmentDateFrom)}`
          : `Up to ${formatDisplayDate(appointmentDateTo)}`
      : "";
  const [referDialogOpen, setReferDialogOpen] = React.useState(false);
  const [referTarget, setReferTarget] = React.useState<ReferPatientTarget | null>(null);
  const [attachDocOpen, setAttachDocOpen] = React.useState(false);
  const [attachDocTarget, setAttachDocTarget] = React.useState<{
    patientId: number | string;
    patientName: string;
    appointmentId: number | string;
    clinicName?: string;
    doctorName?: string;
    date?: string;
  } | null>(null);

  const [viewDocsOpen, setViewDocsOpen] = useState(false);
  const [docsRefreshKey, setDocsRefreshKey] = useState(0);
  const [viewDocsTarget, setViewDocsTarget] = useState<{
    patientId: string | number;
    patientName: string;
    appointmentId: string | number;
    clinicName?: string;
    doctorName?: string;
    date?: string;
  } | null>(null);
  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const [rescheduleTarget, setRescheduleTarget] = useState<RescheduleTarget | null>(null);

  const openReschedule = (appointment: Appointment) => {
    setRescheduleTarget({
      id: appointment.id,
      clinic_id: appointment.clinic_id,
      doctor_id: appointment.doctor_id,
      patient_name: cleanDisplayName(appointment.patient_name) || "Patient",
      doctor_name: cleanDisplayName(appointment.doctor_name) || "Doctor",
      appointment_date: appointment.appointment_date,
      appointment_time: appointment.appointment_time,
      consultation_mode: appointment.consultation_mode,
    });
    setRescheduleOpen(true);
  };

  const handleCheckIn = async (appointment: Appointment) => {
    try {
      const res = await opdQueueService.checkIn(appointment.id);
      toast({
        title: `Checked In — Token ${res.token_label}`,
        description: `${cleanDisplayName(appointment.patient_name) || "Patient"} added to OPD waiting queue.`,
      });
      void fetchAppointments();
    } catch (err) {
      toast({
        title: "Check-in failed",
        description: err instanceof Error ? err.message : "Unable to check in",
        variant: "destructive",
      });
    }
  };

  const openConsultation = (appointment: Appointment) => {
    setConsultApptId(String(appointment.id));
    setConsultOpen(true);
  };

  const openViewDocuments = (appointment: Appointment) => {
    if (!appointment.patient_id) {
      toast({
        title: "Patient missing",
        description: "Unable to find patient ID for this appointment.",
        variant: "destructive",
      });
      return;
    }
    setViewDocsTarget({
      patientId: appointment.patient_id,
      patientName: cleanDisplayName(appointment.patient_name) || "Patient",
      appointmentId: appointment.id,
      clinicName: appointment.clinic_name || "",
      doctorName: appointment.doctor_name ? `Dr. ${String(appointment.doctor_name).replace(/^dr\.?\s*/i, "")}` : "",
      date: appointment.appointment_date ? String(appointment.appointment_date).slice(0, 10) : "",
    });
    setDocsRefreshKey((k) => k + 1);
    setViewDocsOpen(true);
  };

  const openAttachDocument = (appointment: Appointment) => {
    if (!appointment.patient_id) {
      toast({
        title: "Patient missing",
        description: "Unable to find patient ID for this appointment.",
        variant: "destructive",
      });
      return;
    }
    setAttachDocTarget({
      patientId: appointment.patient_id,
      patientName: cleanDisplayName(appointment.patient_name) || "Patient",
      appointmentId: appointment.id,
      clinicName: appointment.clinic_name || "",
      doctorName: appointment.doctor_name ? `Dr. ${String(appointment.doctor_name).replace(/^dr\.?\s*/i, "")}` : "",
      date: appointment.appointment_date ? String(appointment.appointment_date).slice(0, 10) : "",
    });
    setAttachDocOpen(true);
  };

  const openReferWithPrescription = (prescriptionId: string, appointment: Appointment) => {
    const targetPatientId = appointment.patient_id;
    if (!targetPatientId) {
      toast({
        title: "Patient missing",
        description: "Unable to find patient ID for this appointment.",
        variant: "destructive",
      });
      return;
    }
    setReferTarget({
      id: targetPatientId,
      name: cleanDisplayName(appointment.patient_name) || "Patient",
      appointmentId: appointment.id,
      prescriptionId,
    });
    setReferDialogOpen(true);
  };

  const handleAppointmentFilterDateChange = (value: Date | undefined) => {
    setAppointmentFilterDate(value);
    setAppointmentDateFrom("");
    setAppointmentDateTo("");
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <AppointmentsSection appointmentAccess={appointmentAccess} prescriptionAccess={prescriptionAccess} documentAccess={documentAccess} referralAccess={referralAccess} clinicOptions={clinicOptions} appointmentClinicFilter={appointmentClinicFilter} setAppointmentClinicFilter={handleAppointmentClinicFilterChange} selectedClinicId={selectedClinicId} setSelectedClinicId={setSelectedClinicId} currentRole={currentRole} fetchAppointments={fetchAppointments} appointmentsLoading={appointmentsLoading} visibleColumns={visibleColumns} toggleColumnVisibility={toggleColumnVisibility} appointmentSearch={appointmentSearch} setAppointmentSearch={setAppointmentSearch} appointmentStatusFilter={appointmentStatusFilter} setAppointmentStatusFilter={setAppointmentStatusFilter} appointmentDoctorFilter={appointmentDoctorFilter} setAppointmentDoctorFilter={setAppointmentDoctorFilter} doctors={doctors} appointmentFilterDate={appointmentFilterDate} appointmentDateRangeLabel={appointmentDateRangeLabel} setAppointmentFilterDate={handleAppointmentFilterDateChange} appointments={appointments} prescriptionByAppointment={prescriptionByAppointment} canManageAppointmentActions={canManageAppointmentActions} markAppointmentCompleted={markAppointmentCompleted} cancelAppointment={cancelAppointment} openAddPrescription={openAddPrescription} openAppointmentCall={openAppointmentCall} fetchPrescriptionByAppointment={fetchPrescriptionByAppointment} printPrescription={printPrescription} downloadPrescriptionPDF={downloadPrescriptionPDF} sharePrescriptionOnWhatsApp={sharePrescriptionOnWhatsApp} sharePrescriptionByEmail={sharePrescriptionByEmail} openReferWithPrescription={openReferWithPrescription} openAttachDocument={openAttachDocument} openViewDocuments={openViewDocuments} openReschedule={openReschedule} handleCheckIn={handleCheckIn} opdQueueAccess={opdQueueAccess} openConsultation={openConsultation} opdConsultationAccess={opdConsultationAccess} pagination={pagination} pageSize={pageSize} handlePageSizeChange={handlePageSizeChange} handlePageChange={handlePageChange} totalPages={totalPages} startItem={startItem} endItem={endItem} />

        <PrescriptionDialog prescriptionModalOpen={prescriptionModalOpen} setPrescriptionModalOpen={setPrescriptionModalOpen} editingPrescriptionId={editingPrescriptionId} selectedAppointment={selectedAppointment} prescriptionData={prescriptionData} setPrescriptionData={setPrescriptionData} addMedicineRow={addMedicineRow} editingMedicineRow={editingMedicineRow} setEditingMedicineRow={setEditingMedicineRow} removeMedicineItem={removeMedicineItem} medicineSuggestRow={medicineSuggestRow} setMedicineSuggestRow={setMedicineSuggestRow} updateMedicineItemField={updateMedicineItemField} medicineCatalog={medicineCatalog} getMedicineSuggestions={getMedicineSuggestions} computeAutoQty={computeAutoQty} selectedLabTests={selectedLabTests} showLabTestForm={showLabTestForm} setShowLabTestForm={setShowLabTestForm} editingLabTestIndex={editingLabTestIndex} labTestInputName={labTestInputName} setLabTestInputName={setLabTestInputName} filteredLabTestCatalog={filteredLabTestCatalog} cancelLabTestForm={cancelLabTestForm} addLabTestDraft={addLabTestDraft} openEditLabTestDraft={openEditLabTestDraft} removeLabTestDraft={removeLabTestDraft} submitPrescription={submitPrescription} prescriptionLoading={prescriptionLoading} patientPhotoFile={patientPhotoFile} setPatientPhotoFile={setPatientPhotoFile} clinicalSlot={opdConsultationAccess.canView ? (<InlineVitalsAndClinicalPanel vitals={inlineVitals} onVitalsChange={setInlineVitals} clinical={inlineClinical} onClinicalChange={setInlineClinical} recordedByName={inlineVitalsRecordedBy} canEditVitals={opdConsultationAccess.canAdd || opdConsultationAccess.canEdit} canEditClinical={opdConsultationAccess.canAdd || opdConsultationAccess.canEdit} />) : null} />
        <BillingDialog billModalOpen={billModalOpen} setBillModalOpen={setBillModalOpen} existingBillId={existingBillId} billAppointment={billAppointment} billLoading={billLoading} billData={billData} setBillData={setBillData} billItemInput={billItemInput} handleBillItemChange={handleBillItemChange} addBillItem={addBillItem} removeBillItem={removeBillItem} recalcBillTotals={recalcBillTotals} submitBill={submitBill} />
        <ReferPatientDialog open={referDialogOpen} onOpenChange={setReferDialogOpen} patient={referTarget} />
        <RescheduleAppointmentDialog
          open={rescheduleOpen}
          onOpenChange={setRescheduleOpen}
          appointment={rescheduleTarget}
          onRescheduled={() => void fetchAppointments()}
        />
        <OpdConsultationDialog
          open={consultOpen}
          onOpenChange={setConsultOpen}
          appointmentId={consultApptId}
          onSaved={() => void fetchAppointments()}
          onOpenPrescription={(apptId, prefill) => {
            const existingRxId = prescriptionByAppointment[apptId];
            if (existingRxId) {
              void fetchPrescriptionByAppointment(apptId);
            } else {
              void openAddPrescription(apptId, prefill);
            }
          }}
          onOpenDocuments={(appt) => {
            setViewDocsTarget({
              patientId: String(appt.patient_id),
              patientName: cleanDisplayName(appt.patient_name) || "Patient",
              appointmentId: String(appt.id),
              clinicName: appt.clinic_name || "",
              doctorName: appt.doctor_name
                ? `Dr. ${String(appt.doctor_name).replace(/^dr\.?\s*/i, "")}`
                : "",
              date: appt.appointment_date
                ? String(appt.appointment_date).slice(0, 10)
                : "",
            });
            setDocsRefreshKey((k) => k + 1);
            setViewDocsOpen(true);
          }}
        />
        <UploadPatientDocumentDialog
          open={attachDocOpen}
          onOpenChange={setAttachDocOpen}
          patientId={attachDocTarget?.patientId ?? null}
          patientName={attachDocTarget?.patientName}
          defaultAppointmentId={attachDocTarget?.appointmentId ?? null}
          defaultCategory="prescription"
          defaultClinicName={attachDocTarget?.clinicName}
          defaultDoctorName={attachDocTarget?.doctorName}
          defaultDate={attachDocTarget?.date}
          onUploaded={() => {
            if (attachDocTarget) {
              setViewDocsTarget(attachDocTarget);
              setDocsRefreshKey((k) => k + 1);
              setViewDocsOpen(true);
            }
          }}
        />
        <Dialog open={viewDocsOpen} onOpenChange={setViewDocsOpen}>
          <DialogContent className="flex max-h-[88dvh] w-[calc(100vw-1.5rem)] max-w-4xl flex-col gap-0 overflow-hidden rounded-2xl p-0 [&>button]:right-4 [&>button]:top-4 [&>button]:text-white [&>button]:opacity-100">
            <DialogHeader className="shrink-0 bg-slate-950 px-5 py-4 text-white">
              <DialogTitle className="text-base font-bold text-white sm:text-lg">
                Appointment Documents — {viewDocsTarget?.patientName || "Patient"}
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-300">
                {[viewDocsTarget?.date, viewDocsTarget?.doctorName, viewDocsTarget?.clinicName]
                  .filter(Boolean)
                  .join(" · ") || "Uploaded paper prescriptions & reports for this appointment"}
              </DialogDescription>
            </DialogHeader>
            <div className="min-h-0 flex-1 overflow-y-auto bg-slate-50 p-4 sm:p-6">
              {viewDocsTarget ? (
                <PatientDocumentsCard
                  patientId={viewDocsTarget.patientId}
                  patientName={viewDocsTarget.patientName}
                  appointmentId={viewDocsTarget.appointmentId}
                  defaultClinicName={viewDocsTarget.clinicName}
                  defaultDoctorName={viewDocsTarget.doctorName}
                  defaultDate={viewDocsTarget.date}
                  defaultCategory="prescription"
                  refreshKey={docsRefreshKey}
                  title="Uploaded Documents"
                  compact
                />
              ) : null}
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
