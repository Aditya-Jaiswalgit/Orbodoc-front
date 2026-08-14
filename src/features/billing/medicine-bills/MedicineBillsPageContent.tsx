import { API_ROOT } from "@/config/api";
import {
  useState,
  useEffect,
  useCallback,
  useRef,
  type ChangeEvent,
} from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { useSearchParams } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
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
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Receipt,
  Plus,
  Search,
  Eye,
  Printer,
  XCircle,
  Loader2,
  Edit,
  Download,
  AlertCircle,
  User,
  UserCog,
  MoreVertical,
  CreditCard,
  FileText,
  Pill,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { format } from "date-fns";
import { useObjectPermission } from "@/features/permissions/useObjectPermission";
import { MedicineBillPrint } from "@/pages/billing/MedicineBillPrint";
import { BillingColumnSelector } from "@/features/billing/components/BillingColumnSelector";
import { ListPagination } from "@/components/ui/list-pagination";
import { useClientPagination } from "@/hooks/useClientPagination";
import { DEFAULT_PAGE_SIZE } from "@/config/pagination";
import { useClinicBranding } from "@/components/layout/sidebar/useClinicBranding";
import {
  blobToDataUrl,
  printWindowWhenImagesReady,
} from "@/features/billing/utils/invoiceImage";

interface MedicineBillItem {
  medicine_id: number;
  medicine_name?: string;
  name?: string;
  quantity: number;
  unit_price: number;
  discount_pct: number;
  tax_pct: number;
  total_price: number;
}

interface MedicineBill {
  id: string | number;
  bill_number?: string;
  clinic_id: number;
  patient_id: number;
  pharmacist_id: number;
  prescription_id?: number;
  subtotal: number;
  discount_amount: number;
  tax_amount: number;
  total_amount: number;
  paid_amount?: number;
  payment_method?: string;
  status: string;
  notes?: string;
  items?: MedicineBillItem[];
  created_at?: string;
  updated_at?: string;
  patient_name?: string;
  patient_code?: string;
  patient_phone?: string;
  pharmacist_name?: string;
  clinic_name?: string;
  clinic_address?: string;
  clinic_city?: string;
  clinic_state?: string;
  clinic_postal_code?: string;
  clinic_phone?: string;
  clinic_email?: string;
  clinic_logo_url?: string;
  medicines?: Array<{
    name: string;
    quantity: number;
    unit_price: number;
    discount_pct: number;
    tax_pct: number;
    total_price: number;
  }>;
}

interface Patient {
  id: number;
  full_name: string;
  name?: string; // For compatibility
  phone?: string;
  email?: string;
  code?: string;
}

interface Staff {
  id: number;
  full_name: string;
  name?: string; // For compatibility
  email: string;
  phone?: string;
  role?: string;
  role_id?: number;
  role_name?: string;
}

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

type MedicineBillDetailResponse = MedicineBill | { bill: MedicineBill };

interface BillFormErrors {
  patient_id?: string;
  total_amount?: string;
  subtotal?: string;
  paid_amount?: string;
  patient_search?: string;
  pharmacist_search?: string;
}

interface BillFormData {
  clinic_id: number;
  patient_id: string;
  patient_name: string;
  patient_phone: string;
  pharmacist_id: string;
  pharmacist_name: string;
  prescription_id: string;
  subtotal: string;
  discount_amount: string;
  tax_amount: string;
  total_amount: string;
  paid_amount: string;
  payment_method: string;
  status: string;
  items: MedicineBillItem[];
}

interface PrescriptionHistory {
  id: number;
  appointment_id?: string | number;
  appointment_date?: string;
  appointment_time?: string;
  created_at?: string;
  diagnosis?: string;
  advice?: string;
  items?: Array<{
    id: number;
    medicine_id?: number | null;
    medicine_name: string;
    dosage?: string;
    frequency?: string;
    duration?: string;
    quantity?: number;
    instruction?: string;
    unit_price?: number;
  }>;
}

interface Appointment {
  id: string | number;
  appointment_date?: string;
  appointment_time?: string;
  patient_id?: string | number;
  status?: string;
}

const formatAppointmentLabel = (appointment: Appointment) => {
  const dateTime = [
    appointment.appointment_date || "-",
    appointment.appointment_time,
  ]
    .filter(Boolean)
    .join(" ");

  return `${dateTime} | Appt ID: ${appointment.id}`;
};

const formatBillCurrency = (amount?: number | string) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(Number(amount || 0));

interface MedicineOption {
  id: number;
  name: string;
  unit_price: number;
}

// Column definitions
const columnDefinitions = [
  { key: "bill_number", label: "Bill Number", defaultVisible: true },
  { key: "patient_name", label: "Patient Name", defaultVisible: true },
  { key: "patient_phone", label: "Patient Phone", defaultVisible: true },
  { key: "patient_code", label: "Patient Code", defaultVisible: false },
  { key: "subtotal", label: "Subtotal", defaultVisible: false },
  { key: "tax_amount", label: "Tax", defaultVisible: false },
  { key: "total_amount", label: "Total Amount", defaultVisible: true },
  { key: "paid_amount", label: "Paid", defaultVisible: false },
  { key: "payment_method", label: "Payment Method", defaultVisible: false },
  { key: "status", label: "Status", defaultVisible: true },
  { key: "created_at", label: "Date", defaultVisible: false },
  { key: "pharmacist_name", label: "Pharmacist", defaultVisible: false },
  { key: "actions", label: "Actions", defaultVisible: true },
];

