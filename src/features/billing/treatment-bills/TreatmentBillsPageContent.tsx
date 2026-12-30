import { API_ORIGIN, API_ROOT } from "@/config/api";
import {
  DEFAULT_PAGE_SIZE,
  PAGINATION_VISIBILITY_THRESHOLD,
} from "@/config/pagination";
import {
  useState,
  useEffect,
  useRef,
  useCallback,
  type KeyboardEvent,
} from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { useSearchParams } from "react-router-dom";
import { useObjectPermission } from "@/features/permissions/useObjectPermission";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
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
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useAuth } from "@/contexts/AuthContext";
import { SearchableDropdown } from "@/components/landing/doctorSearch";
import {
  masterDataService,
  type MasterDataItem,
} from "@/services/api/masterDataService";
import {
  Receipt,
  Plus,
  MoreVertical,
  Trash2,
  Download,
  Mail,
  MessageCircle,
  X,
  FileText,
  CreditCard,
  AlertCircle,
  CheckCircle,
  Clock,
  Printer,
  ChevronDown,
  Settings2,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Eye,
  Search,
  Tag,
} from "lucide-react";
import { RefreshButton } from "@/components/common/RefreshButton";
import { format } from "date-fns";
import { toast } from "@/hooks/use-toast";
import { BillingColumnSelector } from "@/features/billing/components/BillingColumnSelector";
import { ListPagination } from "@/components/ui/list-pagination";
import { useClinicBranding } from "@/components/layout/sidebar/useClinicBranding";
import {
  blobToDataUrl,
  printWindowWhenImagesReady,
} from "@/features/billing/utils/invoiceImage";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface BillItem {
  id?: string | number;
  service_id?: number | null;
  billing_category_id?: number | null;
  billing_category_name?: string | null;
  service_name: string;
  service_code: string;
  quantity: number;
  unit_price: number;
  discount_pct: number;
  tax_pct: number;
  total_price: number;
}

interface TreatmentBill {
  id?: string | number;
  clinic_id: number;
  patient_id: string;
  phone: string;
  appointment_id: string;
  created_by?: string;
  subtotal: number;
  discount_amount: number;
  tax_amount: number;
  total_amount: number;
  paid_amount: number;
  payment_method: string;
  status: "pending" | "partial" | "paid" | "cancelled";
  description: string;
  items: BillItem[];
  created_at?: string;
  updated_at?: string;
  patient_name?: string;
  patient_code?: string;
  appointment_date?: string;
  bill_number?: string;
  accountant_name?: string;
  patient_phone?: string;
  clinic_name?: string;
  clinic_address?: string;
  clinic_city?: string;
  clinic_state?: string;
  clinic_postal_code?: string;
  clinic_phone?: string;
  clinic_email?: string;
  clinic_logo_url?: string;
  doctor_name?: string;
  appointment_time?: string;
}

interface Patient {
  id: string;
  full_name: string;
  email: string;
  phone?: string | null;
  patient_code?: string | null;
}

interface Appointment {
  id: string;
  appointment_date: string;
  appointment_time: string;
  patient_id?: string;
  patient_name?: string;
  status?: string;
}

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

interface PrescriptionHistory {
  id: number;
  appointment_id?: string | number;
  appointment_date?: string;
  appointment_time?: string;
  consultation_fee?: number;
  created_at?: string;
  diagnosis?: string;
  advice?: string;
  items?: Array<{
    id: number;
    medicine_name: string;
    dosage?: string;
    frequency?: string;
    duration?: string;
  }>;
}

interface PaginationInfo {
  total: number;
  page: number;
  limit: number;
}

type BillFormErrors = Partial<
  Record<"patient_id" | "appointment_id" | "amount", string>
>;

const columnDefinitions = [
  { key: "bill_id", label: "Bill ID", defaultVisible: false },
  { key: "bill_number", label: "Bill Number", defaultVisible: true },
  { key: "patient_name", label: "Patient Name", defaultVisible: true },
  { key: "phone", label: "Patient Phone", defaultVisible: true },
  { key: "patient_code", label: "Patient Code", defaultVisible: false },
  { key: "total_amount", label: "Total Amount", defaultVisible: true },
  { key: "paid_amount", label: "Paid Amount", defaultVisible: false },
  { key: "pending_amount", label: "Pending Amount", defaultVisible: false },
  { key: "status", label: "Status", defaultVisible: true },
  { key: "payment_method", label: "Payment Method", defaultVisible: true },
  { key: "created_at", label: "Date", defaultVisible: true },
  { key: "accountant_name", label: "Accountant", defaultVisible: false },
  { key: "appointment_id", label: "Appointment ID", defaultVisible: false },
  { key: "actions", label: "Actions", defaultVisible: true },
];