export default function MedicineBillsPage() {
  const [searchParams] = useSearchParams();
  const dashboardClinicId = String(searchParams.get("clinic_id") || "").trim();
  const dashboardBillDate = String(searchParams.get("date") || "").trim();
  const dashboardBillDateFrom = String(searchParams.get("date_from") || "").trim();
  const dashboardBillDateTo = String(searchParams.get("date_to") || "").trim();
  const {
    token,
    isLoading: authLoading,
    user,
    role,
    activeClinic,
    activeClinicId,
  } = useAuth();
  const billsPermission = useObjectPermission("Medicine Bills");
  const currentUser = (() => {
    try {
      return JSON.parse(sessionStorage.getItem("user") || "{}");
    } catch {
      return {};
    }
  })();
  const roleName = String(
    role ||
      user?.roleName ||
      user?.role_name ||
      currentUser?.roleName ||
      currentUser?.role_name ||
      sessionStorage.getItem("role") ||
      "",
  )
    .trim()
    .toLowerCase();
  const normalizedRoleName = roleName.replace(/[\s-]+/g, "_");
  const [clinicOptions, setClinicOptions] = useState<
    Array<{ id: string; name: string }>
  >([]);
  const [selectedClinicId, setSelectedClinicId] = useState<string>(
    String(
      dashboardClinicId ||
        currentUser?.activeClinicId ||
        currentUser?.clinicId ||
        currentUser?.clinic_id ||
        "",
    ).trim(),
  );

  // Column visibility state
  const [visibleColumns, setVisibleColumns] = useState<Set<string>>(() => {
    const defaultVisible = new Set<string>(
      columnDefinitions
        .filter((col) => col.defaultVisible)
        .map((col) => col.key),
    );
    return defaultVisible;
  });

  // State
  const [bills, setBills] = useState<MedicineBill[]>([]);
  const billPagination = useClientPagination(bills);
  const [loading, setLoading] = useState({
    bills: false,
    action: false,
    searchPatient: false,
    searchPharmacist: false,
  });
  const [patientFilter, setPatientFilter] = useState("");
  const [formErrors, setFormErrors] = useState<BillFormErrors>({});
  const patientInputRef = useRef<HTMLInputElement>(null);
  const totalAmountInputRef = useRef<HTMLInputElement>(null);
  const medicineInvoiceRef = useRef<HTMLDivElement>(null);

  // Search states
  const [patientSearchTerm, setPatientSearchTerm] = useState("");
  const [patientSearchResults, setPatientSearchResults] = useState<Patient[]>(
    [],
  );
  const [showPatientDropdown, setShowPatientDropdown] = useState(false);
  const [prescriptionHistory, setPrescriptionHistory] = useState<
    PrescriptionHistory[]
  >([]);
  const [prescriptionPage, setPrescriptionPage] = useState(1);
  const [prescriptionTotal, setPrescriptionTotal] = useState(0);
  const [prescriptionLoading, setPrescriptionLoading] = useState(false);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [appointmentSearchTerm, setAppointmentSearchTerm] = useState("");
  const [selectedAppointmentId, setSelectedAppointmentId] = useState("");
  const [showAppointmentDropdown, setShowAppointmentDropdown] = useState(false);
  const [autoFilledPrescriptionId, setAutoFilledPrescriptionId] = useState<
    number | null
  >(null);
  const [medicineSearchByRow, setMedicineSearchByRow] = useState<
    Record<number, string>
  >({});
  const [medicineSuggestionsByRow, setMedicineSuggestionsByRow] = useState<
    Record<number, MedicineOption[]>
  >({});
  const [showMedicineSuggestionsByRow, setShowMedicineSuggestionsByRow] =
    useState<Record<number, boolean>>({});

  const [pharmacistSearchTerm, setPharmacistSearchTerm] = useState("");
  const [pharmacistSearchResults, setPharmacistSearchResults] = useState<
    Staff[]
  >([]);
  const [showPharmacistDropdown, setShowPharmacistDropdown] = useState(false);

  // Dialog states
  const [isCreateBillDialogOpen, setIsCreateBillDialogOpen] = useState(false);
  const [isViewBillDialogOpen, setIsViewBillDialogOpen] = useState(false);
  const [isEditNotesDialogOpen, setIsEditNotesDialogOpen] = useState(false);
  const [isRecordPaymentDialogOpen, setIsRecordPaymentDialogOpen] =
    useState(false);
  const [viewedBill, setViewedBill] = useState<MedicineBill | null>(null);
  const [editingBill, setEditingBill] = useState<MedicineBill | null>(null);
  const [editingFormBillId, setEditingFormBillId] = useState<string | null>(
    null,
  );
  const [editedNotes, setEditedNotes] = useState("");
  const [editedDiscountAmount, setEditedDiscountAmount] = useState("0");
  const [editedTaxAmount, setEditedTaxAmount] = useState("0");
  const [editedPaidAmount, setEditedPaidAmount] = useState("0");
  const [editedPaymentMethod, setEditedPaymentMethod] = useState("cash");
  const [editedStatus, setEditedStatus] = useState("pending");
  const [paymentInput, setPaymentInput] = useState("");
  const invoiceBranding = useClinicBranding({
    activeClinic,
    activeClinicId:
      viewedBill?.clinic_id || selectedClinicId || activeClinicId,
    normalizedRole: normalizedRoleName,
    user,
  });

  // Form state for creating bill
  const [billForm, setBillForm] = useState<BillFormData>({
    clinic_id: Number(
      selectedClinicId || currentUser?.clinicId || currentUser?.clinic_id || 0,
    ),
    patient_id: "",
    patient_name: "",
    patient_phone: "",
    pharmacist_id: "",
    pharmacist_name: "",
    prescription_id: "",
    subtotal: "",
    discount_amount: "",
    tax_amount: "",
    total_amount: "",
    paid_amount: "",
    payment_method: "cash",
    status: "pending",
    items: [],
  });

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
    const raw =
      sessionStorage.getItem("clinics") ||
      sessionStorage.getItem("clinics") ||
      "[]";
    const rows = JSON.parse(raw);
    const mapped = (Array.isArray(rows) ? rows : [])
      .map((clinic) => ({
        id: String(clinic?.id ?? "").trim(),
        name: String(clinic?.name ?? "Clinic"),
      }))
      .filter((clinic: { id: string }) => clinic.id);
    setClinicOptions(mapped);
    if (!selectedClinicId) {
      setSelectedClinicId(mapped[0]?.id || "");
    }
  }, []);

  useEffect(() => {
    if (!token) return;
    if (clinicOptions.length > 0) return;
    const loadClinics = async () => {
      try {
        const endpoint =
          normalizedRoleName === "super_admin"
            ? `${API_ROOT}/clinics`
            : `${API_ROOT}/clinics/my-clinics`;
        const response = await fetch(endpoint, {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok) return;
        const rows = Array.isArray(result?.data)
          ? result.data
          : Array.isArray(result?.data?.rows)
            ? result.data.rows
            : Array.isArray(result?.clinics)
              ? result.clinics
              : [];
        const mapped = rows
          .map((clinic) => ({
            id: String(clinic?.id ?? "").trim(),
            name: String(clinic?.name ?? "Clinic"),
          }))
          .filter((clinic: { id: string }) => clinic.id);
        if (!mapped.length) return;
        setClinicOptions(mapped);
        if (!selectedClinicId) {
          setSelectedClinicId(mapped[0].id);
        }
      } catch (error) {
        console.warn("Failed to load clinics:", error);
      }
    };
    void loadClinics();
  }, [token, clinicOptions.length, normalizedRoleName, selectedClinicId]);

  useEffect(() => {
    const clinicAsNumber = Number(selectedClinicId || 0);
    if (clinicAsNumber > 0) {
      setBillForm((prev) => ({ ...prev, clinic_id: clinicAsNumber }));
    }
  }, [selectedClinicId]);

  // Search patients using existing API
  const searchPatients = useCallback(
    async (searchTerm: string) => {
      const term = searchTerm.trim();
      const isNumericSearch = /^\d+$/.test(term);
      if (!token || !term || (!isNumericSearch && term.length < 2)) {
        setPatientSearchResults([]);
        return;
      }

      setLoading((prev) => ({ ...prev, searchPatient: true }));
      try {
        const response = await fetch(
          `${API_ROOT}/patients?${(() => {
            const params = new URLSearchParams({ search: term, limit: "20" });
            if (selectedClinicId) params.set("clinic_id", selectedClinicId);
            return params.toString();
          })()}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          },
        );

        if (!response.ok) {
          throw new Error("Failed to search patients");
        }

        const result = await response.json();

        // Handle the response structure: { success, data: { total, page, limit, data: [] } }
        let patients = [];
        if (result.success && result.data) {
          if (Array.isArray(result.data)) {
            patients = result.data;
          } else if (result.data.data && Array.isArray(result.data.data)) {
            patients = result.data.data;
          }
        }

        // Map the patients to have consistent field names
        const mappedPatients = patients.map((patient) => ({
          id: patient.id,
          full_name: patient.full_name || patient.name,
          name: patient.full_name || patient.name, // For compatibility
          phone: patient.phone,
          email: patient.email,
          code: patient.code,
        }));

        setPatientSearchResults(mappedPatients);
        setShowPatientDropdown(true);
      } catch (error) {
        console.error("Error searching patients:", error);
        toast.error("Failed to search patients");
      } finally {
        setLoading((prev) => ({ ...prev, searchPatient: false }));
      }
    },
    [token, selectedClinicId],
  );

  // Search pharmacists using existing API
  const searchPharmacists = useCallback(
    async (searchTerm: string) => {
      if (!token || !searchTerm.trim() || searchTerm.trim().length < 2) {
        setPharmacistSearchResults([]);
        return;
      }

      setLoading((prev) => ({ ...prev, searchPharmacist: true }));
      try {
        const clinicId =
          selectedClinicId || String(currentUser?.clinicId || "");
        const response = await fetch(
          `${API_ROOT}/staff?clinic_id=${clinicId}&role_id=5&search=${encodeURIComponent(searchTerm)}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          },
        );

        if (!response.ok) {
          throw new Error("Failed to search pharmacists");
        }

        const result = await response.json();

        // Handle the response structure: { success, data: { total, page, limit, data: [] } }
        let pharmacists = [];
        if (result.success && result.data) {
          if (Array.isArray(result.data)) {
            pharmacists = result.data;
          } else if (result.data.data && Array.isArray(result.data.data)) {
            pharmacists = result.data.data;
          }
        }

        // Map the pharmacists to have consistent field names
        const mappedPharmacists = pharmacists.map((staff) => ({
          id: staff.id,
          full_name: staff.full_name,
          name: staff.full_name, // For compatibility
          email: staff.email,
          phone: staff.phone,
          role_name: staff.role_name,
          role_id: staff.role_id,
        }));

        setPharmacistSearchResults(mappedPharmacists);
        setShowPharmacistDropdown(true);
      } catch (error) {
        console.error("Error searching pharmacists:", error);
        toast.error("Failed to search pharmacists");
      } finally {
        setLoading((prev) => ({ ...prev, searchPharmacist: false }));
      }
    },
    [token, currentUser?.clinicId, selectedClinicId],
  );

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      if (patientSearchTerm) {
        searchPatients(patientSearchTerm);
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [patientSearchTerm, searchPatients]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (pharmacistSearchTerm) {
        searchPharmacists(pharmacistSearchTerm);
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [pharmacistSearchTerm, searchPharmacists]);

  const fetchPrescriptionHistory = useCallback(
    async (patientId: string, appointmentId?: string, page = 1) => {
      if (!token || !patientId) {
        setPrescriptionHistory([]);
        setPrescriptionPage(1);
        setPrescriptionTotal(0);
        return [];
      }

      try {
        setPrescriptionLoading(true);
        const params = new URLSearchParams();
        params.append("patient_id", patientId);
        params.append("limit", String(DEFAULT_PAGE_SIZE));
        params.append("page", String(page));
        if (selectedClinicId) params.append("clinic_id", selectedClinicId);
        if (appointmentId) params.append("appointment_id", appointmentId);

        const response = await fetch(
          `${API_ROOT}/prescriptions?${params.toString()}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          },
        );

        if (!response.ok)
          throw new Error("Failed to load prescription history");
        const result = await response.json();
        const rows = Array.isArray(result?.data?.data) ? result.data.data : [];
        setPrescriptionPage(Number(result?.data?.page || page));
        setPrescriptionTotal(Number(result?.data?.total || rows.length));

        const details = await Promise.all(
          rows.map(
            async (row: {
              id: number;
              appointment_id?: string | number;
              appointment_date?: string;
              appointment_time?: string;
              medicines?: Array<{
                medicine_id?: number | null;
                medicine_name?: string;
                unit_price?: number;
              }>;
            }) => {
              const detailResponse = await fetch(
                `${API_ROOT}/prescriptions/${row.id}`,
                {
                  headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                  },
                },
              );
              if (!detailResponse.ok) return null;
              const detail = await detailResponse.json();
              const prescription = detail?.data?.prescription || null;
              if (!prescription) return null;
              const priceByMedicine = new Map<string, number>();
              (row.medicines || []).forEach((m) => {
                const key =
                  m.medicine_id !== undefined && m.medicine_id !== null
                    ? `id:${m.medicine_id}`
                    : `name:${String(m.medicine_name || "").toLowerCase()}`;
                priceByMedicine.set(key, Number(m.unit_price || 0));
              });

              const normalizedItems = Array.isArray(prescription.items)
                ? prescription.items.map((it) => {
                    const keyById =
                      it.medicine_id !== undefined && it.medicine_id !== null
                        ? `id:${it.medicine_id}`
                        : "";
                    const keyByName = `name:${String(it.medicine_name || "").toLowerCase()}`;
                    const unitPrice =
                      (keyById && priceByMedicine.get(keyById)) ??
                      priceByMedicine.get(keyByName) ??
                      0;
                    return { ...it, unit_price: Number(unitPrice || 0) };
                  })
                : [];

              return {
                ...prescription,
                appointment_id:
                  prescription.appointment_id ?? row.appointment_id,
                appointment_date:
                  prescription.appointment_date ?? row.appointment_date,
                appointment_time:
                  prescription.appointment_time ?? row.appointment_time,
                items: normalizedItems,
              };
            },
          ),
        );

        const normalized = details.filter(Boolean) as PrescriptionHistory[];
        setPrescriptionHistory(normalized);
        setAutoFilledPrescriptionId(null);
        return normalized;
      } catch (error) {
        console.error("Error loading prescription history:", error);
        setPrescriptionHistory([]);
        setPrescriptionPage(1);
        setPrescriptionTotal(0);
        setAutoFilledPrescriptionId(null);
        return [];
      } finally {
        setPrescriptionLoading(false);
      }
    },
    [token, selectedClinicId],
  );

  const fetchCompletedAppointments = useCallback(
    async (patientId: string) => {
      if (!token || !patientId) {
        setAppointments([]);
        return [];
      }
      try {
        const params = new URLSearchParams();
        params.append("patient_id", patientId);
        params.append("status", "complete");
        params.append("limit", "100");
        params.append("page", "1");
        if (selectedClinicId) params.append("clinic_id", selectedClinicId);

        const response = await fetch(
          `${API_ROOT}/appointments?${params.toString()}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          },
        );

        if (!response.ok) throw new Error("Failed to fetch appointments");
        const result = await response.json();
        const rows = Array.isArray(result?.data?.data)
          ? result.data.data
          : Array.isArray(result?.data)
            ? result.data
            : [];
        setAppointments(rows);
        return rows as Appointment[];
      } catch (error) {
        console.error("Error fetching completed appointments:", error);
        setAppointments([]);
        return [];
      }
    },
    [token, selectedClinicId],
  );

  // Select patient
  const selectPatient = (patient: Patient) => {
    const patientName = patient.full_name || patient.name || "";
    const patientPhone = patient.phone || "";

    setBillForm((prev) => ({
      ...prev,
      patient_id: patient.id.toString(),
      patient_name: patientName,
      patient_phone: patientPhone,
    }));
    setPatientSearchTerm(
      `${patientName}${patientPhone ? ` (${patientPhone})` : ""}`,
    );
    setShowPatientDropdown(false);
    setAppointmentSearchTerm("");
    setSelectedAppointmentId("");
    setAppointments([]);
    void fetchPrescriptionHistory(patient.id.toString());
    void fetchCompletedAppointments(patient.id.toString());
    // Clear error if exists
    setFormErrors((prev) => ({ ...prev, patient_search: undefined }));
  };

  // Select pharmacist
  const selectPharmacist = (pharmacist: Staff) => {
    const pharmacistName = pharmacist.full_name || pharmacist.name || "";

    setBillForm((prev) => ({
      ...prev,
      pharmacist_id: pharmacist.id.toString(),
      pharmacist_name: pharmacistName,
    }));
    setPharmacistSearchTerm(`${pharmacistName} (${pharmacist.email})`);
    setShowPharmacistDropdown(false);
  };

  const applyPrescriptionToBill = async (
    prescription: PrescriptionHistory,
  ) => {
    if (!token) return;
    const mappedItems = await Promise.all(
      (prescription.items || []).map(async (item) => {
        const qty = Number(item.quantity || 0);
        let unitPrice = Number(item.unit_price || 0);

        if (!unitPrice && item.medicine_id) {
          try {
            const response = await fetch(
              `${API_ROOT}/medicines/${encodeURIComponent(String(item.medicine_id))}`,
              {
                headers: {
                  Authorization: `Bearer ${token}`,
                  "Content-Type": "application/json",
                },
              },
            );
            if (response.ok) {
              const result = await response.json();
              const med = result?.data?.medicine || result?.data || null;
              unitPrice = Number(med?.unit_price || 0);
            }
          } catch (error) {
            console.error("Failed to fetch medicine price:", error);
          }
        }

        return {
          medicine_id: Number(item.medicine_id || 0),
          medicine_name: item.medicine_name || "",
          quantity: qty,
          unit_price: unitPrice,
          discount_pct: 0,
          tax_pct: 0,
          total_price: qty * unitPrice,
        };
      }),
    );

    setBillForm((prev) => ({
      ...prev,
      prescription_id: String(prescription.id),
      items: mappedItems,
      ...recalculateTotalsFromItems(mappedItems),
    }));
    if (prescription.appointment_id) {
      const linkedAppointment: Appointment = {
        id: prescription.appointment_id,
        appointment_date: prescription.appointment_date,
        appointment_time: prescription.appointment_time,
        patient_id: billForm.patient_id,
        status: "complete",
      };
      setAppointments((prev) =>
        prev.some(
          (appointment) =>
            String(appointment.id) === String(linkedAppointment.id),
        )
          ? prev
          : [linkedAppointment, ...prev],
      );
      setSelectedAppointmentId(String(linkedAppointment.id));
      setAppointmentSearchTerm(formatAppointmentLabel(linkedAppointment));
      setShowAppointmentDropdown(false);
    }
    setFormErrors((prev) => ({
      ...prev,
      subtotal: undefined,
      total_amount: undefined,
    }));

    toast.success(`Prescription #${prescription.id} applied to bill`);
  };

  const recalculateTotalsFromItems = (items: MedicineBillItem[]) => {
    const subtotal = items.reduce(
      (sum, item) => sum + Number(item.total_price || 0),
      0,
    );
    return {
      subtotal: String(subtotal),
      discount_amount: "0",
      tax_amount: "0",
      total_amount: String(subtotal),
    };
  };

  const updateBillItems = (items: MedicineBillItem[]) => {
    const totals = recalculateTotalsFromItems(items);
    setBillForm((prev) => ({ ...prev, items, ...totals }));
    if (Number(totals.total_amount) > 0) {
      setFormErrors((prev) => ({
        ...prev,
        subtotal: undefined,
        total_amount: undefined,
      }));
    }
  };

  const addMedicineRow = () => {
    const nextItems = [
      ...billForm.items,
      {
        medicine_id: 0,
        medicine_name: "",
        quantity: 1,
        unit_price: 0,
        discount_pct: 0,
        tax_pct: 0,
        total_price: 0,
      },
    ];
    updateBillItems(nextItems);
  };

  const removeMedicineRow = (index: number) => {
    const nextItems = billForm.items.filter((_, i) => i !== index);
    updateBillItems(nextItems);
  };

  const updateMedicineRow = (
    index: number,
    field: keyof MedicineBillItem,
    value: string | number,
  ) => {
    const nextItems = billForm.items.map((item, i) => {
      if (i !== index) return item;
      const updated: MedicineBillItem = {
        ...item,
        [field]: value,
      } as MedicineBillItem;
      const qty = Number(updated.quantity || 0);
      const price = Number(updated.unit_price || 0);
      updated.total_price = qty * price;
      return updated;
    });
    updateBillItems(nextItems);
  };

  const searchMedicines = useCallback(
    async (query: string, rowIndex: number) => {
      const q = query.trim();
      if (!token || q.length < 1) {
        setMedicineSuggestionsByRow((prev) => ({ ...prev, [rowIndex]: [] }));
        return;
      }
      try {
        const response = await fetch(
          `${API_ROOT}/medicines/search?q=${encodeURIComponent(q)}&limit=10`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          },
        );
        if (!response.ok) throw new Error("Failed to search medicines");
        const result = await response.json();
        const rows = Array.isArray(result?.data?.data)
          ? result.data.data
          : Array.isArray(result?.data)
            ? result.data
            : [];
        const mapped: MedicineOption[] = rows.map((m) => ({
          id: Number(m.id),
          name: String(m.name || ""),
          unit_price: Number(m.unit_price || 0),
        }));
        setMedicineSuggestionsByRow((prev) => ({
          ...prev,
          [rowIndex]: mapped,
        }));
      } catch (error) {
        console.error("Error searching medicines:", error);
      }
    },
    [token, selectedClinicId],
  );

  const selectMedicineForRow = (rowIndex: number, medicine: MedicineOption) => {
    const nextItems = billForm.items.map((item, i) => {
      if (i !== rowIndex) return item;
      const qty = Number(item.quantity || 1);
      return {
        ...item,
        medicine_id: medicine.id,
        medicine_name: medicine.name,
        unit_price: medicine.unit_price,
        total_price: qty * medicine.unit_price,
      };
    });
    updateBillItems(nextItems);
    setMedicineSearchByRow((prev) => ({ ...prev, [rowIndex]: medicine.name }));
    setShowMedicineSuggestionsByRow((prev) => ({ ...prev, [rowIndex]: false }));
  };

  useEffect(() => {
    if (prescriptionLoading) return;
    if (!billForm.patient_id) return;
    if (prescriptionHistory.length === 0) return;
    if (autoFilledPrescriptionId !== null) return;
    if (billForm.items.length > 0) return;

    const first = prescriptionHistory[0];
    if (!first) return;

    void applyPrescriptionToBill(first);
    setAutoFilledPrescriptionId(first.id);
  }, [
    prescriptionLoading,
    billForm.patient_id,
    billForm.items.length,
    prescriptionHistory,
    autoFilledPrescriptionId,
  ]);

  // Validation functions
  const validateBillField = (
    name: keyof BillFormData,
    value: string,
  ): string => {
    const requiredFields: (keyof BillFormData)[] = [
      "patient_id",
      "total_amount",
    ];

    if (name === "patient_id" && !billForm.patient_id && !value) {
      return "Please select a patient";
    }

    if (requiredFields.includes(name) && !value) {
      return "This field is required";
    }

    if (name === "total_amount" && value) {
      const numValue = parseFloat(value);
      if (isNaN(numValue) || numValue <= 0) {
        return "Total amount must be greater than 0";
      }
    }

    if (name === "subtotal" && value) {
      const numValue = parseFloat(value);
      if (isNaN(numValue) || numValue < 0) {
        return "Subtotal must be a valid number";
      }
    }

    if (name === "paid_amount" && value) {
      const numValue = parseFloat(value);
      if (isNaN(numValue) || numValue < 0) {
        return "Paid amount must be a valid number";
      }
      const totalAmount = parseFloat(billForm.total_amount);
      if (totalAmount > 0 && numValue > totalAmount) {
        return "Paid amount cannot exceed total amount";
      }
    }

    return "";
  };

  const handleBillFieldChange = (field: keyof BillFormData, value: string) => {
    setBillForm((prev) => ({ ...prev, [field]: value }));

    // Validate the field and update errors
    const error = validateBillField(field, value);
    setFormErrors((prev) => ({
      ...prev,
      [field]: error,
    }));
  };

  const validateBillForm = (): boolean => {
    const newErrors: BillFormErrors = {};
    let isValid = true;

    if (!billForm.patient_id) {
      newErrors.patient_search = "Please select a patient";
      isValid = false;
    }

    if (!billForm.total_amount) {
      newErrors.total_amount = "Total amount is required";
      isValid = false;
    }

    // Validate total amount
    if (billForm.total_amount) {
      const totalAmount = parseFloat(billForm.total_amount);
      if (isNaN(totalAmount) || totalAmount <= 0) {
        newErrors.total_amount = "Total amount must be greater than 0";
        isValid = false;
      }
    }

    // Validate paid amount if provided
    if (billForm.paid_amount) {
      const paidAmount = parseFloat(billForm.paid_amount);
      const totalAmount = parseFloat(billForm.total_amount);
      if (
        !isNaN(paidAmount) &&
        !isNaN(totalAmount) &&
        paidAmount > totalAmount
      ) {
        newErrors.paid_amount = "Paid amount cannot exceed total amount";
        isValid = false;
      }
    }

    setFormErrors(newErrors);
    if (!isValid) {
      window.setTimeout(() => {
        if (newErrors.patient_search) patientInputRef.current?.focus();
        else if (newErrors.total_amount) totalAmountInputRef.current?.focus();
      }, 0);
    }
    return isValid;
  };

  // Fetch all medicine bills
  const fetchMedicineBills = useCallback(async () => {
    if (!token) {
      toast.error("Please login first");
      return;
    }

    setLoading((prev) => ({ ...prev, bills: true }));
    try {
      const url = new URL(`${API_ROOT}/medicine-bills`, window.location.origin);

      if (patientFilter.trim()) {
        url.searchParams.append("search", patientFilter.trim());
      }
      if (selectedClinicId) {
        url.searchParams.append("clinic_id", selectedClinicId);
      }
      if (dashboardBillDate) url.searchParams.append("date", dashboardBillDate);
      if (!dashboardBillDate && dashboardBillDateFrom)
        url.searchParams.append("date_from", dashboardBillDateFrom);
      if (!dashboardBillDate && dashboardBillDateTo)
        url.searchParams.append("date_to", dashboardBillDateTo);

      const response = await fetch(url.toString(), {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `HTTP Error: ${response.status}`);
      }

      const result: ApiResponse<{
        total: number;
        page: number;
        limit: number;
        data: MedicineBill[];
      }> = await response.json();

      if (result.success) {
        const billsData = Array.isArray(result.data)
          ? result.data
          : Array.isArray(result.data.data)
            ? result.data.data
            : [];

        setBills(billsData);
      } else {
        throw new Error(result.message || "Failed to fetch bills");
      }
    } catch (error) {
      console.error("Error fetching bills:", error);
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to fetch medicine bills",
      );
    } finally {
      setLoading((prev) => ({ ...prev, bills: false }));
    }
  }, [
    token,
    patientFilter,
    selectedClinicId,
    dashboardBillDate,
    dashboardBillDateFrom,
    dashboardBillDateTo,
  ]);

  // Fetch single bill
  const fetchBillById = useCallback(
    async (billId: string | number) => {
      if (!token) {
        toast.error("Please login first");
        return null;
      }

      try {
        setLoading((prev) => ({ ...prev, action: true }));

        const response = await fetch(`${API_ROOT}/medicine-bills/${billId}`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(
            errorData.message || `HTTP Error: ${response.status}`,
          );
        }

        const result: ApiResponse<MedicineBillDetailResponse> =
          await response.json();

        if (result.success) {
          return "bill" in result.data ? result.data.bill : result.data;
        } else {
          throw new Error(result.message || "Failed to fetch bill");
        }
      } catch (error) {
        console.error("Error fetching bill:", error);
        toast.error(
          error instanceof Error
            ? error.message
            : "Failed to fetch bill details",
        );
        return null;
      } finally {
        setLoading((prev) => ({ ...prev, action: false }));
      }
    },
    [token, selectedClinicId],
  );

  useEffect(() => {
    if (!authLoading && token && billsPermission.canView) {
      fetchMedicineBills();
    }
  }, [
    authLoading,
    token,
    patientFilter,
    billsPermission.canView,
    fetchMedicineBills,
  ]);

  const handleOpenEditBillForm = async (billId: string | number) => {
    const bill = await fetchBillById(billId);
    if (!bill) return;

    setEditingFormBillId(String(bill.id));
    setBillForm({
      clinic_id: Number(bill.clinic_id || selectedClinicId || 0),
      patient_id: String(bill.patient_id || ""),
      patient_name: String(bill.patient_name || ""),
      patient_phone: String(bill.patient_phone || ""),
      pharmacist_id: String(bill.pharmacist_id || ""),
      pharmacist_name: String(bill.pharmacist_name || ""),
      prescription_id: String(bill.prescription_id || ""),
      subtotal: String(Number(bill.subtotal || 0)),
      discount_amount: String(Number(bill.discount_amount || 0)),
      tax_amount: String(Number(bill.tax_amount || 0)),
      total_amount: String(Number(bill.total_amount || 0)),
      paid_amount: String(Number(bill.paid_amount || 0)),
      payment_method: String(bill.payment_method || "cash"),
      status: String(bill.status || "pending"),
      items: Array.isArray(bill.items) ? bill.items : [],
    });
    setPatientSearchTerm(
      bill.patient_name
        ? `${bill.patient_name} (ID: ${bill.patient_id})`
        : String(bill.patient_id || ""),
    );
    setPharmacistSearchTerm(
      bill.pharmacist_name
        ? `${bill.pharmacist_name} (ID: ${bill.pharmacist_id || "-"})`
        : "",
    );
    setShowPatientDropdown(false);
    setShowPharmacistDropdown(false);
    setShowAppointmentDropdown(false);
    setAppointmentSearchTerm("");
    setSelectedAppointmentId("");
    setAppointments([]);
    if (bill.patient_id) {
      const patientId = String(bill.patient_id);
      const [history, completedAppointments] = await Promise.all([
        fetchPrescriptionHistory(patientId),
        fetchCompletedAppointments(patientId),
      ]);
      let appliedPrescription = history.find(
        (prescription) =>
          String(prescription.id) === String(bill.prescription_id || ""),
      );

      if (!appliedPrescription && bill.prescription_id && token) {
        try {
          const response = await fetch(
            `${API_ROOT}/prescriptions/${encodeURIComponent(String(bill.prescription_id))}`,
            {
              headers: {
                Authorization: `Bearer ${token}`,
                "Content-Type": "application/json",
              },
            },
          );
          if (response.ok) {
            const result = await response.json();
            appliedPrescription = result?.data?.prescription || undefined;
          }
        } catch (error) {
          console.error("Failed to restore linked prescription:", error);
        }
      }

      if (appliedPrescription?.appointment_id) {
        const appointmentId = String(appliedPrescription.appointment_id);
        const fetchedAppointment = completedAppointments.find(
          (appointment) => String(appointment.id) === appointmentId,
        );
        const linkedAppointment: Appointment = fetchedAppointment || {
          id: appointmentId,
          appointment_date: appliedPrescription.appointment_date,
          appointment_time: appliedPrescription.appointment_time,
          patient_id: patientId,
          status: "complete",
        };

        setAppointments((prev) =>
          prev.some(
            (appointment) =>
              String(appointment.id) === String(linkedAppointment.id),
          )
            ? prev
            : [linkedAppointment, ...prev],
        );
        setSelectedAppointmentId(appointmentId);
        setAppointmentSearchTerm(formatAppointmentLabel(linkedAppointment));
      }
    }
    setIsCreateBillDialogOpen(true);
  };

  // Create / Update bill
  const handleCreateBill = async () => {
    if (!validateBillForm()) return;

    if (!token) {
      toast.error("Please login first");
      return;
    }

    try {
      setLoading((prev) => ({ ...prev, action: true }));
      const resolvedClinicId =
        Number(billForm.clinic_id) ||
        Number(
          selectedClinicId ||
            currentUser?.clinicId ||
            currentUser?.clinic_id ||
            0,
        );

      if (!resolvedClinicId) {
        throw new Error("Clinic ID missing in logged-in user session");
      }

      const payload = {
        clinic_id: resolvedClinicId,
        patient_id: Number(billForm.patient_id),
        pharmacist_id: Number(currentUser?.user_id || currentUser?.id || 0),
        prescription_id: billForm.prescription_id
          ? Number(billForm.prescription_id)
          : undefined,
        subtotal: parseFloat(billForm.subtotal || "0"),
        discount_amount: parseFloat(billForm.discount_amount || "0"),
        tax_amount: parseFloat(billForm.tax_amount || "0"),
        total_amount: parseFloat(billForm.total_amount),
        paid_amount: parseFloat(billForm.paid_amount || "0"),
        payment_method: billForm.payment_method,
        status: billForm.status,
        items:
          billForm.items.length > 0
            ? billForm.items.map((item) => ({
                medicine_id: item.medicine_id ? Number(item.medicine_id) : null,
                medicine_name: item.medicine_name || item.name || "",
                quantity: Number(item.quantity || 0),
                unit_price: Number(item.unit_price || 0),
                discount_pct: Number(item.discount_pct || 0),
                tax_pct: Number(item.tax_pct || 0),
                total_price: Number(item.total_price || 0),
              }))
            : [
                {
                  medicine_id: null,
                  medicine_name: "Consultation",
                  quantity: 1,
                  unit_price: parseFloat(billForm.total_amount),
                  discount_pct: 0,
                  tax_pct: 0,
                  total_price: parseFloat(billForm.total_amount),
                },
              ],
      };

      const isUpdate = Boolean(editingFormBillId);
      const response = await fetch(
        isUpdate
          ? `${API_ROOT}/medicine-bills/${editingFormBillId}`
          : `${API_ROOT}/medicine-bills`,
        {
          method: isUpdate ? "PUT" : "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(
            isUpdate
              ? {
                  discount_amount: parseFloat(billForm.discount_amount || "0"),
                  tax_amount: parseFloat(billForm.tax_amount || "0"),
                  paid_amount: parseFloat(billForm.paid_amount || "0"),
                  payment_method: billForm.payment_method,
                  status: billForm.status,
                }
              : payload,
          ),
        },
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `HTTP Error: ${response.status}`);
      }

      const result: ApiResponse<MedicineBill> = await response.json();

      if (result.success) {
        toast.success(
          isUpdate ? "Bill updated successfully" : "Bill created successfully",
        );
        setIsCreateBillDialogOpen(false);
        resetBillForm();
        fetchMedicineBills();
      } else {
        throw new Error(
          result.message || `Failed to ${isUpdate ? "update" : "create"} bill`,
        );
      }
    } catch (error) {
      console.error("Error saving bill:", error);
      toast.error(
        error instanceof Error ? error.message : "Failed to save bill",
      );
    } finally {
      setLoading((prev) => ({ ...prev, action: false }));
    }
  };

  const normalizeBillForPrint = (billData: MedicineBill): MedicineBill => ({
    ...billData,
    medicines:
      billData.medicines && billData.medicines.length > 0
        ? billData.medicines
        : billData.items?.map((item) => ({
            name:
              item.medicine_name || item.name || `Medicine ${item.medicine_id}`,
            quantity: item.quantity,
            unit_price: item.unit_price,
            discount_pct: item.discount_pct,
            tax_pct: item.tax_pct,
            total_price: item.total_price,
          })) || [],
  });

  // View bill
  const handleViewBill = async (billId: string | number) => {
    const billData = await fetchBillById(billId);
    if (billData) {
      const clinicLogoUrl = String(
        billData.clinic_logo_url ||
          activeClinic?.logo_url ||
          activeClinic?.logo ||
          activeClinic?.clinic_logo_url ||
          user?.clinicLogo ||
          user?.clinic_logo_url ||
          user?.logo_url ||
          sessionStorage.getItem("clinic_logo_url") ||
          sessionStorage.getItem("clinicLogo") ||
          "",
      ).trim();
      let resolvedClinicLogo =
        invoiceBranding.clinicLogoPreviewUrl || clinicLogoUrl;

      if (
        clinicLogoUrl &&
        !/^(?:https?:\/\/|data:image\/|blob:)/i.test(clinicLogoUrl)
      ) {
        try {
          const logoResponse = await fetch(`${API_ROOT}/clinics/view-logo`, {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ logo_url: clinicLogoUrl }),
          });
          if (logoResponse.ok) {
            const logoBlob = await logoResponse.blob();
            resolvedClinicLogo = await blobToDataUrl(logoBlob);
          }
        } catch (error) {
          console.warn("Failed to load medicine invoice clinic logo:", error);
        }
      }

      const billWithMedicines = normalizeBillForPrint({
        ...billData,
        clinic_logo_url: resolvedClinicLogo,
      });
      setViewedBill(billWithMedicines);
      setIsViewBillDialogOpen(true);
    }
  };

  const handlePrintBillTemplate = () => {
    if (!medicineInvoiceRef.current) return;

    const printWindow = window.open("", "_blank", "width=960,height=720");
    if (!printWindow) {
      toast.error("Please allow pop-ups to print this bill");
      return;
    }

    const styles = Array.from(
      document.querySelectorAll('link[rel="stylesheet"], style'),
    )
      .map((node) => node.outerHTML)
      .join("");

    printWindow.document.write(`
      <!doctype html>
      <html>
        <head>
          <title>Medicine Invoice</title>
          ${styles}
          <style>
            @page { size: A4; margin: 12mm; }
            html, body {
              margin: 0;
              padding: 0;
              background: #fff !important;
              color: #0f172a;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
            #medicine-bill-invoice {
              width: 100% !important;
              max-width: none !important;
              min-height: auto !important;
              border: 0 !important;
              box-shadow: none !important;
            }
            #medicine-bill-invoice * { scrollbar-width: none !important; }
            #medicine-bill-invoice *::-webkit-scrollbar {
              display: none !important;
              width: 0 !important;
              height: 0 !important;
            }
            #medicine-bill-invoice .overflow-x-auto {
              overflow: visible !important;
            }
            #medicine-bill-invoice table {
              width: 100% !important;
              min-width: 0 !important;
              table-layout: fixed !important;
            }
            #medicine-bill-invoice thead tr {
              background: #0f172a !important;
              color: #fff !important;
            }
            #medicine-bill-invoice thead th { color: #fff !important; }
          </style>
        </head>
        <body>${medicineInvoiceRef.current.outerHTML}</body>
      </html>
    `);
    printWindow.document.close();
    void printWindowWhenImagesReady(printWindow);
  };

  const handleDownloadBill = async (billId: string | number) => {
    try {
      setLoading((prev) => ({ ...prev, action: true }));
      const response = await fetch(`${API_ROOT}/medicine-bills/${billId}/pdf`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || "Failed to download PDF");
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      const fileName = String(
        viewedBill?.bill_number || `medicine-bill-${billId}`,
      )
        .replace(/[^a-z0-9-_]+/gi, "-")
        .replace(/^-+|-+$/g, "");

      link.href = url;
      link.download = `${fileName || "medicine-bill"}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      toast.success("Medicine bill PDF downloaded");
    } catch (error) {
      console.error("Error downloading bill:", error);
      toast.error(
        error instanceof Error ? error.message : "Failed to download bill",
      );
    } finally {
      setLoading((prev) => ({ ...prev, action: false }));
    }
  };

  // Edit bill
  const handleOpenEditNotesDialog = (bill: MedicineBill) => {
    setEditingBill(bill);
    setEditedNotes(bill.notes || "");
    setEditedDiscountAmount(String(Number(bill.discount_amount || 0)));
    setEditedTaxAmount(String(Number(bill.tax_amount || 0)));
    setEditedPaidAmount(String(Number(bill.paid_amount || 0)));
    setEditedPaymentMethod(String(bill.payment_method || "cash"));
    setEditedStatus(String(bill.status || "pending"));
    setIsEditNotesDialogOpen(true);
  };

  // Update bill
  const handleUpdateBillNotes = async () => {
    if (!token || !editingBill) {
      toast.error("Please login first");
      return;
    }

    try {
      setLoading((prev) => ({ ...prev, action: true }));

      const response = await fetch(
        `${API_ROOT}/medicine-bills/${editingBill.id}`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            notes: editedNotes,
            discount_amount: Number(editedDiscountAmount || 0),
            tax_amount: Number(editedTaxAmount || 0),
            paid_amount: Number(editedPaidAmount || 0),
            payment_method: editedPaymentMethod,
            status: editedStatus,
          }),
        },
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `HTTP Error: ${response.status}`);
      }

      const result: ApiResponse<MedicineBill> = await response.json();

      if (result.success) {
        toast.success("Bill updated successfully");
        setIsEditNotesDialogOpen(false);
        setEditingBill(null);
        setEditedNotes("");
        fetchMedicineBills();
      } else {
        throw new Error(result.message || "Failed to update bill");
      }
    } catch (error) {
      console.error("Error updating bill:", error);
      toast.error(
        error instanceof Error ? error.message : "Failed to update bill",
      );
    } finally {
      setLoading((prev) => ({ ...prev, action: false }));
    }
  };

  // Record payment
  const handleOpenPaymentDialog = (bill: MedicineBill) => {
    setEditingBill(bill);
    const remaining =
      Number(bill.total_amount || 0) - Number(bill.paid_amount || 0);
    setPaymentInput(remaining.toFixed(2));
    setIsRecordPaymentDialogOpen(true);
  };

  // Update payment
  const handleRecordPayment = async () => {
    if (!token || !editingBill) {
      toast.error("Please login first");
      return;
    }

    const paidAmount = parseFloat(paymentInput);
    if (isNaN(paidAmount) || paidAmount <= 0) {
      toast.error("Please enter a valid payment amount");
      return;
    }

    try {
      setLoading((prev) => ({ ...prev, action: true }));

      const response = await fetch(
        `${API_ROOT}/medicine-bills/${editingBill.id}/payment`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ paid_amount: paidAmount }),
        },
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `HTTP Error: ${response.status}`);
      }

      const result: ApiResponse<MedicineBill> = await response.json();

      if (result.success) {
        toast.success("Payment recorded successfully");
        setIsRecordPaymentDialogOpen(false);
        setEditingBill(null);
        setPaymentInput("");
        fetchMedicineBills();
      } else {
        throw new Error(result.message || "Failed to record payment");
      }
    } catch (error) {
      console.error("Error recording payment:", error);
      toast.error(
        error instanceof Error ? error.message : "Failed to record payment",
      );
    } finally {
      setLoading((prev) => ({ ...prev, action: false }));
    }
  };

  // Cancel bill
  const handleCancelBill = async (billId: string | number) => {
    if (!token) {
      toast.error("Please login first");
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to cancel this bill? This action cannot be undone.",
    );
    if (!confirmed) return;

    try {
      setLoading((prev) => ({ ...prev, action: true }));

      const response = await fetch(
        `${API_ROOT}/medicine-bills/${billId}/cancel`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        },
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `HTTP Error: ${response.status}`);
      }

      const result: ApiResponse<MedicineBill> = await response.json();

      if (result.success) {
        toast.success("Bill cancelled successfully");
        fetchMedicineBills();
      } else {
        throw new Error(result.message || "Failed to cancel bill");
      }
    } catch (error) {
      console.error("Error cancelling bill:", error);
      toast.error(
        error instanceof Error ? error.message : "Failed to cancel bill",
      );
    } finally {
      setLoading((prev) => ({ ...prev, action: false }));
    }
  };

  const resetBillForm = () => {
    setEditingFormBillId(null);
    setBillForm({
      clinic_id: Number(
        selectedClinicId ||
          currentUser?.clinicId ||
          currentUser?.clinic_id ||
          0,
      ),
      patient_id: "",
      patient_name: "",
      patient_phone: "",
      pharmacist_id: "",
      pharmacist_name: "",
      prescription_id: "",
      subtotal: "",
      discount_amount: "",
      tax_amount: "",
      total_amount: "",
      paid_amount: "",
      payment_method: "cash",
      status: "pending",
      items: [],
    });
    setPatientSearchTerm("");
    setPharmacistSearchTerm("");
    setAppointmentSearchTerm("");
    setSelectedAppointmentId("");
    setPatientSearchResults([]);
    setPharmacistSearchResults([]);
    setAppointments([]);
    setShowAppointmentDropdown(false);
    setPrescriptionHistory([]);
    setPrescriptionPage(1);
    setPrescriptionTotal(0);
    setAutoFilledPrescriptionId(null);
    setMedicineSearchByRow({});
    setMedicineSuggestionsByRow({});
    setShowMedicineSuggestionsByRow({});
    setFormErrors({});
  };

  const getStatusBadgeColor = (status: string) => {
    switch (status) {
      case "paid":
        return "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400";
      case "partial":
        return "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400";
      case "pending":
        return "bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400";
      case "cancelled":
        return "bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400";
      default:
        return "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400";
    }
  };

  const filteredAppointments = appointments.filter((appt) => {
    if (!billForm.patient_id) return false;
    if (String(appt.patient_id || "") !== String(billForm.patient_id))
      return false;
    if (
      selectedAppointmentId &&
      String(appt.id) === String(selectedAppointmentId)
    )
      return true;
    const q = appointmentSearchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      String(appt.id || "")
        .toLowerCase()
        .includes(q) ||
      String(appt.appointment_date || "")
        .toLowerCase()
        .includes(q)
    );
  });

  if (authLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-screen">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="responsive-data-page min-w-0 space-y-4 sm:space-y-6">
        {/* Header */}
        <div className="responsive-page-header flex min-w-0 flex-col gap-4">
          <div className="min-w-0">
            <h1 className="flex items-center gap-2 text-xl font-bold text-foreground sm:text-2xl">
              <Receipt className="w-6 h-6" />
              Medicine Bills
            </h1>
            <p className="text-muted-foreground">
              Manage medicine bills and payments
            </p>
          </div>
          <div className="responsive-page-actions flex w-full min-w-0 flex-col gap-2 sm:w-auto sm:max-w-full sm:flex-row sm:flex-wrap sm:self-end">
            {(normalizedRoleName === "super_admin" ||
              normalizedRoleName === "clinic_admin") &&
              clinicOptions.length > 0 && (
                <Select
                  value={selectedClinicId}
                  onValueChange={setSelectedClinicId}
                >
                  <SelectTrigger className="clinic-select-trigger !w-full min-w-0 sm:!w-80">
                    <SelectValue placeholder="Select clinic" />
                  </SelectTrigger>
                  <SelectContent>
                    {clinicOptions.map((clinic) => (
                      <SelectItem key={clinic.id} value={clinic.id}>
                        {clinic.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            {billsPermission.canAdd && (
              <Button
                className="w-full shrink-0 gap-2 whitespace-nowrap sm:w-auto"
                onClick={() => setIsCreateBillDialogOpen(true)}
              >
                <Plus className="w-4 h-4" />
                Create Bill
              </Button>
            )}
          </div>
        </div>

        {/* Filters */}
        {billsPermission.canView && (
          <Card>
            <CardContent className="p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    type="search"
                    placeholder="Search by patient ID, name, or mobile..."
                    value={patientFilter}
                    onChange={(e) => setPatientFilter(e.target.value)}
                  className="h-10 pl-10 text-base sm:text-sm"
                  />
                </div>
                <Button
                  variant="outline"
                  onClick={() => fetchMedicineBills()}
                  className="h-10 w-full sm:w-auto"
                  disabled={loading.bills}
                >
                  <Search className="w-4 h-4 mr-2" />
                  {loading.bills ? "Searching..." : "Search"}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Bills Table */}
        <Card>
          <CardHeader className="px-4 pb-3 sm:px-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <Receipt className="w-5 h-5" />
                All Bills ({bills.length})
              </CardTitle>
              <BillingColumnSelector
                className="w-full sm:w-auto"
                columns={columnDefinitions}
                visibleColumns={visibleColumns}
                toggleColumn={toggleColumnVisibility}
              />
            </div>
          </CardHeader>
          <CardContent className="px-3 pb-4 sm:px-6 sm:pb-6">
            {!billsPermission.canView ? (
              <div className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">
                You do not have read permission to view medicine bills.
              </div>
            ) : loading.bills ? (
              <div className="flex justify-center py-8">
                <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
              </div>
            ) : (
              <>
                <div className="responsive-mobile-list space-y-3 xl:hidden">
                  {billPagination.paginatedItems.map((bill) => (
                    <article
                      key={String(bill.id)}
                      className="rounded-md border border-slate-200 bg-white p-4 shadow-sm"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          {visibleColumns.has("bill_number") && <p className="break-words text-sm font-semibold text-slate-950">
                            {bill.bill_number || `Bill-${bill.id}`}
                          </p>}
                          {visibleColumns.has("patient_name") && <p className="mt-1 truncate text-sm text-slate-600">
                            {bill.patient_name || `Patient ${bill.patient_id}`}
                          </p>}
                        </div>
                        {visibleColumns.has("status") && <Badge
                          className={`shrink-0 ${getStatusBadgeColor(bill.status)}`}
                        >
                          {bill.status}
                        </Badge>}
                      </div>

                      <div className="mt-4 grid grid-cols-3 gap-2 border-y border-slate-100 py-3">
                        {visibleColumns.has("total_amount") && <div className="min-w-0">
                          <p className="text-[11px] uppercase text-slate-500">
                            Total
                          </p>
                          <p className="mt-1 truncate text-sm font-semibold text-slate-900">
                            {formatBillCurrency(bill.total_amount)}
                          </p>
                        </div>}
                        {visibleColumns.has("paid_amount") && <div className="min-w-0">
                          <p className="text-[11px] uppercase text-slate-500">
                            Paid
                          </p>
                          <p className="mt-1 truncate text-sm font-semibold text-emerald-700">
                            {formatBillCurrency(bill.paid_amount)}
                          </p>
                        </div>}
                        {visibleColumns.has("subtotal") && <div className="min-w-0"><p className="text-[11px] uppercase text-slate-500">Subtotal</p><p className="mt-1 truncate text-sm font-semibold">{formatBillCurrency(bill.subtotal)}</p></div>}
                        {visibleColumns.has("tax_amount") && <div className="min-w-0"><p className="text-[11px] uppercase text-slate-500">Tax</p><p className="mt-1 truncate text-sm font-semibold">{formatBillCurrency(bill.tax_amount)}</p></div>}
                        {visibleColumns.has("patient_phone") && <div className="min-w-0"><p className="text-[11px] uppercase text-slate-500">Phone</p><p className="mt-1 truncate text-sm font-semibold">{bill.patient_phone || "-"}</p></div>}
                        {visibleColumns.has("patient_code") && <div className="min-w-0"><p className="text-[11px] uppercase text-slate-500">Patient Code</p><p className="mt-1 truncate text-sm font-semibold">{bill.patient_code || "-"}</p></div>}
                        {visibleColumns.has("pharmacist_name") && <div className="min-w-0"><p className="text-[11px] uppercase text-slate-500">Pharmacist</p><p className="mt-1 truncate text-sm font-semibold">{bill.pharmacist_name || "-"}</p></div>}
                      </div>

                      <div className="mt-3 flex items-end justify-between gap-3">
                        <div className="min-w-0 text-xs text-slate-500">
                          {visibleColumns.has("created_at") && <p>
                            {bill.created_at
                              ? format(
                                  new Date(bill.created_at),
                                  "dd MMM yyyy",
                                )
                              : "-"}
                          </p>}
                          {visibleColumns.has("payment_method") && <p className="mt-1 capitalize">
                            {bill.payment_method || "Payment not recorded"}
                          </p>}
                        </div>
                        {visibleColumns.has("actions") && <div className="flex shrink-0 items-center gap-1">
                          <Button
                            type="button"
                            size="icon"
                            variant="outline"
                            className="h-9 w-9 border-teal-200 text-teal-700"
                            aria-label={`View bill ${bill.bill_number || bill.id}`}
                            onClick={() => void handleViewBill(bill.id)}
                            disabled={loading.action}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          {(billsPermission.canEdit ||
                            (billsPermission.canDelete &&
                              bill.status !== "cancelled")) && (
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  type="button"
                                  size="icon"
                                  variant="outline"
                                  className="h-9 w-9"
                                  aria-label={`More actions for bill ${bill.bill_number || bill.id}`}
                                  disabled={loading.action}
                                >
                                  <MoreVertical className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                {billsPermission.canEdit && (
                                  <DropdownMenuItem
                                    onClick={() =>
                                      void handleOpenEditBillForm(bill.id)
                                    }
                                  >
                                    <Edit className="mr-2 h-4 w-4" />
                                    Edit bill
                                  </DropdownMenuItem>
                                )}
                                {billsPermission.canDelete &&
                                  bill.status !== "cancelled" && (
                                    <DropdownMenuItem
                                      onClick={() =>
                                        void handleCancelBill(bill.id)
                                      }
                                      className="text-destructive focus:text-destructive"
                                    >
                                      <XCircle className="mr-2 h-4 w-4" />
                                      Cancel bill
                                    </DropdownMenuItem>
                                  )}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          )}
                        </div>}
                      </div>
                    </article>
                  ))}
                </div>

                <div className="responsive-desktop-table hidden max-w-full overflow-x-auto rounded-md border xl:block">
                  <Table className="min-w-[980px]">
                    <TableHeader>
                      <TableRow className="bg-muted/50">
                        {visibleColumns.has("bill_number") && (
                          <TableHead>Bill Number</TableHead>
                        )}
                        {visibleColumns.has("patient_name") && (
                          <TableHead>Patient Name</TableHead>
                        )}
                        {visibleColumns.has("patient_phone") && (
                          <TableHead>Patient Phone</TableHead>
                        )}
                        {visibleColumns.has("patient_code") && (
                          <TableHead>Patient Code</TableHead>
                        )}
                        {visibleColumns.has("subtotal") && (
                          <TableHead>Subtotal</TableHead>
                        )}
                        {visibleColumns.has("tax_amount") && (
                          <TableHead>Tax</TableHead>
                        )}
                        {visibleColumns.has("total_amount") && (
                          <TableHead>Total Amount</TableHead>
                        )}
                        {visibleColumns.has("paid_amount") && (
                          <TableHead>Paid</TableHead>
                        )}
                        {visibleColumns.has("payment_method") && (
                          <TableHead>Payment Method</TableHead>
                        )}
                        {visibleColumns.has("status") && (
                          <TableHead>Status</TableHead>
                        )}
                        {visibleColumns.has("created_at") && (
                          <TableHead>Date</TableHead>
                        )}
                        {visibleColumns.has("pharmacist_name") && (
                          <TableHead>Pharmacist</TableHead>
                        )}
                        {visibleColumns.has("actions") && (
                          <TableHead>Actions</TableHead>
                        )}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {billPagination.paginatedItems.map((bill) => (
                        <TableRow
                          key={String(bill.id)}
                          className="hover:bg-muted/50"
                        >
                          {visibleColumns.has("bill_number") && (
                            <TableCell className="font-medium">
                              {bill.bill_number || `Bill-${bill.id}`}
                            </TableCell>
                          )}
                          {visibleColumns.has("patient_name") && (
                            <TableCell>
                              <div>
                                <p className="font-medium">
                                  {bill.patient_name ||
                                    `ID: ${bill.patient_id}`}
                                </p>
                                {bill.patient_code && (
                                  <p className="text-xs text-muted-foreground">
                                    {bill.patient_code}
                                  </p>
                                )}
                              </div>
                            </TableCell>
                          )}
                          {visibleColumns.has("patient_phone") && (
                            <TableCell>{bill.patient_phone || "-"}</TableCell>
                          )}
                          {visibleColumns.has("patient_code") && (
                            <TableCell>{bill.patient_code || "-"}</TableCell>
                          )}
                          {visibleColumns.has("subtotal") && (
                            <TableCell>
                              ₹{Number(bill.subtotal || 0).toFixed(2)}
                            </TableCell>
                          )}
                          {visibleColumns.has("tax_amount") && (
                            <TableCell>
                              ₹{Number(bill.tax_amount || 0).toFixed(2)}
                            </TableCell>
                          )}
                          {visibleColumns.has("total_amount") && (
                            <TableCell className="font-semibold">
                              ₹{Number(bill.total_amount || 0).toFixed(2)}
                            </TableCell>
                          )}
                          {visibleColumns.has("paid_amount") && (
                            <TableCell>
                              ₹{Number(bill.paid_amount || 0).toFixed(2)}
                            </TableCell>
                          )}
                          {visibleColumns.has("payment_method") && (
                            <TableCell>
                              <Badge variant="outline">
                                {bill.payment_method || "—"}
                              </Badge>
                            </TableCell>
                          )}
                          {visibleColumns.has("status") && (
                            <TableCell>
                              <Badge
                                className={getStatusBadgeColor(bill.status)}
                              >
                                {bill.status}
                              </Badge>
                            </TableCell>
                          )}
                          {visibleColumns.has("created_at") && (
                            <TableCell className="text-sm">
                              {bill.created_at
                                ? format(
                                    new Date(bill.created_at),
                                    "dd MMM yyyy",
                                  )
                                : "—"}
                            </TableCell>
                          )}
                          {visibleColumns.has("pharmacist_name") && (
                            <TableCell>{bill.pharmacist_name || "-"}</TableCell>
                          )}
                          {visibleColumns.has("actions") && (
                            <TableCell>
                              <div className="flex gap-1">
                                {billsPermission.canView && (
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    title="View bill"
                                    onClick={() => void handleViewBill(bill.id)}
                                    disabled={loading.action}
                                  >
                                    <Eye className="w-3.5 h-3.5" />
                                  </Button>
                                )}
                                {(billsPermission.canEdit ||
                                  (billsPermission.canDelete &&
                                    bill.status !== "cancelled")) && (
                                  <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                      <Button
                                        size="sm"
                                        variant="ghost"
                                        title="More actions"
                                        disabled={loading.action}
                                      >
                                        <MoreVertical className="w-3.5 h-3.5" />
                                      </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end">
                                      {billsPermission.canEdit && (
                                        <DropdownMenuItem
                                          onClick={() =>
                                            void handleOpenEditBillForm(bill.id)
                                          }
                                          disabled={loading.action}
                                        >
                                          <Edit className="w-3.5 h-3.5 mr-2" />
                                          Edit bill
                                        </DropdownMenuItem>
                                      )}
                                      {billsPermission.canDelete &&
                                        bill.status !== "cancelled" && (
                                          <DropdownMenuItem
                                            onClick={() =>
                                              void handleCancelBill(bill.id)
                                            }
                                            disabled={loading.action}
                                            className="text-destructive focus:text-destructive"
                                          >
                                            <XCircle className="w-3.5 h-3.5 mr-2" />
                                            Cancel bill
                                          </DropdownMenuItem>
                                        )}
                                    </DropdownMenuContent>
                                  </DropdownMenu>
                                )}
                              </div>
                            </TableCell>
                          )}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
                <ListPagination
                  className="mt-3 px-0"
                  currentPage={billPagination.currentPage}
                  itemLabel="bills"
                  onPageChange={billPagination.setCurrentPage}
                  onPageSizeChange={billPagination.setPageSize}
                  pageSize={billPagination.pageSize}
                  totalItems={bills.length}
                />

                {bills.length === 0 && (
                  <div className="text-center py-12">
                    <Receipt className="w-12 h-12 text-muted-foreground/50 mx-auto mb-4" />
                    <p className="text-muted-foreground">
                      {patientFilter
                        ? "No bills found for this search"
                        : "No medicine bills found"}
                    </p>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Create Bill Dialog */}
      <Dialog
        open={isCreateBillDialogOpen}
        onOpenChange={(open) => {
          setIsCreateBillDialogOpen(open);
          if (!open) resetBillForm();
        }}
      >
        <DialogContent className="flex h-[calc(100dvh-1.5rem)] w-[calc(100vw-1.5rem)] max-w-none flex-col gap-0 overflow-hidden rounded-md border border-slate-200 border-t-4 border-t-teal-500 p-0 shadow-2xl sm:h-auto sm:max-h-[94dvh] sm:w-[calc(100vw-2rem)] sm:max-w-5xl">
          <DialogHeader className="shrink-0 border-b border-slate-200 bg-white px-4 py-4 pr-12 text-left sm:px-7 sm:py-5 sm:pr-14">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-teal-600 text-white shadow-sm sm:h-11 sm:w-11">
                <Pill className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <DialogTitle className="truncate text-lg text-slate-950 sm:text-xl">
                  {editingFormBillId
                    ? "Edit Medicine Bill"
                    : "Create Medicine Bill"}
                </DialogTitle>
                <DialogDescription className="mt-1 truncate text-sm">
                  {editingFormBillId
                    ? "Update bill details"
                    : "Enter bill details to create a new medicine bill"}
                </DialogDescription>
              </div>
              <Badge
                variant="outline"
                className="hidden border-amber-200 bg-amber-50 text-amber-700 sm:inline-flex"
              >
                {editingFormBillId ? "Editing" : "Draft"}
              </Badge>
            </div>
          </DialogHeader>

          <div className="min-h-0 flex-1 space-y-0 overflow-y-auto overscroll-contain bg-slate-50/70">
            <section className="space-y-5 bg-white px-4 py-5 sm:px-7 sm:py-6">
              <div className="flex items-start gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-teal-50 text-teal-700">
                  <User className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    Bill Information
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Select the patient and an optional completed appointment.
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              {/* Patient Search */}
              <div className="space-y-1.5">
                <Label
                  htmlFor="medicine-bill-patient"
                  className="text-sm font-medium text-slate-700"
                >
                  Patient{" "}
                  <span className="text-red-600" aria-hidden="true">
                    *
                  </span>
                </Label>
                <div className="relative">
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      id="medicine-bill-patient"
                      ref={patientInputRef}
                      placeholder="Search patient by ID, name, or mobile..."
                      value={patientSearchTerm}
                      aria-invalid={Boolean(formErrors.patient_search)}
                      aria-describedby={
                        formErrors.patient_search
                          ? "medicine-bill-patient-error"
                          : undefined
                      }
                      onChange={(e) => {
                        setPatientSearchTerm(e.target.value);
                        if (!e.target.value) {
                          setBillForm((prev) => ({
                            ...prev,
                            patient_id: "",
                            patient_name: "",
                            patient_phone: "",
                          }));
                          setPrescriptionHistory([]);
                        }
                      }}
                      className={`h-10 bg-white pl-10 text-base sm:text-sm ${
                        formErrors.patient_search
                          ? "border-red-500 focus-visible:ring-red-200"
                          : "border-slate-300"
                      }`}
                    />
                    {patientSearchTerm && (
                      <button
                        type="button"
                        aria-label="Clear patient search"
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                        onClick={() => {
                          setPatientSearchTerm("");
                          setBillForm((prev) => ({
                            ...prev,
                            patient_id: "",
                            patient_name: "",
                            patient_phone: "",
                          }));
                          setAppointments([]);
                          setAppointmentSearchTerm("");
                          setSelectedAppointmentId("");
                          setShowPatientDropdown(false);
                          setShowAppointmentDropdown(false);
                          setPrescriptionHistory([]);
                        }}
                      >
                        <XCircle className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  {showPatientDropdown && patientSearchResults.length > 0 && (
                    <div className="absolute z-10 w-full mt-1 bg-white dark:bg-gray-800 border rounded-md shadow-lg max-h-60 overflow-y-auto">
                      {patientSearchResults.map((patient) => (
                        <div
                          key={patient.id}
                          className="p-3 hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer border-b last:border-b-0"
                          onClick={() => selectPatient(patient)}
                        >
                          <p className="font-medium">
                            {patient.full_name || patient.name} (ID:{" "}
                            {patient.id})
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {patient.phone && `${patient.phone}`}
                            {patient.email && ` | ${patient.email}`}
                            {patient.code && ` | ${patient.code}`}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  {loading.searchPatient && (
                    <div className="absolute z-10 w-full mt-1 bg-white dark:bg-gray-800 border rounded-md shadow-lg p-4 text-center">
                      <Loader2 className="w-4 h-4 animate-spin inline mr-2" />
                      Searching patients...
                    </div>
                  )}
                </div>
                {formErrors.patient_search && (
                  <div
                    id="medicine-bill-patient-error"
                    role="alert"
                    className="mt-1 flex items-center gap-1.5 text-xs font-medium text-red-600"
                  >
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    <p>{formErrors.patient_search}</p>
                  </div>
                )}
                {billForm.patient_name && (
                  <div className="text-sm text-green-600 dark:text-green-400 mt-1">
                    Selected: {billForm.patient_name} (ID: {billForm.patient_id}
                    ) {billForm.patient_phone && `(${billForm.patient_phone})`}
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <Label
                  htmlFor="medicine-bill-appointment"
                  className="text-sm font-medium text-slate-700"
                >
                  Appointment{" "}
                  <span className="font-normal text-slate-500">(Optional)</span>
                </Label>
                <div className="relative">
                  <Input
                    id="medicine-bill-appointment"
                    placeholder="Type date or appointment ID"
                    value={appointmentSearchTerm}
                    onFocus={() => {
                      if (billForm.patient_id) setShowAppointmentDropdown(true);
                    }}
                    onChange={(e) => {
                      const value = e.target.value;
                      setAppointmentSearchTerm(value);
                      setSelectedAppointmentId("");
                      setShowAppointmentDropdown(Boolean(billForm.patient_id));
                      if (!value.trim() && billForm.patient_id) {
                        void fetchPrescriptionHistory(billForm.patient_id);
                      }
                    }}
                    className={`h-10 border-slate-300 bg-white text-base sm:text-sm ${
                      appointmentSearchTerm ? "pr-10" : ""
                    }`}
                  />
                  {appointmentSearchTerm && (
                    <button
                      type="button"
                      aria-label="Clear appointment search"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      onClick={() => {
                        setAppointmentSearchTerm("");
                        setSelectedAppointmentId("");
                        setShowAppointmentDropdown(false);
                        if (billForm.patient_id) {
                          void fetchPrescriptionHistory(billForm.patient_id);
                        }
                      }}
                    >
                      <XCircle className="w-4 h-4" />
                    </button>
                  )}
                  {showAppointmentDropdown && billForm.patient_id && (
                    <div className="absolute z-10 w-full mt-1 bg-white dark:bg-gray-800 border rounded-md shadow-lg max-h-60 overflow-y-auto">
                      {filteredAppointments.length > 0 ? (
                        filteredAppointments.map((appt) => (
                          <div
                            key={String(appt.id)}
                            className="p-3 hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer border-b last:border-b-0"
                            onClick={() => {
                              setAppointmentSearchTerm(
                                formatAppointmentLabel(appt),
                              );
                              setSelectedAppointmentId(String(appt.id));
                              setShowAppointmentDropdown(false);
                              if (billForm.patient_id) {
                                void fetchPrescriptionHistory(
                                  billForm.patient_id,
                                  String(appt.id),
                                );
                              }
                            }}
                          >
                            <p className="font-medium">Appt ID: {appt.id}</p>
                            <p className="text-sm text-muted-foreground">
                              {appt.appointment_date || "-"}{" "}
                              {appt.appointment_time || ""}
                            </p>
                          </div>
                        ))
                      ) : (
                        <div className="p-3 text-sm text-muted-foreground">
                          No completed appointment found
                        </div>
                      )}
                    </div>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  Only completed appointments are shown
                </p>
              </div>
            </div>
            </section>

            <section className="border-y border-slate-200 bg-slate-50 px-4 py-4 sm:px-7">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <FileText
                    className="h-4 w-4 text-teal-700"
                    aria-hidden="true"
                  />
                  <p className="text-sm font-semibold text-slate-900">
                    Prescription History
                  </p>
                </div>
                {billForm.patient_id && (
                  <Badge
                    variant="secondary"
                    className="h-6 bg-white text-slate-600"
                  >
                    {prescriptionTotal}{" "}
                    {prescriptionTotal === 1 ? "record" : "records"}
                  </Badge>
                )}
              </div>
              {!billForm.patient_id && (
                <p className="mt-2 pl-6 text-sm text-slate-500">
                  Select patient to view prescription history.
                </p>
              )}
              {prescriptionLoading && (
                <p className="mt-2 pl-6 text-sm text-slate-500">
                  Loading prescription history...
                </p>
              )}
              {billForm.patient_id &&
                !prescriptionLoading &&
                prescriptionHistory.length === 0 && (
                  <p className="mt-2 pl-6 text-sm text-slate-500">
                    No prescription history found.
                  </p>
                )}
              {prescriptionHistory.map((prescription) => (
                <div
                  key={prescription.id}
                  className="mt-3 rounded-md border border-slate-200 bg-white p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium">
                      Prescription #{prescription.id}
                    </p>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        void applyPrescriptionToBill(prescription)
                      }
                    >
                      {String(billForm.prescription_id) ===
                      String(prescription.id)
                        ? "Applied"
                        : "Use Prescription"}
                    </Button>
                  </div>
                  <div className="mt-1 grid gap-1 text-xs text-slate-500 sm:grid-cols-2">
                    <p>
                      Appointment Date:{" "}
                      <span className="font-medium text-slate-700">
                        {prescription.appointment_date
                          ? format(
                              new Date(prescription.appointment_date),
                              "dd MMM yyyy",
                            )
                          : "-"}
                        {prescription.appointment_time
                          ? ` at ${prescription.appointment_time}`
                          : ""}
                      </span>
                    </p>
                    <p>
                      Prescribed On:{" "}
                      <span className="font-medium text-slate-700">
                        {prescription.created_at
                          ? format(
                              new Date(prescription.created_at),
                              "dd MMM yyyy",
                            )
                          : "-"}
                      </span>
                    </p>
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground">
                    Appointment ID: {prescription.appointment_id ?? "-"}
                  </p>
                  <p className="text-sm mt-1">
                    Diagnosis: {prescription.diagnosis || "-"}
                  </p>
                  <p className="text-sm">
                    Advice: {prescription.advice || "-"}
                  </p>
                  <p className="text-xs mt-2 text-muted-foreground">
                    Medicines:
                  </p>
                  {prescription.items?.length ? (
                    <div className="mt-2 space-y-2">
                      {prescription.items.map((item, idx) => (
                        <div
                          key={`${item.id}-${idx}`}
                          className={`rounded-md border p-2 text-xs ${
                            item.medicine_id
                              ? "bg-muted/30"
                              : "bg-amber-50 border-amber-300 dark:bg-amber-950/20 dark:border-amber-700"
                          }`}
                        >
                          <p className="font-medium text-sm">
                            {item.medicine_name}
                          </p>
                          {!item.medicine_id && (
                            <p className="text-amber-700 dark:text-amber-400 font-medium mt-1">
                              Custom medicine - Not available on our medical
                              store
                            </p>
                          )}
                          <p className="text-muted-foreground">
                            Dosage: {item.dosage || "-"} | Frequency:{" "}
                            {item.frequency || "-"} | Duration:{" "}
                            {item.duration || "-"}
                          </p>
                          <p className="text-muted-foreground">
                            Quantity: {item.quantity ?? "-"} | Instruction:{" "}
                            {item.instruction || "-"}
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm">-</p>
                  )}
                </div>
              ))}
              <ListPagination
                className="mt-3 border-slate-200 px-0 pb-0"
                currentPage={prescriptionPage}
                itemLabel="prescriptions"
                onPageChange={(page) =>
                  void fetchPrescriptionHistory(
                    billForm.patient_id,
                    selectedAppointmentId || undefined,
                    page,
                  )
                }
                pageSize={DEFAULT_PAGE_SIZE}
                totalItems={prescriptionTotal}
              />
            </section>

            <section className="space-y-4 bg-white px-4 py-5 sm:px-7 sm:py-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-emerald-50 text-emerald-700">
                    <Pill className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      Medicine Bill Items
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Add medicines manually or apply a prescription.
                    </p>
                  </div>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={addMedicineRow}
                  className="h-9 border-slate-300 bg-white"
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Add Medicine
                </Button>
              </div>

              {billForm.items.length === 0 ? (
                <div className="flex min-h-16 items-center justify-center rounded-md border border-dashed border-slate-300 bg-slate-50 px-4 text-center">
                  <p className="text-sm text-slate-500">
                    No medicines added
                  </p>
                </div>
              ) : (
                <>
                  <div className="space-y-3 md:hidden">
                    {billForm.items.map((item, index) => (
                      <div
                        key={`${item.medicine_id}-${index}`}
                        className="space-y-3 rounded-md border border-slate-200 bg-slate-50 p-3 sm:p-4"
                      >
                        {!item.medicine_id && (
                          <p className="text-[11px] text-amber-700 dark:text-amber-400 font-medium">
                            Not available on our medical store
                          </p>
                        )}
                        <div className="relative">
                          <Label className="text-xs font-medium text-slate-600">
                            Medicine
                          </Label>
                          <Input
                            placeholder="Search medicine by name or ID"
                            value={
                              medicineSearchByRow[index] ??
                              item.medicine_name ??
                              item.name ??
                              ""
                            }
                            onFocus={() =>
                              setShowMedicineSuggestionsByRow((prev) => ({
                                ...prev,
                                [index]: true,
                              }))
                            }
                            onChange={(e) => {
                              const value = e.target.value;
                              setMedicineSearchByRow((prev) => ({
                                ...prev,
                                [index]: value,
                              }));
                              updateMedicineRow(index, "medicine_name", value);
                              void searchMedicines(value, index);
                              setShowMedicineSuggestionsByRow((prev) => ({
                                ...prev,
                                [index]: true,
                              }));
                            }}
                            className="mt-1 h-10 bg-white px-3 text-base sm:text-sm"
                          />
                          {showMedicineSuggestionsByRow[index] &&
                            (medicineSuggestionsByRow[index] || []).length >
                              0 && (
                              <div className="absolute z-20 mt-1 w-full bg-white dark:bg-gray-800 border rounded-md shadow max-h-48 overflow-y-auto">
                                {(medicineSuggestionsByRow[index] || []).map(
                                  (m) => (
                                    <button
                                      type="button"
                                      key={`${m.id}-${index}`}
                                      className="w-full text-left p-2 hover:bg-gray-100 dark:hover:bg-gray-700 border-b last:border-b-0"
                                      onClick={() =>
                                        selectMedicineForRow(index, m)
                                      }
                                    >
                                      <p className="text-sm font-medium">
                                        {m.name} (ID: {m.id})
                                      </p>
                                      <p className="text-xs text-muted-foreground">
                                        Unit Price: ₹
                                        {Number(m.unit_price || 0).toFixed(2)}
                                      </p>
                                    </button>
                                  ),
                                )}
                              </div>
                            )}
                        </div>
                        <div className="grid grid-cols-2 gap-3 min-[480px]:grid-cols-3">
                          <div>
                            <Label className="text-xs font-medium text-slate-600">
                              Qty
                            </Label>
                            <Input
                              type="number"
                              min="0"
                              className="mt-1 h-10 bg-white px-3 text-base sm:text-sm"
                              value={item.quantity}
                              onChange={(e) =>
                                updateMedicineRow(
                                  index,
                                  "quantity",
                                  Number(e.target.value || 0),
                                )
                              }
                            />
                          </div>
                          <div>
                            <Label className="text-xs font-medium text-slate-600">
                              Price
                            </Label>
                            <Input
                              type="number"
                              min="0"
                              step="0.01"
                              className="mt-1 h-10 bg-white px-3 text-base sm:text-sm"
                              value={item.unit_price}
                              onChange={(e) =>
                                updateMedicineRow(
                                  index,
                                  "unit_price",
                                  Number(e.target.value || 0),
                                )
                              }
                            />
                          </div>
                          <div>
                            <Label className="text-xs font-medium text-slate-600">
                              Total
                            </Label>
                            <div className="mt-1 flex h-10 items-center rounded-md border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-800">
                              ₹{Number(item.total_price || 0).toFixed(2)}
                            </div>
                          </div>
                        </div>
                        <div className="flex justify-end border-t border-slate-200 pt-2">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            aria-label={`Remove medicine row ${index + 1}`}
                            onClick={() => removeMedicineRow(index)}
                          >
                            <XCircle className="w-4 h-4 text-red-500" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="hidden md:block rounded-md border overflow-x-hidden">
                    <Table className="text-xs">
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-[46%]">Medicine</TableHead>
                          <TableHead className="w-[12%]">Qty</TableHead>
                          <TableHead className="w-[16%]">Price</TableHead>
                          <TableHead className="w-[18%]">Total</TableHead>
                          <TableHead className="w-[8%]">X</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {billForm.items.map((item, index) => (
                          <TableRow key={`${item.medicine_id}-${index}`}>
                            <TableCell className="py-2">
                              <div className="relative w-full min-w-0">
                                {!item.medicine_id && (
                                  <p className="text-[11px] text-amber-700 dark:text-amber-400 mb-1 font-medium">
                                    Not available on our medical store
                                  </p>
                                )}
                                <Input
                                  placeholder="Search medicine by name or ID"
                                  value={
                                    medicineSearchByRow[index] ??
                                    item.medicine_name ??
                                    item.name ??
                                    ""
                                  }
                                  onFocus={() =>
                                    setShowMedicineSuggestionsByRow((prev) => ({
                                      ...prev,
                                      [index]: true,
                                    }))
                                  }
                                  onChange={(e) => {
                                    const value = e.target.value;
                                    setMedicineSearchByRow((prev) => ({
                                      ...prev,
                                      [index]: value,
                                    }));
                                    updateMedicineRow(
                                      index,
                                      "medicine_name",
                                      value,
                                    );
                                    void searchMedicines(value, index);
                                    setShowMedicineSuggestionsByRow((prev) => ({
                                      ...prev,
                                      [index]: true,
                                    }));
                                  }}
                                  className="h-7 text-xs px-2"
                                />
                                {showMedicineSuggestionsByRow[index] &&
                                  (medicineSuggestionsByRow[index] || [])
                                    .length > 0 && (
                                    <div className="absolute z-20 mt-1 w-full bg-white dark:bg-gray-800 border rounded-md shadow max-h-48 overflow-y-auto">
                                      {(
                                        medicineSuggestionsByRow[index] || []
                                      ).map((m) => (
                                        <button
                                          type="button"
                                          key={`${m.id}-${index}`}
                                          className="w-full text-left p-2 hover:bg-gray-100 dark:hover:bg-gray-700 border-b last:border-b-0"
                                          onClick={() =>
                                            selectMedicineForRow(index, m)
                                          }
                                        >
                                          <p className="text-sm font-medium">
                                            {m.name} (ID: {m.id})
                                          </p>
                                          <p className="text-xs text-muted-foreground">
                                            Unit Price: ₹
                                            {Number(m.unit_price || 0).toFixed(
                                              2,
                                            )}
                                          </p>
                                        </button>
                                      ))}
                                    </div>
                                  )}
                              </div>
                            </TableCell>
                            <TableCell className="py-2">
                              <Input
                                type="number"
                                min="0"
                                className="w-14 h-7 text-xs px-1"
                                value={item.quantity}
                                onChange={(e) =>
                                  updateMedicineRow(
                                    index,
                                    "quantity",
                                    Number(e.target.value || 0),
                                  )
                                }
                              />
                            </TableCell>
                            <TableCell className="py-2">
                              <Input
                                type="number"
                                min="0"
                                step="0.01"
                                className="w-20 h-7 text-xs px-1"
                                value={item.unit_price}
                                onChange={(e) =>
                                  updateMedicineRow(
                                    index,
                                    "unit_price",
                                    Number(e.target.value || 0),
                                  )
                                }
                              />
                            </TableCell>
                            <TableCell className="font-medium py-2 whitespace-nowrap">
                              ₹{Number(item.total_price || 0).toFixed(2)}
                            </TableCell>
                            <TableCell className="py-2">
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7"
                                onClick={() => removeMedicineRow(index)}
                              >
                                <XCircle className="w-4 h-4 text-red-500" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </>
              )}
            </section>

            <section className="space-y-5 border-t border-slate-200 bg-slate-50 px-4 py-5 sm:px-7 sm:py-6">
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-blue-50 text-blue-700">
                  <CreditCard className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    Amount & Payment
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Review totals and record the payment details.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 lg:grid-cols-4">
                <div className="space-y-1.5">
                  <Label
                    htmlFor="medicine-bill-subtotal"
                    className="text-sm font-medium text-slate-700"
                  >
                    Subtotal
                  </Label>
                  <Input
                    id="medicine-bill-subtotal"
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0.00"
                    value={billForm.subtotal}
                    aria-invalid={Boolean(formErrors.subtotal)}
                    aria-describedby={
                      formErrors.subtotal
                        ? "medicine-bill-subtotal-error"
                        : undefined
                    }
                    onChange={(e) =>
                      handleBillFieldChange("subtotal", e.target.value)
                    }
                    className={
                      formErrors.subtotal
                        ? "h-10 border-red-500 bg-white text-base focus-visible:ring-red-200 sm:text-sm"
                        : "h-10 border-slate-300 bg-white text-base sm:text-sm"
                    }
                  />
                  {formErrors.subtotal && (
                    <p
                      id="medicine-bill-subtotal-error"
                      role="alert"
                      className="flex items-center gap-1.5 text-xs font-medium text-red-600"
                    >
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      {formErrors.subtotal}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label className="text-sm font-medium text-slate-700">
                    Discount Amount
                  </Label>
                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0.00"
                    value={billForm.discount_amount}
                    onChange={(e) =>
                      setBillForm((prev) => ({
                        ...prev,
                        discount_amount: e.target.value,
                      }))
                    }
                    className="h-10 border-slate-300 bg-white text-base sm:text-sm"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-sm font-medium text-slate-700">
                    Tax Amount
                  </Label>
                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0.00"
                    value={billForm.tax_amount}
                    onChange={(e) =>
                      setBillForm((prev) => ({
                        ...prev,
                        tax_amount: e.target.value,
                      }))
                    }
                    className="h-10 border-slate-300 bg-white text-base sm:text-sm"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label
                    htmlFor="medicine-bill-total"
                    className="text-sm font-medium text-slate-700"
                  >
                    Total Amount{" "}
                    <span className="text-red-600" aria-hidden="true">
                      *
                    </span>
                  </Label>
                  <Input
                    id="medicine-bill-total"
                    ref={totalAmountInputRef}
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0.00"
                    value={billForm.total_amount}
                    aria-invalid={Boolean(formErrors.total_amount)}
                    aria-describedby={
                      formErrors.total_amount
                        ? "medicine-bill-total-error"
                        : undefined
                    }
                    onChange={(e) =>
                      handleBillFieldChange("total_amount", e.target.value)
                    }
                    className={
                      formErrors.total_amount
                        ? "h-10 border-red-500 bg-white text-base focus-visible:ring-red-200 sm:text-sm"
                        : "h-10 border-slate-300 bg-white text-base sm:text-sm"
                    }
                  />
                  {formErrors.total_amount && (
                    <p
                      id="medicine-bill-total-error"
                      role="alert"
                      className="flex items-center gap-1.5 text-xs font-medium text-red-600"
                    >
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      {formErrors.total_amount}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label
                    htmlFor="medicine-bill-paid"
                    className="text-sm font-medium text-slate-700"
                  >
                    Paid Amount
                  </Label>
                  <Input
                    id="medicine-bill-paid"
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0.00"
                    value={billForm.paid_amount}
                    aria-invalid={Boolean(formErrors.paid_amount)}
                    aria-describedby={
                      formErrors.paid_amount
                        ? "medicine-bill-paid-error"
                        : undefined
                    }
                    onChange={(e) =>
                      handleBillFieldChange("paid_amount", e.target.value)
                    }
                    className={
                      formErrors.paid_amount
                        ? "h-10 border-red-500 bg-white text-base focus-visible:ring-red-200 sm:text-sm"
                        : "h-10 border-slate-300 bg-white text-base sm:text-sm"
                    }
                  />
                  {formErrors.paid_amount && (
                    <p
                      id="medicine-bill-paid-error"
                      role="alert"
                      className="flex items-center gap-1.5 text-xs font-medium text-red-600"
                    >
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      {formErrors.paid_amount}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label className="text-sm font-medium text-slate-700">
                    Payment Method
                  </Label>
                  <Select
                    value={billForm.payment_method}
                    onValueChange={(value) =>
                      setBillForm((prev) => ({
                        ...prev,
                        payment_method: value,
                      }))
                    }
                  >
                    <SelectTrigger className="h-10 border-slate-300 bg-white text-base sm:text-sm">
                      <SelectValue placeholder="Select method" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="cash">Cash</SelectItem>
                      <SelectItem value="card">Card</SelectItem>
                      <SelectItem value="upi">UPI</SelectItem>
                      <SelectItem value="online">Online</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-sm font-medium text-slate-700">
                    Status
                  </Label>
                  <Select
                    value={billForm.status}
                    onValueChange={(value) =>
                      setBillForm((prev) => ({
                        ...prev,
                        status: value,
                      }))
                    }
                  >
                    <SelectTrigger className="h-10 border-slate-300 bg-white text-base sm:text-sm">
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="partial">Partial</SelectItem>
                      <SelectItem value="paid">Paid</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </section>
          </div>

          <div className="flex shrink-0 flex-col gap-3 border-t border-slate-200 bg-white px-4 py-3 min-[480px]:flex-row min-[480px]:items-center min-[480px]:justify-between sm:px-7 sm:py-4">
            <div className="flex w-full items-baseline justify-between gap-3 min-[480px]:w-auto min-[480px]:justify-start">
              <span className="text-xs font-medium uppercase text-slate-500">
                Amount due
              </span>
              <span className="text-lg font-bold text-slate-950">
                ₹
                {Math.max(
                  Number(billForm.total_amount || 0) -
                    Number(billForm.paid_amount || 0),
                  0,
                ).toFixed(2)}
              </span>
            </div>
            <div className="grid w-full grid-cols-2 gap-2 min-[480px]:ml-auto min-[480px]:flex min-[480px]:w-auto min-[480px]:justify-end">
              <Button
                type="button"
                variant="outline"
                className="h-10 w-full border-slate-300 px-3 min-[480px]:w-auto min-[480px]:min-w-24"
                onClick={() => setIsCreateBillDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={() => void handleCreateBill()}
                disabled={loading.action}
                className="h-10 w-full bg-teal-600 px-3 text-white hover:bg-teal-700 min-[480px]:w-auto min-[480px]:min-w-32"
              >
                {loading.action ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {editingFormBillId ? "Updating..." : "Creating..."}
                  </>
                ) : editingFormBillId ? (
                  "Update Bill"
                ) : (
                  "Create Bill"
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* View Bill Dialog */}
      <Dialog
        open={isViewBillDialogOpen}
        onOpenChange={setIsViewBillDialogOpen}
      >
        <DialogContent className="flex h-[calc(100dvh-1.5rem)] w-[calc(100vw-1.5rem)] max-w-none flex-col gap-0 overflow-hidden rounded-md border border-slate-200 border-t-4 border-t-teal-500 p-0 shadow-2xl sm:h-auto sm:max-h-[94dvh] sm:w-[calc(100vw-2rem)] sm:max-w-5xl">
          <DialogHeader className="shrink-0 border-b border-slate-200 bg-white px-4 py-4 pr-12 text-left sm:px-6 sm:py-5 sm:pr-14">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-teal-600 text-white">
                <Pill className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <DialogTitle className="text-lg text-slate-950 sm:text-xl">
                  Medicine Invoice
                </DialogTitle>
                <DialogDescription className="mt-1 truncate">
                  {viewedBill?.bill_number || `Bill #${viewedBill?.id || "-"}`}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          {viewedBill && (
            <div className="min-h-0 flex-1 overflow-y-auto bg-slate-100 p-3 sm:p-6">
              <MedicineBillPrint ref={medicineInvoiceRef} bill={viewedBill} />
            </div>
          )}

          <div className="flex shrink-0 flex-col gap-2 border-t border-slate-200 bg-white px-4 py-3 min-[480px]:flex-row min-[480px]:items-center min-[480px]:justify-between sm:px-6 sm:py-4">
            <Button
              type="button"
              variant="outline"
              className="h-10 w-full border-slate-300 text-slate-700 min-[480px]:w-auto"
              onClick={() => {
                setIsViewBillDialogOpen(false);
                setViewedBill(null);
              }}
            >
              <XCircle className="mr-2 h-4 w-4" aria-hidden="true" />
              Close
            </Button>
            <div className="grid w-full grid-cols-2 gap-2 min-[480px]:w-auto min-[480px]:flex">
              <Button
                type="button"
                variant="outline"
                permissionIgnore
                className="h-10 border-teal-200 bg-teal-50 px-2 text-teal-800 hover:bg-teal-100 hover:text-teal-900 sm:px-4"
                disabled={loading.action || !viewedBill}
                onClick={handlePrintBillTemplate}
              >
                <Printer className="mr-2 h-4 w-4" aria-hidden="true" />
                Print Bill
              </Button>
              <Button
                type="button"
                permissionIgnore
                className="h-10 bg-teal-600 px-2 text-white shadow-sm hover:bg-teal-700 sm:px-4"
                disabled={loading.action || !viewedBill?.id}
                onClick={() =>
                  viewedBill?.id && void handleDownloadBill(viewedBill.id)
                }
              >
                <Download className="mr-2 h-4 w-4" aria-hidden="true" />
                Download PDF
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Notes Dialog */}
      <Dialog
        open={isEditNotesDialogOpen}
        onOpenChange={setIsEditNotesDialogOpen}
      >
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Edit Bill</DialogTitle>
            <DialogDescription>
              Update bill details for bill{" "}
              {editingBill?.bill_number || editingBill?.id}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Discount Amount</Label>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={editedDiscountAmount}
                  onChange={(e) => setEditedDiscountAmount(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>Tax Amount</Label>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={editedTaxAmount}
                  onChange={(e) => setEditedTaxAmount(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>Paid Amount</Label>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={editedPaidAmount}
                  onChange={(e) => setEditedPaidAmount(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>Payment Method</Label>
                <Select
                  value={editedPaymentMethod}
                  onValueChange={setEditedPaymentMethod}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="cash">Cash</SelectItem>
                    <SelectItem value="card">Card</SelectItem>
                    <SelectItem value="upi">UPI</SelectItem>
                    <SelectItem value="online">Online</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label>Status</Label>
                <Select value={editedStatus} onValueChange={setEditedStatus}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="partial">Partial</SelectItem>
                    <SelectItem value="paid">Paid</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Notes</Label>
              <textarea
                placeholder="Enter bill notes..."
                value={editedNotes}
                onChange={(e) => setEditedNotes(e.target.value)}
                className="w-full min-h-24 p-2 border rounded-md"
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setIsEditNotesDialogOpen(false);
                setEditingBill(null);
                setEditedNotes("");
                setEditedDiscountAmount("0");
                setEditedTaxAmount("0");
                setEditedPaidAmount("0");
                setEditedPaymentMethod("cash");
                setEditedStatus("pending");
              }}
            >
              Cancel
            </Button>
            <Button
              onClick={() => void handleUpdateBillNotes()}
              disabled={loading.action}
            >
              {loading.action ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                "Save Changes"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Record Payment Dialog */}
      <Dialog
        open={isRecordPaymentDialogOpen}
        onOpenChange={setIsRecordPaymentDialogOpen}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Record Payment</DialogTitle>
            <DialogDescription>
              Record payment for bill{" "}
              {editingBill?.bill_number || editingBill?.id}
            </DialogDescription>
          </DialogHeader>

          {editingBill && (
            <div className="space-y-4 py-4">
              <div className="grid grid-cols-2 gap-4 p-3 rounded-lg bg-muted/20">
                <div>
                  <p className="text-xs text-muted-foreground">Total Amount</p>
                  <p className="font-semibold">
                    ₹{Number(editingBill.total_amount || 0).toFixed(2)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Already Paid</p>
                  <p className="font-semibold">
                    ₹{Number(editingBill.paid_amount || 0).toFixed(2)}
                  </p>
                </div>
                <div className="col-span-2">
                  <p className="text-xs text-muted-foreground">Remaining</p>
                  <p className="font-semibold text-lg">
                    ₹
                    {(
                      Number(editingBill.total_amount || 0) -
                      Number(editingBill.paid_amount || 0)
                    ).toFixed(2)}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Payment Amount *</Label>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  value={paymentInput}
                  onChange={(e) => setPaymentInput(e.target.value)}
                />
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setIsRecordPaymentDialogOpen(false);
                setEditingBill(null);
                setPaymentInput("");
              }}
            >
              Cancel
            </Button>
            <Button
              onClick={() => void handleRecordPayment()}
              disabled={loading.action}
            >
              {loading.action ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Recording...
                </>
              ) : (
                "Record Payment"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