export default function TreatmentBills() {
  const [searchParams] = useSearchParams();
  const dashboardClinicId = String(searchParams.get("clinic_id") || "").trim();
  const dashboardBillDate = String(searchParams.get("date") || "").trim();
  const dashboardBillDateFrom = String(searchParams.get("date_from") || "").trim();
  const dashboardBillDateTo = String(searchParams.get("date_to") || "").trim();
  const { token, isLoading, user, role, activeClinicId, activeClinic } =
    useAuth();
  const [loading, setLoading] = useState(false);
  const [billsLoading, setBillsLoading] = useState(false);
  const [bills, setBills] = useState<TreatmentBill[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [patientSearchTerm, setPatientSearchTerm] = useState("");
  const [appointmentSearchTerm, setAppointmentSearchTerm] = useState("");
  const [showPatientResults, setShowPatientResults] = useState(false);
  const [showAppointmentResults, setShowAppointmentResults] = useState(false);
  const [prescriptionHistory, setPrescriptionHistory] = useState<
    PrescriptionHistory[]
  >([]);
  const [prescriptionPage, setPrescriptionPage] = useState(1);
  const [prescriptionTotal, setPrescriptionTotal] = useState(0);
  const [prescriptionLoading, setPrescriptionLoading] = useState(false);
  const [paidAmountInput, setPaidAmountInput] = useState<string>("");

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

  const currentRole = String(
    role ||
      user?.roleName ||
      user?.role_name ||
      sessionStorage.getItem("role") ||
      "",
  )
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");

  const clinicId = String(
    activeClinicId ??
      activeClinic?.id ??
      user?.clinicId ??
      user?.clinic_id ??
      sessionStorage.getItem("activeClinicId") ??
      sessionStorage.getItem("clinic_id") ??
      "",
  ).trim();
  const [selectedClinicId, setSelectedClinicId] = useState<string>(
    dashboardClinicId || clinicId,
  );
  const [clinicOptions, setClinicOptions] = useState<
    Array<{ id: string; name: string }>
  >([]);
  const resolvedClinicId = Number.parseInt(selectedClinicId || clinicId, 10);
  const loggedInUserId = String(
    user?.user_id || sessionStorage.getItem("user_id") || "",
  ).trim();

  // Modal state
  const [billModalOpen, setBillModalOpen] = useState(false);
  const [viewBillModalOpen, setViewBillModalOpen] = useState(false);
  const [editingBillId, setEditingBillId] = useState<string | null>(null);
  const [selectedBill, setSelectedBill] = useState<TreatmentBill | null>(null);
  const [invoiceLogoPreviewUrl, setInvoiceLogoPreviewUrl] = useState("");
  const invoiceBranding = useClinicBranding({
    activeClinic,
    activeClinicId:
      selectedBill?.clinic_id || selectedClinicId || activeClinicId,
    normalizedRole: currentRole,
    user,
  });
  const invoiceClinicLogo = String(
    invoiceLogoPreviewUrl ||
      selectedBill?.clinic_logo_url ||
      invoiceBranding.clinicLogoPreviewUrl ||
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

  // Search and filter
  const [billSearch, setBillSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState(
    String(searchParams.get("status") || "all").trim().toLowerCase(),
  );

  // Form state
  // Initial useState and resetBillForm — add phone: ""
  const [billFormData, setBillFormData] = useState<TreatmentBill>({
    clinic_id: Number.isFinite(resolvedClinicId) ? resolvedClinicId : 0,
    patient_id: "",
    phone: "", // ← add this
    appointment_id: "",
    created_by: loggedInUserId,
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
  const [billFormErrors, setBillFormErrors] = useState<BillFormErrors>({});
  const patientInputRef = useRef<HTMLInputElement>(null);
  const appointmentInputRef = useRef<HTMLInputElement>(null);
  const consultantFeeInputRef = useRef<HTMLInputElement>(null);
  const billInvoiceRef = useRef<HTMLDivElement>(null);

  const [itemInput, setItemInput] = useState<BillItem>({
    service_id: null,
    billing_category_id: null,
    billing_category_name: null,
    service_name: "",
    service_code: "",
    quantity: 1,
    unit_price: 0,
    discount_pct: 0,
    tax_pct: 0,
    total_price: 0,
  });
  const [serviceCatalog, setServiceCatalog] = useState<MasterDataItem[]>([]);
  const [selectedServiceId, setSelectedServiceId] = useState("");

  useEffect(() => {
    if (!billModalOpen) return;
    let cancelled = false;
    const loadServices = async () => {
      try {
        const list = await masterDataService.list("services", {
          clinicId: Number.isFinite(resolvedClinicId) ? resolvedClinicId : null,
        });
        if (!cancelled) setServiceCatalog(list);
      } catch {
        // Non-blocking fallback when user lacks master_data read permission
      }
    };
    void loadServices();
    return () => {
      cancelled = true;
    };
  }, [billModalOpen, resolvedClinicId]);

  const [paymentInput, setPaymentInput] = useState("");
  const [cancelReason, setCancelReason] = useState("");
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [showPaymentDialog, setShowPaymentDialog] = useState(false);
  const [showServiceItemForm, setShowServiceItemForm] = useState(false);
  const [selectedBillForAction, setSelectedBillForAction] = useState<
    string | null
  >(null);
  const hasInitializedSearchRef = useRef(false);

  const billPermission = useObjectPermission("Treatment Billing");
  const canViewBills = billPermission.canView;
  const canAddBill = billPermission.canAdd;
  const canEditBill = billPermission.canEdit;
  const canDeleteBill = billPermission.canDelete;
  const canRecordPayment = billPermission.canExecute;
  const canLoadBillLookups = canAddBill || canEditBill;

  // Toggle column visibility
  const toggleColumn = (columnKey: string) => {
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

  // Helper function to calculate pending amount
  const getPendingAmount = (bill: TreatmentBill) => {
    return (bill.total_amount || 0) - (bill.paid_amount || 0);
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

  useEffect(() => {
    const raw = sessionStorage.getItem("clinics") || "[]";
    const rows = JSON.parse(raw);
    const mapped = (Array.isArray(rows) ? rows : [])
      .map((clinic: { id?: unknown; name?: unknown }) => ({
        id: String(clinic?.id ?? "").trim(),
        name: String(clinic?.name ?? "Clinic"),
      }))
      .filter((clinic: { id: string }) => clinic.id);
    setClinicOptions(mapped);
    if (!selectedClinicId) setSelectedClinicId(mapped[0]?.id || "");
  }, []);

  useEffect(() => {
    if (!token) return;
    if (clinicOptions.length > 0) return;
    const loadClinics = async () => {
      try {
        const endpoint =
          currentRole === "super_admin"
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
          .map((clinic: { id?: unknown; name?: unknown }) => ({
            id: String(clinic?.id ?? "").trim(),
            name: String(clinic?.name ?? "Clinic"),
          }))
          .filter((clinic: { id: string }) => clinic.id);
        if (!mapped.length) return;
        setClinicOptions(mapped);
        if (!selectedClinicId) setSelectedClinicId(mapped[0].id);
      } catch (error) {
        console.warn("Failed to load clinics:", error);
      }
    };
    void loadClinics();
  }, [token, clinicOptions.length, currentRole, selectedClinicId]);

  const preventNegativeInput = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "-" || e.key === "Minus") e.preventDefault();
  };

  const fetchBills = useCallback(async () => {
    try {
      setBillsLoading(true);
      const params = new URLSearchParams();
      params.append("page", pagination.page.toString());
      params.append("limit", pagination.limit.toString());
      if (statusFilter !== "all") params.append("status", statusFilter);
      if (billSearch.trim()) params.append("search", billSearch.trim());
      if (selectedClinicId) params.append("clinic_id", selectedClinicId);
      if (dashboardBillDate) params.append("date", dashboardBillDate);
      if (!dashboardBillDate && dashboardBillDateFrom)
        params.append("date_from", dashboardBillDateFrom);
      if (!dashboardBillDate && dashboardBillDateTo)
        params.append("date_to", dashboardBillDateTo);

      const response = await fetch(
        `${API_ROOT}/treatment-bills?${params.toString()}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );

      if (!response.ok) {
        let message = "Failed to fetch bills";
        try {
          const errResult = (await response.json()) as {
            message?: string;
            error?: string;
          };
          message = errResult?.message || errResult?.error || message;
        } catch {
          /* ignore */
        }
        throw new Error(message);
      }

      const result = (await response.json()) as ApiResponse<
        | {
            data?: TreatmentBill[];
            total?: number;
          }
        | TreatmentBill[]
      >;

      if (result.success) {
        const data = result.data;

        const rows: TreatmentBill[] = Array.isArray(data)
          ? data
          : Array.isArray((data as { data?: TreatmentBill[] }).data)
            ? (data as { data: TreatmentBill[] }).data
            : [];

        setBills(rows);

        const total = !Array.isArray(data)
          ? (data as { total?: number }).total
          : undefined;

        if (total !== undefined) {
          setPagination((prev) => ({ ...prev, total }));
        }
      }
    } catch (error) {
      console.error("Error fetching bills:", error);
      toast({
        title: "Error",
        description:
          error instanceof Error ? error.message : "Failed to load bills",
        variant: "destructive",
      });
    } finally {
      setBillsLoading(false);
    }
  }, [
    token,
    pagination.page,
    pagination.limit,
    statusFilter,
    billSearch,
    selectedClinicId,
    dashboardBillDate,
    dashboardBillDateFrom,
    dashboardBillDateTo,
  ]);

  const fetchPatients = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (selectedClinicId) params.append("clinic_id", selectedClinicId);
      params.append("limit", "500");
      const response = await fetch(
        `${API_ROOT}/patients${params.toString() ? `?${params.toString()}` : ""}`,
        { headers: { Authorization: `Bearer ${token}` } },
      );
      if (!response.ok) throw new Error("Failed to fetch patients");
      const result = await response.json();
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
    }
  }, [token, selectedClinicId]);

  const fetchAppointments = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      params.append("page", "1");
      params.append("limit", "500");
      params.append("status", "complete");
      if (selectedClinicId) params.append("clinic_id", selectedClinicId);
      const response = await fetch(
        `${API_ROOT}/appointments?${params.toString()}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      if (!response.ok) throw new Error("Failed to fetch appointments");
      const result = await response.json();
      if (result.success) {
        const rows = Array.isArray(result?.data?.data)
          ? result.data.data
          : Array.isArray(result?.data)
            ? result.data
            : [];
        setAppointments(rows);
      }
    } catch (error) {
      console.error("Error fetching appointments:", error);
    }
  }, [token, selectedClinicId]);

  useEffect(() => {
    if (!isLoading && token && canViewBills) {
      fetchBills();
      if (canLoadBillLookups) {
        fetchPatients();
        fetchAppointments();
      }
    }
  }, [
    isLoading,
    token,
    canViewBills,
    canLoadBillLookups,
    selectedClinicId,
    fetchBills,
    fetchPatients,
    fetchAppointments,
  ]);

  useEffect(() => {
    if (!isLoading && token && canViewBills) {
      if (!hasInitializedSearchRef.current) {
        hasInitializedSearchRef.current = true;
        return;
      }
      const timer = setTimeout(() => {
        fetchBills();
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [
    billSearch,
    statusFilter,
    isLoading,
    token,
    canViewBills,
    selectedClinicId,
    pagination.page,
    pagination.limit,
    fetchBills,
  ]);

  useEffect(() => {
    if (Number.isFinite(resolvedClinicId) && resolvedClinicId > 0) {
      setBillFormData((prev) => ({ ...prev, clinic_id: resolvedClinicId }));
    }
  }, [resolvedClinicId]);

  const fetchPrescriptionHistory = async (
    patientId: string,
    appointmentId?: string,
    page = 1,
  ) => {
    if ((!patientId && !appointmentId) || !token) {
      setPrescriptionHistory([]);
      setPrescriptionPage(1);
      setPrescriptionTotal(0);
      return;
    }
    try {
      setPrescriptionLoading(true);
      const params = new URLSearchParams();
      params.append("limit", String(DEFAULT_PAGE_SIZE));
      params.append("page", String(page));
      if (patientId) params.append("patient_id", patientId);
      if (selectedClinicId) params.append("clinic_id", selectedClinicId);
      if (appointmentId) params.append("appointment_id", appointmentId);

      const response = await fetch(
        `${API_ROOT}/prescriptions?${params.toString()}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      if (!response.ok) throw new Error("Failed to fetch prescriptions");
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
            consultation_fee?: number;
          }) => {
            const detailResponse = await fetch(
              `${API_ROOT}/prescriptions/${row.id}`,
              {
                headers: { Authorization: `Bearer ${token}` },
              },
            );
            if (!detailResponse.ok) return null;
            const detail = await detailResponse.json();
            const prescription = detail?.data?.prescription || null;
            if (!prescription) return null;
            return {
              ...prescription,
              appointment_id: prescription.appointment_id ?? row.appointment_id,
              appointment_date:
                prescription.appointment_date ?? row.appointment_date,
              appointment_time:
                prescription.appointment_time ?? row.appointment_time,
              consultation_fee:
                Number(prescription.consultation_fee ?? row.consultation_fee) ||
                0,
            };
          },
        ),
      );

      const normalizedDetails = details.filter(
        Boolean,
      ) as PrescriptionHistory[];

      setPrescriptionHistory(normalizedDetails);

      if (page === 1) {
        const suggestedConsultantFee =
          normalizedDetails.find((item) => Number(item.consultation_fee) > 0)
            ?.consultation_fee || 0;
        setBillFormData((prev) => {
          if (prev.items.length > 0) return prev;
          const nextFee = Number(suggestedConsultantFee) || 0;
          return {
            ...prev,
            subtotal: nextFee,
            discount_amount: 0,
            tax_amount: 0,
            total_amount: nextFee,
          };
        });
      }
    } catch (error) {
      console.error("Error fetching prescription history:", error);
      setPrescriptionHistory([]);
      setPrescriptionPage(1);
      setPrescriptionTotal(0);
    } finally {
      setPrescriptionLoading(false);
    }
  };

  const calculateTotals = (items: BillItem[]) => {
    let subtotal = 0,
      totalTax = 0,
      totalDiscount = 0;
    items.forEach((item) => {
      const itemSubtotal = item.quantity * item.unit_price;
      const discount = (itemSubtotal * item.discount_pct) / 100;
      const tax = ((itemSubtotal - discount) * item.tax_pct) / 100;
      subtotal += itemSubtotal;
      totalTax += tax;
      totalDiscount += discount;
    });
    const total = subtotal - totalDiscount + totalTax;
    return {
      subtotal: Math.round(subtotal * 100) / 100,
      discount_amount: Math.round(totalDiscount * 100) / 100,
      tax_amount: Math.round(totalTax * 100) / 100,
      total_amount: Math.round(total * 100) / 100,
    };
  };

  const addBillItem = () => {
    const newItem: BillItem = {
      ...itemInput,
      service_name: itemInput.service_name.trim(),
      service_code: itemInput.service_code.trim(),
      total_price:
        Math.round(
          ((itemInput.quantity *
            itemInput.unit_price *
            (100 - itemInput.discount_pct)) /
            100) *
            (1 + itemInput.tax_pct / 100) *
            100,
        ) / 100,
    };
    const updatedItems = [...billFormData.items, newItem];
    const totals = calculateTotals(updatedItems);
    setBillFormData((prev) => ({ ...prev, items: updatedItems, ...totals }));
    if (newItem.total_price > 0) {
      setBillFormErrors((prev) => ({ ...prev, amount: undefined }));
    }
    setItemInput({
      service_id: null,
      billing_category_id: null,
      billing_category_name: null,
      service_name: "",
      service_code: "",
      quantity: 1,
      unit_price: 0,
      discount_pct: 0,
      tax_pct: 0,
      total_price: 0,
    });
    setSelectedServiceId("");
    toast({ title: "Success", description: "Service item added" });
  };

  const removeBillItem = (index: number) => {
    const updatedItems = billFormData.items.filter((_, i) => i !== index);
    const totals = calculateTotals(updatedItems);
    setBillFormData((prev) => ({ ...prev, items: updatedItems, ...totals }));
    toast({ title: "Success", description: "Service item removed" });
  };

  const resetBillForm = () => {
    setPaidAmountInput("");
    setEditingBillId(null);
    setBillFormData({
      clinic_id: Number.isFinite(resolvedClinicId) ? resolvedClinicId : 0,
      patient_id: "",
      phone: "", // ← add this
      appointment_id: "",
      created_by: loggedInUserId,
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
    setItemInput({
      service_id: null,
      billing_category_id: null,
      billing_category_name: null,
      service_name: "",
      service_code: "",
      quantity: 1,
      unit_price: 0,
      discount_pct: 0,
      tax_pct: 0,
      total_price: 0,
    });
    setSelectedServiceId("");
    setPatientSearchTerm("");
    setAppointmentSearchTerm("");
    setShowPatientResults(false);
    setShowAppointmentResults(false);
    setPrescriptionHistory([]);
    setPrescriptionPage(1);
    setPrescriptionTotal(0);
    setShowServiceItemForm(false);
    setBillFormErrors({});
  };

  const openAddBill = () => {
    if (!canAddBill) return;
    resetBillForm();
    setBillModalOpen(true);
    setEditingBillId(null);
  };

  const openEditBill = async (billId: string) => {
    if (!canEditBill) return;
    try {
      setLoading(true);
      const response = await fetch(`${API_ROOT}/treatment-bills/${billId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error("Failed to fetch bill");
      const result = await response.json();
      if (result.success) {
        const bill = result?.data?.bill || result?.data || {};
        setBillFormData((prev) => {
          const rawStatus = String(bill?.status ?? prev.status);
          const safeStatus: TreatmentBill["status"] =
            rawStatus === "paid" ||
            rawStatus === "partial" ||
            rawStatus === "partially_paid" ||
            rawStatus === "cancelled"
              ? rawStatus === "partially_paid"
                ? "partial"
                : rawStatus
              : "pending";

          return {
            ...prev,
            ...bill,
            clinic_id: Number(bill?.clinic_id || prev.clinic_id || 0),
            patient_id: String(bill?.patient_id || ""),
            phone: String(bill?.phone || prev.phone || ""),
            appointment_id: String(bill?.appointment_id || ""),
            created_by: String(bill?.created_by || prev.created_by || ""),
            items: Array.isArray(bill?.items) ? (bill.items as BillItem[]) : [],
            status: safeStatus,
          };
        });
        setPaidAmountInput(String(bill?.paid_amount ?? ""));
        setPatientSearchTerm(
          bill?.patient_name
            ? `${cleanDisplayName(bill.patient_name)} | ID: ${bill.patient_id}`
            : String(bill?.patient_id || ""),
        );
        setAppointmentSearchTerm(
          bill?.appointment_id
            ? `${bill?.appointment_date || "Appointment"} | Appt ID: ${bill.appointment_id}`
            : "",
        );
        setShowPatientResults(false);
        setShowAppointmentResults(false);
        setBillFormErrors({});
        setEditingBillId(billId);
        setBillModalOpen(true);
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to load bill",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const submitBill = async () => {
    if ((editingBillId && !canEditBill) || (!editingBillId && !canAddBill)) {
      toast({
        title: "Permission denied",
        description: "You do not have permission to save treatment bills",
        variant: "destructive",
      });
      return;
    }
    const fallbackFee = Math.max(
      Number(billFormData.total_amount || 0),
      Number(billFormData.subtotal || 0),
    );
    const hasBillAmount =
      billFormData.items.length > 0
        ? billFormData.items.some((item) => Number(item.total_price) > 0)
        : fallbackFee > 0;
    const nextErrors: BillFormErrors = {};

    if (!billFormData.patient_id) {
      nextErrors.patient_id = "Please select a patient.";
    }
    if (!billFormData.appointment_id) {
      nextErrors.appointment_id = "Please select a completed appointment.";
    }
    if (!hasBillAmount) {
      nextErrors.amount =
        "Enter a consultant fee or add a service item with an amount.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setBillFormErrors(nextErrors);
      window.setTimeout(() => {
        if (nextErrors.patient_id) patientInputRef.current?.focus();
        else if (nextErrors.appointment_id)
          appointmentInputRef.current?.focus();
        else consultantFeeInputRef.current?.focus();
      }, 0);
      return;
    }
    setBillFormErrors({});

    try {
      setLoading(true);
      const isUpdate = Boolean(editingBillId);
      const url = isUpdate
        ? `${API_ROOT}/treatment-bills/${editingBillId}`
        : `${API_ROOT}/treatment-bills`;
      const method = isUpdate ? "PUT" : "POST";
      const normalizedItems =
        billFormData.items.length > 0
          ? billFormData.items
          : [
              {
                service_name: "Consultant Fees",
                service_code: "DOC_FEES",
                quantity: 1,
                unit_price: fallbackFee,
                discount_pct: 0,
                tax_pct: 0,
                total_price: fallbackFee,
              },
            ];

      const normalizedTotals =
        billFormData.items.length > 0
          ? billFormData
          : {
              ...billFormData,
              items: normalizedItems,
              subtotal: fallbackFee,
              discount_amount: 0,
              tax_amount: 0,
              total_amount: fallbackFee,
            };

      const billPayload: TreatmentBill = {
        ...normalizedTotals,
        created_by: loggedInUserId || normalizedTotals.created_by || "",
      };

      const response = await fetch(url, {
        method,
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(billPayload),
      });

      const result = await response.json();
      if (!response.ok || !result.success)
        throw new Error(result.message || "Failed to save bill");

      toast({
        title: "Success",
        description: isUpdate ? "Bill updated" : "Bill created",
      });
      setBillModalOpen(false);
      resetBillForm();
      fetchBills();
    } catch (error) {
      console.error("Bill save error:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to save bill",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const viewBill = async (bill: TreatmentBill) => {
    setSelectedBill(bill);
    setViewBillModalOpen(true);
    setInvoiceLogoPreviewUrl("");
    if (!bill.id || !token) return;

    try {
      setLoading(true);
      const response = await fetch(`${API_ROOT}/treatment-bills/${bill.id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error("Failed to load bill details");
      const result = await response.json();
      const detailedBill = result?.data?.bill || result?.data;
      if (detailedBill) {
        let clinicLogoUrl =
          detailedBill.clinic_logo_url || bill.clinic_logo_url || "";
        const detailClinicId = String(
          detailedBill.clinic_id || bill.clinic_id || "",
        );

        if (!clinicLogoUrl && detailClinicId) {
          try {
            const clinicResponse = await fetch(
              `${API_ROOT}/clinics/my-clinics`,
              {
                headers: { Authorization: `Bearer ${token}` },
              },
            );
            if (clinicResponse.ok) {
              const clinicResult = await clinicResponse.json();
              const clinicRows = Array.isArray(clinicResult?.clinics)
                ? clinicResult.clinics
                : Array.isArray(clinicResult?.data?.clinics)
                  ? clinicResult.data.clinics
                  : [];
              const billClinic = clinicRows.find(
                (clinic) => String(clinic?.id || "") === detailClinicId,
              );
              clinicLogoUrl = String(
                billClinic?.logo_url ||
                  billClinic?.logo ||
                  billClinic?.clinic_logo_url ||
                  "",
              ).trim();
            }
          } catch {
            // The invoice keeps its branding fallback when clinic lookup fails.
          }
        }

        if (clinicLogoUrl) {
          try {
            const logoResponse = await fetch(
              `${API_ROOT}/clinics/view-logo`,
              {
                method: "POST",
                headers: {
                  Authorization: `Bearer ${token}`,
                  "Content-Type": "application/json",
                },
                body: JSON.stringify({ logo_url: clinicLogoUrl }),
              },
            );
            if (logoResponse.ok) {
              const logoBlob = await logoResponse.blob();
              setInvoiceLogoPreviewUrl(await blobToDataUrl(logoBlob));
            }
          } catch {
            // The public logo URL remains available as a fallback.
          }
        }

        setSelectedBill({
          ...bill,
          ...detailedBill,
          clinic_logo_url: clinicLogoUrl,
          items: Array.isArray(detailedBill.items)
            ? detailedBill.items
            : bill.items,
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description:
          error instanceof Error
            ? error.message
            : "Failed to load bill details",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const downloadBillPDF = async (billId: string) => {
    try {
      setLoading(true);
      const response = await fetch(
        `${API_ROOT}/treatment-bills/${billId}/pdf`,
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );

      if (!response.ok) {
        let message = "Failed to download PDF";
        try {
          const err = await response.json();
          message = err?.message || err?.error || message;
        } catch {
          /* ignore */
        }
        throw new Error(message);
      }

      const blob = await response.blob();
      const objectUrl = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = objectUrl;
      a.download = `bill-${billId}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(objectUrl);
      toast({ title: "Success", description: "Bill PDF downloaded" });
    } catch (error) {
      toast({
        title: "Error",
        description: error.message || "Failed to download PDF",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const printBillInvoice = () => {
    if (!billInvoiceRef.current) return;

    const printWindow = window.open("", "_blank", "width=960,height=720");
    if (!printWindow) {
      toast({
        title: "Pop-up blocked",
        description: "Please allow pop-ups to print this bill.",
        variant: "destructive",
      });
      return;
    }

    const styles = Array.from(
      document.querySelectorAll('link[rel="stylesheet"], style'),
    )
      .map((node) => {
        if (node instanceof HTMLLinkElement) {
          const link = node.cloneNode(true) as HTMLLinkElement;
          link.href = node.href;
          return link.outerHTML;
        }
        return node.outerHTML;
      })
      .join("");

    printWindow.document.write(`
      <!doctype html>
      <html>
        <head>
          <title>Treatment Invoice</title>
          ${styles}
          <style>
            @page { size: A4; margin: 12mm; }
            html, body {
              background: #fff !important;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
            body { margin: 0; padding: 0; color: #0f172a; }
            #treatment-bill-invoice {
              width: 100% !important;
              max-width: none !important;
              min-height: auto !important;
              border: 0 !important;
              box-shadow: none !important;
            }
            #treatment-bill-invoice .invoice-mobile-items {
              display: none !important;
            }
            #treatment-bill-invoice .invoice-table-items {
              display: block !important;
            }
            #treatment-bill-invoice * {
              scrollbar-width: none !important;
            }
            #treatment-bill-invoice *::-webkit-scrollbar {
              display: none !important;
              width: 0 !important;
              height: 0 !important;
            }
            #treatment-bill-invoice .overflow-x-auto {
              overflow: visible !important;
            }
            #treatment-bill-invoice table {
              width: 100% !important;
              min-width: 0 !important;
              table-layout: fixed !important;
            }
            #treatment-bill-invoice thead tr {
              background: #0f172a !important;
              color: #fff !important;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
            #treatment-bill-invoice thead th {
              color: #fff !important;
            }
          </style>
        </head>
        <body>${billInvoiceRef.current.outerHTML}</body>
      </html>
    `);
    printWindow.document.close();
    void printWindowWhenImagesReady(printWindow);
  };

  const getBillShareText = (bill: TreatmentBill) => {
    const billId = String(bill.id || "");
    const amount = formatCurrency(bill.total_amount || 0);
    const paid = formatCurrency(bill.paid_amount || 0);
    const date = formatDate(bill.created_at);
    const patient = cleanDisplayName(bill.patient_name) || "Patient";
    const downloadUrl = `${API_ROOT}/treatment-bills/${billId}/pdf`;
    return `Treatment Bill\nBill ID: #${billId}\nPatient: ${patient}\nDate: ${date}\nTotal: ${amount}\nPaid: ${paid}\nDownload PDF: ${downloadUrl}`;
  };

  const shareBillOnWhatsApp = (bill: TreatmentBill) => {
    const message = encodeURIComponent(getBillShareText(bill));
    window.open(
      `https://wa.me/?text=${message}`,
      "_blank",
      "noopener,noreferrer",
    );
  };

  const shareBillByEmail = (bill: TreatmentBill) => {
    const billId = String(bill.id || "");
    const subject = encodeURIComponent(`Treatment Bill #${billId}`);
    const body = encodeURIComponent(getBillShareText(bill));
    window.location.href = `mailto:?subject=${subject}&body=${body}`;
  };

  const handleAddPayment = async () => {
    if (!canRecordPayment) {
      toast({
        title: "Permission denied",
        description: "You do not have permission to record payments",
        variant: "destructive",
      });
      return;
    }
    if (!selectedBillForAction || !paymentInput) {
      toast({
        title: "Error",
        description: "Please enter payment amount",
        variant: "destructive",
      });
      return;
    }
    try {
      setLoading(true);
      const response = await fetch(
        `${API_ROOT}/treatment-bills/${selectedBillForAction}/payment`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ paid_amount: parseFloat(paymentInput) }),
        },
      );
      const result = await response.json();
      if (!response.ok || !result.success)
        throw new Error(result.message || "Failed to process payment");
      toast({ title: "Success", description: "Payment recorded successfully" });
      setShowPaymentDialog(false);
      setPaymentInput("");
      setSelectedBillForAction(null);
      fetchBills();
    } catch (error) {
      toast({
        title: "Error",
        description: error.message || "Failed to process payment",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCancelBill = async () => {
    if (!canDeleteBill) {
      toast({
        title: "Permission denied",
        description: "You do not have permission to cancel bills",
        variant: "destructive",
      });
      return;
    }
    if (!selectedBillForAction) return;
    try {
      setLoading(true);
      const response = await fetch(
        `${API_ROOT}/treatment-bills/${selectedBillForAction}/cancel`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ reason: cancelReason || "Cancelled by user" }),
        },
      );
      const result = await response.json();
      if (!response.ok || !result.success)
        throw new Error(result.message || "Failed to cancel bill");
      toast({ title: "Success", description: "Bill cancelled successfully" });
      setShowCancelDialog(false);
      setCancelReason("");
      setSelectedBillForAction(null);
      fetchBills();
    } catch (error) {
      toast({
        title: "Error",
        description: error.message || "Failed to cancel bill",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "paid":
        return (
          <Badge className="bg-green-100 text-green-800 hover:bg-green-200">
            <CheckCircle className="w-3 h-3 mr-1" />
            Paid
          </Badge>
        );
      case "pending":
        return (
          <Badge className="bg-yellow-100 text-yellow-800 hover:bg-yellow-200">
            <Clock className="w-3 h-3 mr-1" />
            Pending
          </Badge>
        );
      case "partial":
        return (
          <Badge className="bg-blue-100 text-blue-800 hover:bg-blue-200">
            <Clock className="w-3 h-3 mr-1" />
            Partially Paid
          </Badge>
        );
      case "cancelled":
        return (
          <Badge className="bg-red-100 text-red-800 hover:bg-red-200">
            <AlertCircle className="w-3 h-3 mr-1" />
            Cancelled
          </Badge>
        );
      default:
        return <Badge>{status}</Badge>;
    }
  };

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
    }).format(amount);

  const formatDate = (dateString?: string) => {
    if (!dateString) return "-";

    try {
      const date = new Date(dateString);

      return date.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
    } catch {
      return "-";
    }
  };

  const getAppointmentSearchDate = (dateString?: string) => {
    if (!dateString) return "";
    try {
      const date = new Date(dateString);
      if (Number.isNaN(date.getTime())) return String(dateString);

      return [
        format(date, "yyyy-MM-dd"),
        format(date, "dd MMM yyyy"),
        format(date, "d MMM yyyy"),
        format(date, "dd/MM/yyyy"),
        format(date, "d/M/yyyy"),
      ].join(" ");
    } catch {
      return String(dateString);
    }
  };

  const cleanDisplayName = (value?: string | null) => {
    if (!value) return "";
    return value.replace(/\s*\(\s*(?:N\/?A)?\s*\)\s*$/i, "").trim();
  };

  const formatDoctorName = (value?: string | null) => {
    const name = cleanDisplayName(value).replace(/^(?:dr\.?\s*)+/i, "").trim();
    return name ? `Dr. ${name}` : "Doctor not recorded";
  };

  const getClinicLogoUrl = (value?: string | null) => {
    const logo = String(value || "").trim();
    if (!logo) return "";
    if (/^(?:https?:\/\/|data:image\/|blob:)/i.test(logo)) return logo;
    return `${API_ORIGIN}/${logo.replace(/^\/+/, "")}`;
  };

  const patientSearch = patientSearchTerm.trim().toLowerCase();
  const filteredPatients = patients.filter((patient) => {
    if (!patientSearch) return true;
    return (
      String(patient.id).toLowerCase().includes(patientSearch) ||
      cleanDisplayName(patient.full_name)
        .toLowerCase()
        .includes(patientSearch) ||
      String(patient.phone || "")
        .toLowerCase()
        .includes(patientSearch) ||
      String(patient.patient_code || "")
        .toLowerCase()
        .includes(patientSearch)
    );
  });

  const filteredAppointments = appointments.filter((appt) => {
    if (String(appt.status || "").toLowerCase() !== "complete") return false;
    if (!billFormData.patient_id) return true;
    if (String(appt.patient_id) !== String(billFormData.patient_id))
      return false;
    const q = appointmentSearchTerm.trim().toLowerCase();
    if (!q) return true;
    const appointmentDateSearch = getAppointmentSearchDate(
      appt.appointment_date,
    ).toLowerCase();
    return (
      String(appt.id).toLowerCase().includes(q) ||
      appointmentDateSearch.includes(q) ||
      cleanDisplayName(appt.patient_name).toLowerCase().includes(q)
    );
  });

  // Calculate pagination display values
  const totalPages = Math.ceil(pagination.total / pagination.limit);
  const startItem = (pagination.page - 1) * pagination.limit + 1;
  const endItem = Math.min(startItem + pagination.limit - 1, pagination.total);

  return (
    <DashboardLayout>
      <div className="responsive-data-page min-w-0 space-y-4 sm:space-y-6">
        {/* Page Header */}
        <div className="responsive-page-header flex min-w-0 flex-col gap-3">
          <div className="min-w-0">
            <h1 className="flex items-center gap-2 text-xl font-bold text-foreground sm:text-2xl">
              <Receipt className="w-6 h-6" />
              Treatment Bills
            </h1>
            <p className="text-muted-foreground">
              Manage bills, payments, and billing items
            </p>
          </div>
          <div className="responsive-page-actions flex w-full min-w-0 flex-col gap-2 sm:w-auto sm:max-w-full sm:flex-row sm:flex-wrap sm:self-end">
            {(currentRole === "super_admin" ||
              currentRole === "clinic_admin") &&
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
            {canAddBill && (
              <Button className="w-full shrink-0 gap-2 whitespace-nowrap sm:w-auto" onClick={openAddBill}>
                <Plus className="w-4 h-4" />
                Create Bill
              </Button>
            )}
          </div>
        </div>

        {/* Bills List Card */}
        <Card className="overflow-hidden border-slate-200 shadow-sm">
          <CardHeader className="border-b border-slate-200 bg-white px-4 py-5 sm:px-6">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div>
                <CardTitle className="text-lg text-slate-950">
                  All Bills
                </CardTitle>
                <CardDescription className="mt-1">
                  View and manage treatment bills
                </CardDescription>
              </div>
              <RefreshButton onRefresh={fetchBills} loading={billsLoading} className="h-10 border-slate-300 bg-white" />
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {/* Search + Filter */}
            <div className="grid grid-cols-1 gap-3 border-b border-slate-200 bg-slate-50 px-4 py-4 sm:px-6 md:grid-cols-12">
              <div className="relative md:col-span-6">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <Input
                  placeholder="Search by bill Number, Patient Name, Patient Phone..."
                  value={billSearch}
                  onChange={(e) => setBillSearch(e.target.value)}
                  className={`h-10 border-slate-300 bg-white pl-10 text-base sm:text-sm ${
                    billSearch ? "pr-10" : ""
                  }`}
                />
                {billSearch && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                    onClick={() => setBillSearch("")}
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
              <div className="md:col-span-3">
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="h-10 w-full border-slate-300 bg-white text-base sm:text-sm">
                    <SelectValue placeholder="Filter by status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="paid">Paid</SelectItem>
                    <SelectItem value="partial">
                      Partially Paid
                    </SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="md:col-span-3">
                <BillingColumnSelector
                  className="gap-2 shrink-0 w-full"
                  columns={columnDefinitions}
                  visibleColumns={visibleColumns}
                  toggleColumn={toggleColumn}
                />
              </div>
            </div>

            {/* Mobile bill cards */}
            <div className="responsive-mobile-list space-y-3 p-3 xl:hidden">
              {billsLoading && (
                <div className="rounded-md border border-dashed border-slate-300 px-4 py-8 text-center text-sm text-slate-500">
                  Loading bills...
                </div>
              )}
              {!billsLoading && bills.length === 0 && (
                <div className="rounded-md border border-dashed border-slate-300 px-4 py-8 text-center text-sm text-slate-500">
                  No bills found
                </div>
              )}
              {!billsLoading &&
                bills.map((bill) => (
                  <article
                    key={bill.id}
                    className="rounded-md border border-slate-200 bg-white p-4 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        {visibleColumns.has("bill_number") && <p className="break-words text-sm font-semibold text-slate-950">
                          {bill.bill_number || `Bill #${bill.id}`}
                        </p>}
                        {visibleColumns.has("bill_id") && <p className="mt-1 text-xs text-slate-500">Bill ID: {bill.id}</p>}
                        {visibleColumns.has("patient_name") && <p className="mt-1 truncate text-sm text-slate-600">
                          {cleanDisplayName(bill.patient_name) || "Patient"}
                        </p>}
                      </div>
                      {visibleColumns.has("status") && <div className="shrink-0">
                        {getStatusBadge(bill.status)}
                      </div>}
                    </div>

                    <div className="mt-4 grid grid-cols-3 gap-2 border-y border-slate-100 py-3">
                      {visibleColumns.has("total_amount") && <div className="min-w-0">
                        <p className="text-[11px] uppercase text-slate-500">
                          Total
                        </p>
                        <p className="mt-1 truncate text-sm font-semibold text-slate-900">
                          {formatCurrency(bill.total_amount)}
                        </p>
                      </div>}
                      {visibleColumns.has("paid_amount") && <div className="min-w-0">
                        <p className="text-[11px] uppercase text-slate-500">
                          Paid
                        </p>
                        <p className="mt-1 truncate text-sm font-semibold text-emerald-700">
                          {formatCurrency(bill.paid_amount)}
                        </p>
                      </div>}
                      {visibleColumns.has("pending_amount") && <div className="min-w-0">
                        <p className="text-[11px] uppercase text-slate-500">
                          Due
                        </p>
                        <p className="mt-1 truncate text-sm font-semibold text-red-600">
                          {formatCurrency(getPendingAmount(bill))}
                        </p>
                      </div>}
                      {visibleColumns.has("phone") && <div className="min-w-0"><p className="text-[11px] uppercase text-slate-500">Phone</p><p className="mt-1 truncate text-sm font-semibold">{bill.phone || "-"}</p></div>}
                      {visibleColumns.has("patient_code") && <div className="min-w-0"><p className="text-[11px] uppercase text-slate-500">Patient Code</p><p className="mt-1 truncate text-sm font-semibold">{bill.patient_code || "-"}</p></div>}
                      {visibleColumns.has("accountant_name") && <div className="min-w-0"><p className="text-[11px] uppercase text-slate-500">Accountant</p><p className="mt-1 truncate text-sm font-semibold">{bill.accountant_name || "-"}</p></div>}
                      {visibleColumns.has("appointment_id") && <div className="min-w-0"><p className="text-[11px] uppercase text-slate-500">Appointment ID</p><p className="mt-1 truncate text-sm font-semibold">{bill.appointment_id || "-"}</p></div>}
                    </div>

                    <div className="mt-3 flex items-end justify-between gap-3">
                      <div className="min-w-0 text-xs text-slate-500">
                        {visibleColumns.has("created_at") && <p>{formatDate(bill.created_at)}</p>}
                        {visibleColumns.has("payment_method") && <p className="mt-1 capitalize">
                          {bill.payment_method || "Payment not recorded"}
                        </p>}
                      </div>
                      {visibleColumns.has("actions") && <div className="flex shrink-0 items-center gap-1">
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          className="h-9 w-9 border-teal-200 text-teal-700"
                          onClick={() => viewBill(bill)}
                          aria-label={`View bill ${bill.bill_number || bill.id}`}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              className="h-9 w-9"
                              aria-label={`More actions for bill ${bill.bill_number || bill.id}`}
                            >
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-48">
                            {canEditBill && bill.status !== "cancelled" && (
                              <DropdownMenuItem
                                onClick={() => openEditBill(String(bill.id))}
                              >
                                <Settings2 className="mr-2 h-4 w-4" />
                                Edit Bill
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuItem
                              onClick={() => shareBillOnWhatsApp(bill)}
                            >
                              <MessageCircle className="mr-2 h-4 w-4 text-green-600" />
                              Share on WhatsApp
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => shareBillByEmail(bill)}
                            >
                              <Mail className="mr-2 h-4 w-4 text-blue-600" />
                              Share by Email
                            </DropdownMenuItem>
                            {canRecordPayment &&
                              bill.status !== "paid" &&
                              bill.status !== "cancelled" && (
                                <DropdownMenuItem
                                  onClick={() => {
                                    setSelectedBillForAction(String(bill.id));
                                    setShowPaymentDialog(true);
                                  }}
                                >
                                  <CreditCard className="mr-2 h-4 w-4" />
                                  Add Payment
                                </DropdownMenuItem>
                              )}
                            {canDeleteBill && bill.status !== "cancelled" && (
                              <DropdownMenuItem
                                className="text-red-600 focus:text-red-600"
                                onClick={() => {
                                  setSelectedBillForAction(String(bill.id));
                                  setShowCancelDialog(true);
                                }}
                              >
                                <AlertCircle className="mr-2 h-4 w-4" />
                                Cancel Bill
                              </DropdownMenuItem>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>}
                    </div>
                  </article>
                ))}
            </div>

            {/* Desktop bills table */}
            <div className="responsive-desktop-table hidden max-w-full overflow-x-auto xl:block">
              <Table className="min-w-[980px]">
                <TableHeader className="bg-slate-50/80">
                  <TableRow>
                    {visibleColumns.has("bill_id") && (
                      <TableHead>Bill ID</TableHead>
                    )}
                    {visibleColumns.has("bill_number") && (
                      <TableHead>Bill Number</TableHead>
                    )}
                    {visibleColumns.has("patient_name") && (
                      <TableHead>Patient Name</TableHead>
                    )}
                    {visibleColumns.has("phone") && (
                      <TableHead>Patient Phone</TableHead>
                    )}
                    {visibleColumns.has("patient_code") && (
                      <TableHead>Patient Code</TableHead>
                    )}
                    {visibleColumns.has("total_amount") && (
                      <TableHead>Total Amount</TableHead>
                    )}
                    {visibleColumns.has("paid_amount") && (
                      <TableHead>Paid Amount</TableHead>
                    )}
                    {visibleColumns.has("pending_amount") && (
                      <TableHead>Pending Amount</TableHead>
                    )}
                    {visibleColumns.has("status") && (
                      <TableHead>Status</TableHead>
                    )}
                    {visibleColumns.has("payment_method") && (
                      <TableHead>Payment Method</TableHead>
                    )}
                    {visibleColumns.has("created_at") && (
                      <TableHead>Date</TableHead>
                    )}
                    {visibleColumns.has("accountant_name") && (
                      <TableHead>Accountant</TableHead>
                    )}
                    {visibleColumns.has("appointment_id") && (
                      <TableHead>Appointment ID</TableHead>
                    )}
                    {visibleColumns.has("actions") && (
                      <TableHead className="w-24 text-right">
                        Actions
                      </TableHead>
                    )}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {bills.map((bill) => (
                    <TableRow
                      key={bill.id}
                      className="transition-colors hover:bg-teal-50/40"
                    >
                      {visibleColumns.has("bill_id") && (
                        <TableCell className="font-medium">
                          #{bill.id}
                        </TableCell>
                      )}
                      {visibleColumns.has("bill_number") && (
                        <TableCell className="max-w-40 font-semibold text-slate-900">
                          {bill.bill_number || "-"}
                        </TableCell>
                      )}
                      {visibleColumns.has("patient_name") && (
                        <TableCell className="font-medium text-slate-800">
                          {cleanDisplayName(bill.patient_name) || "-"}
                        </TableCell>
                      )}
                      {visibleColumns.has("phone") && (
                        <TableCell className="tabular-nums text-slate-600">
                          {cleanDisplayName(bill.phone) || "-"}
                        </TableCell>
                      )}
                      {visibleColumns.has("patient_code") && (
                        <TableCell>{bill.patient_code || "-"}</TableCell>
                      )}
                      {visibleColumns.has("total_amount") && (
                        <TableCell className="tabular-nums font-semibold text-slate-900">
                          {formatCurrency(bill.total_amount)}
                        </TableCell>
                      )}
                      {visibleColumns.has("paid_amount") && (
                        <TableCell className="tabular-nums text-emerald-700">
                          {formatCurrency(bill.paid_amount)}
                        </TableCell>
                      )}
                      {visibleColumns.has("pending_amount") && (
                        <TableCell className="tabular-nums font-medium text-red-600">
                          {formatCurrency(getPendingAmount(bill))}
                        </TableCell>
                      )}
                      {visibleColumns.has("status") && (
                        <TableCell>{getStatusBadge(bill.status)}</TableCell>
                      )}
                      {visibleColumns.has("payment_method") && (
                        <TableCell className="capitalize">
                          {bill.payment_method || "-"}
                        </TableCell>
                      )}
                      {visibleColumns.has("created_at") && (
                        <TableCell>{formatDate(bill.created_at)}</TableCell>
                      )}
                      {visibleColumns.has("accountant_name") && (
                        <TableCell>{bill.accountant_name || "-"}</TableCell>
                      )}
                      {visibleColumns.has("appointment_id") && (
                        <TableCell>{bill.appointment_id || "-"}</TableCell>
                      )}
                      {visibleColumns.has("actions") && (
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <TooltipProvider delayDuration={200}>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="h-9 w-9 text-teal-700 hover:bg-teal-100 hover:text-teal-800"
                                    onClick={() => viewBill(bill)}
                                    aria-label={`View bill ${bill.bill_number || bill.id}`}
                                  >
                                    <Eye className="h-4 w-4" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>View bill</TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  className="h-9 w-9 text-slate-600"
                                  aria-label={`More actions for bill ${bill.bill_number || bill.id}`}
                                >
                                  <MoreVertical className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="w-48">
                                {canEditBill && bill.status !== "cancelled" && (
                                  <DropdownMenuItem
                                    onClick={() =>
                                      openEditBill(String(bill.id))
                                    }
                                  >
                                    <Settings2 className="mr-2 h-4 w-4" />
                                    Edit Bill
                                  </DropdownMenuItem>
                                )}
                                <DropdownMenuItem
                                  onClick={() => shareBillOnWhatsApp(bill)}
                                >
                                  <MessageCircle className="w-4 h-4 mr-2 text-green-600" />
                                  Share on WhatsApp
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => shareBillByEmail(bill)}
                                >
                                  <Mail className="w-4 h-4 mr-2 text-blue-600" />
                                  Share by Email
                                </DropdownMenuItem>
                                {canRecordPayment &&
                                  bill.status !== "paid" &&
                                  bill.status !== "cancelled" && (
                                    <DropdownMenuItem
                                      onClick={() => {
                                        setSelectedBillForAction(
                                          String(bill.id),
                                        );
                                        setShowPaymentDialog(true);
                                      }}
                                    >
                                      <CreditCard className="w-4 h-4 mr-2" />
                                      Add Payment
                                    </DropdownMenuItem>
                                  )}
                                {canDeleteBill &&
                                  bill.status !== "cancelled" && (
                                    <DropdownMenuItem
                                      className="text-red-600 focus:text-red-600"
                                      onClick={() => {
                                        setSelectedBillForAction(
                                          String(bill.id),
                                        );
                                        setShowCancelDialog(true);
                                      }}
                                    >
                                      <AlertCircle className="w-4 h-4 mr-2" />
                                      Cancel Bill
                                    </DropdownMenuItem>
                                  )}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </TableCell>
                      )}
                    </TableRow>
                  ))}

                  {!billsLoading && bills.length === 0 && (
                    <TableRow>
                      <TableCell
                        colSpan={visibleColumns.size}
                        className="text-center text-muted-foreground py-8"
                      >
                        No bills found
                      </TableCell>
                    </TableRow>
                  )}
                  {billsLoading && (
                    <TableRow>
                      <TableCell
                        colSpan={visibleColumns.size}
                        className="text-center text-muted-foreground py-8"
                      >
                        Loading bills...
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>

            {/* Pagination Controls */}
            {!billsLoading &&
              pagination.total > PAGINATION_VISIBILITY_THRESHOLD && (
              <div className="flex flex-col items-center justify-between gap-4 border-t border-slate-200 px-4 py-4 sm:flex-row sm:px-6">
                <div className="text-sm text-muted-foreground">
                  Showing {startItem} to {endItem} of {pagination.total} bills
                </div>

                <div className="flex items-center gap-2">
                  <Select value={pageSize} onValueChange={handlePageSizeChange}>
                    <SelectTrigger className="w-[100px]">
                      <SelectValue placeholder="5 / page" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="5">5 / page</SelectItem>
                      <SelectItem value="10">10 / page</SelectItem>
                      <SelectItem value="20">20 / page</SelectItem>
                      <SelectItem value="50">50 / page</SelectItem>
                    </SelectContent>
                  </Select>

                  <div className="flex items-center gap-1">
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => handlePageChange(1)}
                      disabled={pagination.page === 1}
                    >
                      <ChevronsLeft className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => handlePageChange(pagination.page - 1)}
                      disabled={pagination.page === 1}
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>

                    <div className="flex items-center gap-1">
                      {(() => {
                        const pages = [];
                        const maxVisible = 5;
                        let startPage = Math.max(
                          1,
                          pagination.page - Math.floor(maxVisible / 2),
                        );
                        const endPage = Math.min(
                          totalPages,
                          startPage + maxVisible - 1,
                        );

                        if (endPage - startPage + 1 < maxVisible) {
                          startPage = Math.max(1, endPage - maxVisible + 1);
                        }

                        for (let i = startPage; i <= endPage; i++) {
                          pages.push(
                            <Button
                              key={i}
                              variant={
                                pagination.page === i ? "default" : "outline"
                              }
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => handlePageChange(i)}
                            >
                              {i}
                            </Button>,
                          );
                        }
                        return pages;
                      })()}
                    </div>

                    <Button
                      variant="outline"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => handlePageChange(pagination.page + 1)}
                      disabled={pagination.page === totalPages}
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => handlePageChange(totalPages)}
                      disabled={pagination.page === totalPages}
                    >
                      <ChevronsRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Create / Edit Bill Modal */}
        <Dialog open={billModalOpen} onOpenChange={setBillModalOpen}>
          <DialogContent className="flex h-[calc(100dvh-1.5rem)] w-[calc(100vw-1.5rem)] max-w-none flex-col gap-0 overflow-hidden rounded-md border border-slate-200 border-t-4 border-t-teal-500 p-0 shadow-2xl sm:h-auto sm:max-h-[94dvh] sm:w-[calc(100vw-2rem)] sm:max-w-5xl">
            <DialogHeader className="shrink-0 border-b border-slate-200 bg-white px-4 py-4 pr-12 text-left sm:px-7 sm:py-5 sm:pr-14">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-teal-600 text-white shadow-sm sm:h-11 sm:w-11">
                  <Receipt className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <DialogTitle className="truncate text-lg text-slate-950 sm:text-xl">
                    {editingBillId ? "Edit Bill" : "Create New Bill"}
                  </DialogTitle>
                  <DialogDescription className="mt-1 truncate text-sm">
                    {editingBillId
                      ? "Update bill details and items"
                      : "Create a new treatment bill"}
                  </DialogDescription>
                </div>
                <Badge
                  variant="outline"
                  className="hidden border-amber-200 bg-amber-50 text-amber-700 sm:inline-flex"
                >
                  {editingBillId ? "Editing" : "Draft"}
                </Badge>
              </div>
            </DialogHeader>

            <div className="min-h-0 flex-1 space-y-0 overflow-y-auto overscroll-contain bg-slate-50/70">
              {/* Patient & Appointment */}
              <section
                className="space-y-5 bg-white px-4 py-5 sm:px-7 sm:py-6"
                aria-labelledby="bill-information"
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-teal-50 text-teal-700">
                    <FileText className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div>
                    <p
                      id="bill-information"
                      className="text-sm font-semibold text-slate-900"
                    >
                      Bill Information
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Select the patient and their completed appointment.
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  {/* Patient search */}
                  <div className="relative space-y-1.5">
                    <Label
                      htmlFor="bill-patient"
                      className="text-sm font-medium text-slate-700"
                    >
                      Patient{" "}
                      <span className="text-red-600" aria-hidden="true">
                        *
                      </span>
                    </Label>
                    <Input
                      id="bill-patient"
                      ref={patientInputRef}
                      placeholder="Search by patient ID, name or mobile"
                      value={patientSearchTerm}
                      aria-invalid={Boolean(billFormErrors.patient_id)}
                      aria-describedby={
                        billFormErrors.patient_id
                          ? "bill-patient-error"
                          : undefined
                      }
                      className={
                        billFormErrors.patient_id
                          ? "h-10 border-red-500 bg-white text-base focus-visible:ring-red-200 sm:text-sm"
                          : "h-10 border-slate-300 bg-white text-base sm:text-sm"
                      }
                      onChange={(e) => {
                        setPatientSearchTerm(e.target.value);
                        setShowPatientResults(true);
                        if (!e.target.value.trim()) {
                          setBillFormData((prev) => ({
                            ...prev,
                            patient_id: "",
                            appointment_id: "",
                          }));
                          setAppointmentSearchTerm("");
                          setPrescriptionHistory([]);
                        }
                        if (billFormErrors.patient_id) {
                          setBillFormErrors((prev) => ({
                            ...prev,
                            patient_id: undefined,
                          }));
                        }
                      }}
                    />
                    {billFormErrors.patient_id && (
                      <p
                        id="bill-patient-error"
                        role="alert"
                        className="flex items-center gap-1.5 text-xs font-medium text-red-600"
                      >
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                        {billFormErrors.patient_id}
                      </p>
                    )}
                    {showPatientResults && patientSearchTerm.trim() && (
                      <div className="max-h-48 overflow-y-auto rounded-md border border-slate-200 bg-white shadow-lg">
                        {filteredPatients.length === 0 && (
                          <p className="p-3 text-sm text-muted-foreground">
                            No patient found
                          </p>
                        )}
                        {filteredPatients.map((patient) => (
                          <button
                            key={patient.id}
                            type="button"
                            className="w-full text-left p-3 border-b last:border-b-0 hover:bg-blue-50 transition-colors"
                            onClick={() => {
                              setBillFormData((prev) => ({
                                ...prev,
                                patient_id: String(patient.id),
                                appointment_id: "",
                              }));
                              setPatientSearchTerm(
                                `${cleanDisplayName(patient.full_name)} | ID: ${patient.id} | ${patient.phone || "-"}`,
                              );
                              setAppointmentSearchTerm("");
                              setShowPatientResults(false);
                              setBillFormErrors((prev) => ({
                                ...prev,
                                patient_id: undefined,
                                appointment_id: undefined,
                              }));
                              void fetchPrescriptionHistory(String(patient.id));
                            }}
                          >
                            <p className="text-sm font-medium text-slate-800">
                              {cleanDisplayName(patient.full_name)}
                            </p>
                            <p className="text-xs text-slate-500">
                              ID: {patient.id} | Mobile: {patient.phone || "-"}
                            </p>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Appointment search */}
                  <div className="relative space-y-1.5">
                    <Label
                      htmlFor="bill-appointment"
                      className="text-sm font-medium text-slate-700"
                    >
                      Appointment{" "}
                      <span className="text-red-600" aria-hidden="true">
                        *
                      </span>
                    </Label>
                    <Input
                      id="bill-appointment"
                      ref={appointmentInputRef}
                      placeholder="Type date or appointment ID"
                      value={appointmentSearchTerm}
                      disabled={!billFormData.patient_id}
                      aria-invalid={Boolean(billFormErrors.appointment_id)}
                      aria-describedby={
                        billFormErrors.appointment_id
                          ? "bill-appointment-error"
                          : "bill-appointment-help"
                      }
                      className={
                        billFormErrors.appointment_id
                          ? "h-10 border-red-500 bg-white text-base focus-visible:ring-red-200 sm:text-sm"
                          : "h-10 border-slate-300 bg-white text-base sm:text-sm"
                      }
                      onChange={(e) => {
                        const nextValue = e.target.value;
                        setAppointmentSearchTerm(nextValue);
                        if (!nextValue.trim()) {
                          setShowAppointmentResults(false);
                          setBillFormData((prev) => ({
                            ...prev,
                            appointment_id: "",
                          }));
                          if (billFormData.patient_id)
                            void fetchPrescriptionHistory(
                              billFormData.patient_id,
                            );
                          else setPrescriptionHistory([]);
                          return;
                        }
                        setBillFormData((prev) => ({
                          ...prev,
                          appointment_id: "",
                        }));
                        setShowAppointmentResults(true);
                        if (billFormErrors.appointment_id) {
                          setBillFormErrors((prev) => ({
                            ...prev,
                            appointment_id: undefined,
                          }));
                        }
                      }}
                    />
                    {billFormErrors.appointment_id && (
                      <p
                        id="bill-appointment-error"
                        role="alert"
                        className="flex items-center gap-1.5 text-xs font-medium text-red-600"
                      >
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                        {billFormErrors.appointment_id}
                      </p>
                    )}
                    {showAppointmentResults &&
                      appointmentSearchTerm.trim() &&
                      billFormData.patient_id && (
                        <div className="max-h-48 overflow-y-auto rounded-md border bg-white">
                          {filteredAppointments.length === 0 && (
                            <p className="p-3 text-sm text-muted-foreground">
                              No completed appointment found
                            </p>
                          )}
                          {filteredAppointments.map((appt) => (
                            <button
                              key={appt.id}
                              type="button"
                              className="w-full text-left p-3 border-b last:border-b-0 hover:bg-emerald-50 transition-colors"
                              onClick={() => {
                                setBillFormData((prev) => ({
                                  ...prev,
                                  appointment_id: String(appt.id),
                                }));
                                setAppointmentSearchTerm(
                                  `${formatDate(appt.appointment_date)}, | ${appt.appointment_time}| Appt ID: ${appt.id}`,
                                );
                                setShowAppointmentResults(false);
                                setBillFormErrors((prev) => ({
                                  ...prev,
                                  appointment_id: undefined,
                                }));
                                void fetchPrescriptionHistory(
                                  billFormData.patient_id,
                                  String(appt.id),
                                );
                              }}
                            >
                              <p className="text-sm font-medium text-slate-800">
                                {formatDate(appt.appointment_date)}{" "}
                                {appt.appointment_time}
                              </p>
                              <p className="text-xs text-slate-500">
                                Appt ID: {appt.id} | Status:{" "}
                                {String(appt.status || "-")}
                              </p>
                            </button>
                          ))}
                        </div>
                      )}
                    <p
                      id="bill-appointment-help"
                      className="text-xs text-muted-foreground"
                    >
                      Only completed appointments are shown
                    </p>
                  </div>
                </div>
              </section>

              {/* Prescription History */}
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
                  {billFormData.patient_id && (
                    <Badge
                      variant="secondary"
                      className="h-6 bg-white text-slate-600"
                    >
                      {prescriptionTotal}{" "}
                      {prescriptionTotal === 1 ? "record" : "records"}
                    </Badge>
                  )}
                </div>
                {!billFormData.patient_id && (
                  <p className="mt-2 pl-6 text-sm text-slate-500">
                    Select patient to view prescription history.
                  </p>
                )}
                {prescriptionLoading && (
                  <p className="mt-2 pl-6 text-sm text-slate-500">
                    Loading prescription history...
                  </p>
                )}
                {billFormData.patient_id &&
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
                    <p className="text-sm font-semibold text-teal-700">
                      Prescription #{prescription.id}
                    </p>
                    <div className="mt-1 grid gap-1 text-xs text-slate-500 sm:grid-cols-2">
                      <p>
                        Appointment Date:{" "}
                        <span className="font-medium text-slate-700">
                          {formatDate(prescription.appointment_date)}
                          {prescription.appointment_time
                            ? ` at ${prescription.appointment_time}`
                            : ""}
                        </span>
                      </p>
                      <p>
                        Prescribed On:{" "}
                        <span className="font-medium text-slate-700">
                          {formatDate(prescription.created_at)}
                        </span>
                      </p>
                    </div>
                    <p className="mt-2 text-sm text-slate-700">
                      Appointment ID: {prescription.appointment_id ?? "-"}
                    </p>
                    <p className="text-sm mt-1 text-slate-700">
                      Diagnosis: {prescription.diagnosis || "-"}
                    </p>
                    <p className="text-sm text-slate-700">
                      Advice: {prescription.advice || "-"}
                    </p>
                    <p className="text-sm font-semibold mt-2 text-slate-700">
                      Medicines:
                    </p>
                    {prescription.items?.length ? (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {prescription.items.map((item, idx) => {
                          const tone =
                            idx % 4 === 0
                              ? "bg-emerald-100 text-emerald-800 border-emerald-200"
                              : idx % 4 === 1
                                ? "bg-blue-100 text-blue-800 border-blue-200"
                                : idx % 4 === 2
                                  ? "bg-amber-100 text-amber-800 border-amber-200"
                                  : "bg-rose-100 text-rose-800 border-rose-200";
                          return (
                            <span
                              key={`${item.id}-${idx}`}
                              className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-medium ${tone}`}
                            >
                              {item.medicine_name}
                              {item.dosage ? ` (${item.dosage})` : ""}
                            </span>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-sm text-slate-800">-</p>
                    )}
                  </div>
                ))}
                <ListPagination
                  className="mt-3 border-slate-200 px-0 pb-0"
                  currentPage={prescriptionPage}
                  itemLabel="prescriptions"
                  onPageChange={(page) =>
                    void fetchPrescriptionHistory(
                      billFormData.patient_id,
                      billFormData.appointment_id || undefined,
                      page,
                    )
                  }
                  pageSize={DEFAULT_PAGE_SIZE}
                  totalItems={prescriptionTotal}
                />
              </section>

              {/* Payment Method & Status */}
              <section className="space-y-5 bg-white px-4 py-5 sm:px-7 sm:py-6">
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-blue-50 text-blue-700">
                    <CreditCard className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      Payment Details
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Set the payment method, bill status and notes.
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label className="text-sm font-medium text-slate-700">
                      Payment Method
                    </Label>
                    <Select
                      value={billFormData.payment_method}
                      onValueChange={(value) =>
                        setBillFormData((prev) => ({
                          ...prev,
                          payment_method: value,
                        }))
                      }
                    >
                      <SelectTrigger className="h-10 border-slate-300 bg-white text-base sm:text-sm">
                        <SelectValue placeholder="Payment method" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="cash">Cash</SelectItem>
                        <SelectItem value="card">Card</SelectItem>
                        <SelectItem value="upi">UPI</SelectItem>
                        <SelectItem value="cheque">Cheque</SelectItem>
                        <SelectItem value="bank_transfer">
                          Bank Transfer
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-sm font-medium text-slate-700">
                      Status
                    </Label>
                    <Select
                      value={billFormData.status}
                      onValueChange={(value) =>
                        setBillFormData((prev) => ({
                          ...prev,
                          status: value as TreatmentBill["status"],
                        }))
                      }
                    >
                      <SelectTrigger className="h-10 border-slate-300 bg-white text-base sm:text-sm">
                        <SelectValue placeholder="Status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pending">Pending</SelectItem>
                        <SelectItem value="paid">Paid</SelectItem>
                        <SelectItem value="partial">
                          Partially Paid
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-sm font-medium text-slate-700">
                    Description
                  </Label>
                  <Textarea
                    placeholder="Bill description"
                    rows={2}
                    className="min-h-20 resize-y border-slate-300 bg-white text-base sm:text-sm"
                    value={billFormData.description}
                    onChange={(e) =>
                      setBillFormData((prev) => ({
                        ...prev,
                        description: e.target.value,
                      }))
                    }
                  />
                </div>
              </section>

              {/* Bill Items Section */}
              <section className="space-y-5 border-t border-slate-200 bg-white px-4 py-5 sm:px-7 sm:py-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-emerald-50 text-emerald-700">
                      <Receipt className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        Charges & Services
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Add a consultation fee or detailed service items.
                      </p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-9 border-slate-300 bg-white"
                    onClick={() => setShowServiceItemForm((prev) => !prev)}
                  >
                    {showServiceItemForm ? (
                      <X className="mr-2 h-4 w-4" />
                    ) : (
                      <Plus className="mr-2 h-4 w-4" />
                    )}
                    {showServiceItemForm ? "Close Form" : "Add Service"}
                  </Button>
                </div>

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label className="text-sm font-medium text-slate-700">
                      Consultant Fees
                    </Label>
                    <Input
                      ref={consultantFeeInputRef}
                      type="number"
                      min="0"
                      step="0.01"
                      aria-invalid={Boolean(billFormErrors.amount)}
                      aria-describedby={
                        billFormErrors.amount
                          ? "bill-amount-error"
                          : "bill-amount-help"
                      }
                      className={
                        billFormErrors.amount
                          ? "h-10 border-red-500 bg-white text-base focus-visible:ring-red-200 sm:text-sm"
                          : "h-10 border-slate-300 bg-white text-base sm:text-sm"
                      }
                      value={
                        billFormData.items.length > 0
                          ? billFormData.subtotal
                          : billFormData.total_amount
                      }
                      onChange={(e) => {
                        const value = parseFloat(e.target.value) || 0;
                        if (billFormData.items.length > 0) return;
                        setBillFormData((prev) => ({
                          ...prev,
                          subtotal: value,
                          discount_amount: 0,
                          tax_amount: 0,
                          total_amount: value,
                        }));
                        if (value > 0 && billFormErrors.amount) {
                          setBillFormErrors((prev) => ({
                            ...prev,
                            amount: undefined,
                          }));
                        }
                      }}
                    />
                    {billFormErrors.amount && (
                      <p
                        id="bill-amount-error"
                        role="alert"
                        className="flex items-center gap-1.5 text-xs font-medium text-red-600"
                      >
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                        {billFormErrors.amount}
                      </p>
                    )}
                    <p
                      id="bill-amount-help"
                      className="text-xs text-muted-foreground"
                    >
                      Use this for simple treatment billing without adding
                      service items.
                    </p>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-sm font-medium text-slate-700">
                      Paid Amount
                    </Label>
                    <Input
                      type="text"
                      inputMode="decimal"
                      placeholder="0.00"
                      className="h-10 border-slate-300 bg-white text-base sm:text-sm"
                      value={paidAmountInput}
                      onChange={(e) => {
                        const raw = e.target.value;
                        // Allow digits, one decimal point, and empty string
                        if (raw === "" || /^\d*\.?\d*$/.test(raw)) {
                          setPaidAmountInput(raw);
                          setBillFormData((prev) => ({
                            ...prev,
                            paid_amount: parseFloat(raw) || 0,
                          }));
                        }
                      }}
                      onBlur={() => {
                        // Normalize on blur: "3." → "3", "" → ""
                        const num = parseFloat(paidAmountInput);
                        setPaidAmountInput(isNaN(num) ? "" : String(num));
                      }}
                    />
                  </div>
                </div>

                {showServiceItemForm && (
                  <div className="space-y-4 rounded-md border border-slate-200 bg-slate-50 p-3 sm:p-5">
                    <div className="flex items-center gap-2">
                      <Plus
                        className="h-4 w-4 text-teal-700"
                        aria-hidden="true"
                      />
                      <p className="text-sm font-semibold text-slate-800">
                        New Service Item
                      </p>
                    </div>
                    {serviceCatalog.length > 0 && (
                      <div className="space-y-1.5">
                        <Label className="text-xs font-medium text-slate-600">
                          Select from Service Catalog (Optional)
                        </Label>
                        <SearchableDropdown
                          value={selectedServiceId}
                          options={serviceCatalog.map((s) => ({
                            value: String(s.id),
                            label: `${s.name} · ₹${Number(s.default_price || 0).toLocaleString("en-IN")}${s.billing_category_name ? ` (${s.billing_category_name})` : ""}`,
                          }))}
                          placeholder="Choose a saved service to auto-fill rate & tax..."
                          searchPlaceholder="Search services or category..."
                          icon={Tag}
                          onChange={(val) => {
                            setSelectedServiceId(val);
                            const svc = serviceCatalog.find((s) => String(s.id) === val);
                            if (!svc) return;
                            setItemInput((prev) => ({
                              ...prev,
                              service_id: svc.id,
                              billing_category_id: svc.billing_category_id ?? null,
                              billing_category_name: svc.billing_category_name ?? null,
                              service_name: svc.name,
                              service_code: svc.service_code || "",
                              unit_price: Number(svc.default_price || 0),
                              tax_pct: Number(svc.tax_percent || 0),
                            }));
                          }}
                        />
                      </div>
                    )}
                    <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 lg:grid-cols-4">
                      <div className="space-y-1.5 lg:col-span-2">
                        <Label className="text-xs font-medium text-slate-600">
                          Service Name
                        </Label>
                        <Input
                          placeholder="e.g., OPD Consultation"
                          className="h-10 bg-white text-base sm:h-9 sm:text-sm"
                          value={itemInput.service_name}
                          onChange={(e) =>
                            setItemInput((prev) => ({
                              ...prev,
                              service_name: e.target.value,
                            }))
                          }
                        />
                      </div>
                      <div className="space-y-1.5 lg:col-span-2">
                        <Label className="text-xs font-medium text-slate-600">
                          Service Code
                        </Label>
                        <Input
                          placeholder="e.g., CONS001"
                          className="h-10 bg-white text-base sm:h-9 sm:text-sm"
                          value={itemInput.service_code}
                          onChange={(e) =>
                            setItemInput((prev) => ({
                              ...prev,
                              service_code: e.target.value,
                            }))
                          }
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-medium text-slate-600">
                          Quantity
                        </Label>
                        <Input
                          type="number"
                          min="1"
                          className="h-10 bg-white text-base sm:h-9 sm:text-sm"
                          value={itemInput.quantity}
                          onKeyDown={preventNegativeInput}
                          onChange={(e) =>
                            setItemInput((prev) => ({
                              ...prev,
                              quantity: parseInt(e.target.value) || 1,
                            }))
                          }
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-medium text-slate-600">
                          Unit Price
                        </Label>
                        <Input
                          type="number"
                          min="0"
                          step="0.01"
                          className="h-10 bg-white text-base sm:h-9 sm:text-sm"
                          value={itemInput.unit_price}
                          onKeyDown={preventNegativeInput}
                          onChange={(e) =>
                            setItemInput((prev) => ({
                              ...prev,
                              unit_price: parseFloat(e.target.value) || 0,
                            }))
                          }
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-medium text-slate-600">
                          Discount %
                        </Label>
                        <Input
                          type="number"
                          min="0"
                          max="100"
                          step="0.01"
                          className="h-10 bg-white text-base sm:h-9 sm:text-sm"
                          value={itemInput.discount_pct}
                          onKeyDown={preventNegativeInput}
                          onChange={(e) =>
                            setItemInput((prev) => ({
                              ...prev,
                              discount_pct: parseFloat(e.target.value) || 0,
                            }))
                          }
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-medium text-slate-600">
                          Tax %
                        </Label>
                        <Input
                          type="number"
                          min="0"
                          max="100"
                          step="0.01"
                          className="h-10 bg-white text-base sm:h-9 sm:text-sm"
                          value={itemInput.tax_pct}
                          onKeyDown={preventNegativeInput}
                          onChange={(e) =>
                            setItemInput((prev) => ({
                              ...prev,
                              tax_pct: parseFloat(e.target.value) || 0,
                            }))
                          }
                        />
                      </div>
                    </div>
                    <Button
                      type="button"
                      onClick={addBillItem}
                      className="h-9 w-full bg-teal-600 text-white hover:bg-teal-700 sm:ml-auto sm:w-auto"
                      size="sm"
                    >
                      <Plus className="mr-2 h-4 w-4" />
                      Add Item
                    </Button>
                  </div>
                )}

                {billFormData.items.length > 0 && (
                  <div className="space-y-3">
                    <p className="text-sm font-semibold text-slate-800">
                      Items ({billFormData.items.length})
                    </p>
                    <div className="space-y-2 sm:hidden">
                      {billFormData.items.map((item, index) => (
                        <div
                          key={`${item.service_code}-${index}`}
                          className="rounded-md border border-slate-200 bg-white p-3"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="break-words text-sm font-semibold text-slate-900">
                                {item.service_name}
                              </p>
                              {item.billing_category_name && (
                                <span className="mt-0.5 inline-block rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-medium text-teal-700">
                                  {item.billing_category_name}
                                </span>
                              )}
                              <p className="mt-1 text-xs text-slate-500">
                                {item.service_code || "No service code"}
                              </p>
                            </div>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 shrink-0"
                              aria-label={`Remove ${item.service_name}`}
                              onClick={() => removeBillItem(index)}
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </div>
                          <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                            <div>
                              <p className="text-slate-500">Qty</p>
                              <p className="mt-1 font-medium">{item.quantity}</p>
                            </div>
                            <div>
                              <p className="text-slate-500">Rate</p>
                              <p className="mt-1 font-medium">
                                {formatCurrency(item.unit_price)}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="text-slate-500">Total</p>
                              <p className="mt-1 font-semibold text-teal-700">
                                {formatCurrency(item.total_price)}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="hidden overflow-x-auto rounded-md border border-slate-200 sm:block">
                      <Table className="text-sm">
                        <TableHeader>
                          <TableRow>
                            <TableHead className="text-xs">Service</TableHead>
                            <TableHead className="text-xs">Code</TableHead>
                            <TableHead className="text-xs">Qty</TableHead>
                            <TableHead className="text-xs">
                              Unit Price
                            </TableHead>
                            <TableHead className="text-xs">Total</TableHead>
                            <TableHead className="text-xs w-10">
                              Action
                            </TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {billFormData.items.map((item, index) => (
                            <TableRow key={index}>
                              <TableCell>
                                <div>
                                  <span>{item.service_name}</span>
                                  {item.billing_category_name && (
                                    <span className="ml-2 inline-block rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-medium text-teal-700">
                                      {item.billing_category_name}
                                    </span>
                                  )}
                                </div>
                              </TableCell>
                              <TableCell>{item.service_code}</TableCell>
                              <TableCell>{item.quantity}</TableCell>
                              <TableCell>
                                {formatCurrency(item.unit_price)}
                              </TableCell>
                              <TableCell>
                                {formatCurrency(item.total_price)}
                              </TableCell>
                              <TableCell>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  className="h-6 w-6"
                                  onClick={() => removeBillItem(index)}
                                >
                                  <Trash2 className="h-4 w-4 text-destructive" />
                                </Button>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </div>
                )}

                {billFormData.items.length === 0 && (
                  <div className="flex min-h-16 items-center justify-center rounded-md border border-dashed border-slate-300 bg-slate-50 px-4 text-center">
                    <p className="text-sm text-slate-500">
                      No service items added
                    </p>
                  </div>
                )}
              </section>

              {/* Totals */}
              <section className="space-y-4 border-t border-slate-200 bg-slate-50 px-4 py-5 sm:px-7 sm:py-6">
                <p className="text-sm font-semibold text-slate-900">
                  Bill Summary
                </p>
                <div className="grid grid-cols-2 gap-x-8 gap-y-3 rounded-md border border-slate-200 bg-white p-4 sm:grid-cols-3">
                  <div>
                    <span className="text-xs text-slate-500">Subtotal</span>
                    <p className="mt-1 font-semibold text-slate-900">
                      {formatCurrency(billFormData.subtotal)}
                    </p>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500">Discount</span>
                    <p className="mt-1 font-semibold text-slate-900">
                      -{formatCurrency(billFormData.discount_amount)}
                    </p>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500">Tax</span>
                    <p className="mt-1 font-semibold text-slate-900">
                      +{formatCurrency(billFormData.tax_amount)}
                    </p>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500">Total</span>
                    <p className="mt-1 text-base font-bold text-teal-700">
                      {formatCurrency(billFormData.total_amount)}
                    </p>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500">Paid</span>
                    <p className="mt-1 font-semibold text-emerald-700">
                      {formatCurrency(billFormData.paid_amount)}
                    </p>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500">Pending</span>
                    <p className="mt-1 font-semibold text-red-600">
                      {formatCurrency(
                        billFormData.total_amount - billFormData.paid_amount,
                      )}
                    </p>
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
                  {formatCurrency(
                    Math.max(
                      billFormData.total_amount - billFormData.paid_amount,
                      0,
                    ),
                  )}
                </span>
              </div>
              <div className="grid w-full grid-cols-2 gap-2 min-[480px]:ml-auto min-[480px]:flex min-[480px]:w-auto min-[480px]:justify-end">
                <Button
                  type="button"
                  variant="outline"
                  className="h-10 w-full border-slate-300 px-3 min-[480px]:w-auto min-[480px]:min-w-24"
                  onClick={() => setBillModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  onClick={submitBill}
                  disabled={
                    loading || (editingBillId ? !canEditBill : !canAddBill)
                  }
                  className="h-10 w-full bg-teal-600 px-3 text-white hover:bg-teal-700 min-[480px]:w-auto min-[480px]:min-w-32"
                >
                  {loading
                    ? "Saving..."
                    : editingBillId
                      ? "Update Bill"
                      : "Create Bill"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* View Bill Modal */}
        <Dialog open={viewBillModalOpen} onOpenChange={setViewBillModalOpen}>
          <DialogContent className="flex h-[calc(100dvh-1.5rem)] w-[calc(100vw-1.5rem)] max-w-none flex-col gap-0 overflow-hidden rounded-md border border-slate-200 border-t-4 border-t-teal-500 p-0 shadow-2xl sm:h-auto sm:max-h-[94dvh] sm:w-[calc(100vw-2rem)] sm:max-w-5xl">
            <DialogHeader className="shrink-0 border-b border-slate-200 bg-white px-4 py-4 pr-12 text-left sm:px-6 sm:py-5 sm:pr-14">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-teal-600 text-white">
                  <Receipt className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <DialogTitle className="text-lg text-slate-950 sm:text-xl">
                    Treatment Invoice
                  </DialogTitle>
                  <DialogDescription className="mt-1 truncate">
                    {selectedBill?.bill_number ||
                      `Bill #${selectedBill?.id || "-"}`}
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>

            {selectedBill && (
              <div className="min-h-0 flex-1 overflow-y-auto bg-slate-100 p-3 sm:p-6">
                <div
                  ref={billInvoiceRef}
                  id="treatment-bill-invoice"
                  className="mx-auto min-h-[720px] w-full max-w-[860px] overflow-hidden border border-slate-200 bg-white text-slate-800 shadow-sm max-sm:min-h-0"
                >
                  <header className="border-b-2 border-teal-600 px-5 py-6 sm:px-8">
                    <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
                      <div className="min-w-0">
                        <div className="flex items-center gap-3">
                          {invoiceClinicLogo && (
                            <div className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden bg-white">
                              <img
                                src={getClinicLogoUrl(invoiceClinicLogo)}
                                alt={`${selectedBill.clinic_name || "Clinic"} logo`}
                                className="h-full w-full bg-white object-contain"
                                onError={(event) => {
                                  event.currentTarget.parentElement?.remove();
                                }}
                              />
                            </div>
                          )}
                          <div className="min-w-0">
                            <h2 className="break-words text-lg font-bold text-slate-950 sm:text-2xl">
                              {selectedBill.clinic_name || "Clinic"}
                            </h2>
                            <p className="text-xs font-semibold uppercase text-teal-700">
                              Patient Care & Treatment Services
                            </p>
                          </div>
                        </div>
                        <div className="mt-3 space-y-0.5 text-xs leading-5 text-slate-600">
                          <p>
                            {[
                              selectedBill.clinic_address,
                              selectedBill.clinic_city,
                              selectedBill.clinic_state,
                              selectedBill.clinic_postal_code,
                            ]
                              .filter(Boolean)
                              .join(", ") || "Clinic address"}
                          </p>
                          <p>
                            {[
                              selectedBill.clinic_phone,
                              selectedBill.clinic_email,
                            ]
                              .filter(Boolean)
                              .join(" | ") || "Clinic contact information"}
                          </p>
                        </div>
                      </div>
                      <div className="shrink-0 sm:text-right">
                        <p className="text-xs font-bold uppercase text-teal-700">
                          Treatment Invoice
                        </p>
                        <p className="mt-1 text-lg font-bold text-slate-950">
                          {selectedBill.bill_number ||
                            `TB-${String(selectedBill.id || "").padStart(5, "0")}`}
                        </p>
                        <p className="mt-1 text-sm text-slate-600">
                          Issued {formatDate(selectedBill.created_at)}
                        </p>
                      </div>
                    </div>
                  </header>

                  <main className="space-y-6 px-5 py-6 sm:px-8">
                    <section className="grid gap-5 border-b border-slate-200 pb-6 sm:grid-cols-2">
                      <div>
                        <p className="text-xs font-bold uppercase text-slate-500">
                          Bill To
                        </p>
                        <p className="mt-2 text-base font-bold text-slate-950">
                          {cleanDisplayName(selectedBill.patient_name) ||
                            "Patient"}
                        </p>
                        <div className="mt-1 space-y-0.5 text-sm text-slate-600">
                          <p>
                            Phone:{" "}
                            {selectedBill.patient_phone ||
                              selectedBill.phone ||
                              "-"}
                          </p>
                        </div>
                      </div>
                      <div className="sm:text-right">
                        <p className="text-xs font-bold uppercase text-slate-500">
                          Doctor & Appointment
                        </p>
                        <p className="mt-2 text-base font-bold text-slate-950">
                          {formatDoctorName(selectedBill.doctor_name)}
                        </p>
                        <div className="mt-1 space-y-0.5 text-sm text-slate-600">
                          <p>
                            Appointment:{" "}
                            {formatDate(selectedBill.appointment_date)}
                            {selectedBill.appointment_time
                              ? `, ${String(selectedBill.appointment_time).slice(0, 5)}`
                              : ""}
                          </p>
                        </div>
                      </div>
                    </section>

                    <section className="flex flex-col gap-2 rounded-md border border-teal-200 bg-teal-50 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
                      <p className="text-slate-700">
                        Payment Method:{" "}
                        <span className="font-semibold capitalize text-slate-950">
                          {selectedBill.payment_method || "-"}
                        </span>
                      </p>
                      <div>{getStatusBadge(selectedBill.status)}</div>
                    </section>

                    <section>
                      <p className="mb-3 text-xs font-bold uppercase text-slate-500">
                        Treatment & Service Items
                      </p>
                      <div className="invoice-mobile-items space-y-2 md:hidden">
                        {(selectedBill.items || []).map((item, index) => (
                          <div
                            key={item.id || index}
                            className="rounded-md border border-slate-200 p-3"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <p className="break-words text-sm font-semibold text-slate-900">
                                  {item.service_name}
                                </p>
                                {item.service_code &&
                                  item.service_code.trim().toUpperCase() !==
                                    "DOC_FEES" && (
                                  <p className="mt-1 text-xs text-slate-500">
                                    {item.service_code}
                                  </p>
                                )}
                              </div>
                              <span className="shrink-0 text-sm font-bold text-slate-950">
                                {formatCurrency(item.total_price)}
                              </span>
                            </div>
                            <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                              <div>
                                <p className="text-slate-500">Qty</p>
                                <p className="mt-1 font-medium">
                                  {item.quantity}
                                </p>
                              </div>
                              <div>
                                <p className="text-slate-500">Rate</p>
                                <p className="mt-1 font-medium">
                                  {formatCurrency(item.unit_price)}
                                </p>
                              </div>
                              <div>
                                <p className="text-slate-500">Discount</p>
                                <p className="mt-1 font-medium">
                                  {Number(item.discount_pct || 0)}%
                                </p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                      <div className="invoice-table-items hidden overflow-x-auto border border-slate-200 md:block">
                        <table className="w-full min-w-[640px] border-collapse text-sm">
                          <thead>
                            <tr className="bg-slate-900 text-white">
                              <th className="w-12 px-3 py-3 text-center">#</th>
                              <th className="px-3 py-3 text-left">Item</th>
                              <th className="px-3 py-3 text-right">Qty</th>
                              <th className="px-3 py-3 text-right">Rate</th>
                              <th className="px-3 py-3 text-right">Disc.</th>
                              <th className="px-3 py-3 text-right">Total</th>
                            </tr>
                          </thead>
                          <tbody>
                            {(selectedBill.items || []).map((item, index) => (
                              <tr
                                key={item.id || index}
                                className="border-b border-slate-200 last:border-b-0"
                              >
                                <td className="px-3 py-3 text-center text-slate-500">
                                  {index + 1}
                                </td>
                                <td className="px-3 py-3">
                                  <p className="font-semibold text-slate-900">
                                    {item.service_name}
                                  </p>
                                  {item.service_code &&
                                    item.service_code.trim().toUpperCase() !==
                                      "DOC_FEES" && (
                                    <p className="text-xs text-slate-500">
                                      {item.service_code}
                                    </p>
                                  )}
                                </td>
                                <td className="px-3 py-3 text-right">
                                  {item.quantity}
                                </td>
                                <td className="px-3 py-3 text-right">
                                  {formatCurrency(item.unit_price)}
                                </td>
                                <td className="px-3 py-3 text-right">
                                  {Number(item.discount_pct || 0)}%
                                </td>
                                <td className="px-3 py-3 text-right font-semibold">
                                  {formatCurrency(item.total_price)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </section>

                    <section className="grid gap-5 border-t border-slate-200 pt-6 sm:grid-cols-[1fr_300px]">
                      <div className="text-sm text-slate-600">
                        <p className="text-xs font-bold uppercase text-slate-500">
                          Notes
                        </p>
                        <p className="mt-2 leading-6">
                          {selectedBill.description ||
                            "Thank you for choosing us for your care."}
                        </p>
                        <p className="mt-4">
                          Prepared by:{" "}
                          <span className="font-semibold text-slate-800">
                            {cleanDisplayName(selectedBill.accountant_name) ||
                              "Clinic billing team"}
                          </span>
                        </p>
                      </div>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between text-slate-600">
                          <span>Subtotal</span>
                          <span>{formatCurrency(selectedBill.subtotal)}</span>
                        </div>
                        <div className="flex justify-between text-slate-600">
                          <span>Discount</span>
                          <span>
                            -{formatCurrency(selectedBill.discount_amount)}
                          </span>
                        </div>
                        <div className="flex justify-between text-slate-600">
                          <span>Tax</span>
                          <span>+{formatCurrency(selectedBill.tax_amount)}</span>
                        </div>
                        <div className="flex justify-between border-y border-slate-300 py-3 text-base font-bold text-slate-950">
                          <span>Total</span>
                          <span>{formatCurrency(selectedBill.total_amount)}</span>
                        </div>
                        <div className="flex justify-between text-emerald-700">
                          <span>Amount Paid</span>
                          <span className="font-semibold">
                            {formatCurrency(selectedBill.paid_amount)}
                          </span>
                        </div>
                        <div className="flex justify-between font-bold text-rose-700">
                          <span>Balance Due</span>
                          <span>
                            {formatCurrency(
                              Math.max(
                                0,
                                Number(selectedBill.total_amount) -
                                  Number(selectedBill.paid_amount),
                              ),
                            )}
                          </span>
                        </div>
                      </div>
                    </section>
                  </main>

                  <footer className="border-t border-slate-200 bg-slate-50 px-5 py-4 text-center text-xs text-slate-500 sm:px-8">
                    This is a system-generated treatment invoice. Thank you for
                    your visit.
                  </footer>
                </div>
              </div>
            )}

            <div className="flex shrink-0 flex-col gap-2 border-t border-slate-200 bg-white px-4 py-3 min-[480px]:flex-row min-[480px]:items-center min-[480px]:justify-between sm:px-6 sm:py-4">
              <Button
                type="button"
                variant="outline"
                className="h-10 w-full border-slate-300 text-slate-700 min-[480px]:w-auto"
                onClick={() => setViewBillModalOpen(false)}
              >
                <X className="mr-2 h-4 w-4" aria-hidden="true" />
                Close
              </Button>
              <div className="grid w-full grid-cols-2 gap-2 min-[480px]:w-auto min-[480px]:flex">
                <Button
                  type="button"
                  variant="outline"
                  permissionIgnore
                  className="h-10 border-teal-200 bg-teal-50 px-2 text-teal-800 hover:bg-teal-100 hover:text-teal-900 sm:px-4"
                  disabled={loading || !selectedBill}
                  onClick={printBillInvoice}
                >
                  <Printer className="mr-2 h-4 w-4" aria-hidden="true" />
                  Print Bill
                </Button>
                <Button
                  type="button"
                  permissionIgnore
                  disabled={loading || !selectedBill?.id}
                  className="h-10 bg-teal-600 px-2 text-white shadow-sm hover:bg-teal-700 sm:px-4"
                  onClick={() =>
                    selectedBill?.id &&
                    downloadBillPDF(String(selectedBill.id))
                  }
                >
                  <Download className="mr-2 h-4 w-4" aria-hidden="true" />
                  Download PDF
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Add Payment Dialog */}
        <Dialog open={showPaymentDialog} onOpenChange={setShowPaymentDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Record Payment</DialogTitle>
              <DialogDescription>
                Add payment for bill #{selectedBillForAction}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-1">
                <Label>Amount Paid</Label>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="Enter amount"
                  value={paymentInput}
                  onKeyDown={preventNegativeInput}
                  onChange={(e) => setPaymentInput(e.target.value)}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setShowPaymentDialog(false);
                  setPaymentInput("");
                }}
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handleAddPayment}
                disabled={loading || !paymentInput}
              >
                {loading ? "Processing..." : "Record Payment"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Cancel Bill Dialog */}
        <AlertDialog open={showCancelDialog} onOpenChange={setShowCancelDialog}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Cancel Bill</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to cancel this bill? This action cannot be
                undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <div className="space-y-4">
              <div className="space-y-1">
                <Label>Cancellation Reason (Optional)</Label>
                <Textarea
                  placeholder="Enter reason for cancellation"
                  rows={3}
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <AlertDialogCancel>No, Keep It</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleCancelBill}
                disabled={loading}
                className="bg-destructive hover:bg-destructive/90"
              >
                {loading ? "Cancelling..." : "Yes, Cancel Bill"}
              </AlertDialogAction>
            </div>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </DashboardLayout>
  );
}
