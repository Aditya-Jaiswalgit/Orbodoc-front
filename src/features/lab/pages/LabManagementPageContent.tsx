import { API_ROOT } from "@/config/api";
import { useEffect, useMemo, useState, useCallback, useRef } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { RefreshButton } from "@/components/common/RefreshButton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ListPagination } from "@/components/ui/list-pagination";
import { useClientPagination } from "@/hooks/useClientPagination";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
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
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  TestTube,
  Loader2,
  Plus,
  Pencil,
  Trash2,
  Eye,
  Download,
  Printer,
  AlertCircle,
  Search,
  User,
  FileText,
  XCircle,
  X,
  Activity,
  UsersRound,
  ClipboardCheck,
} from "lucide-react";
import { toast } from "sonner";
import { useObjectPermission } from "@/features/permissions/useObjectPermission";
import { useClinicBranding } from "@/components/layout/sidebar/useClinicBranding";
import { useSearchParams } from "react-router-dom";
import {
  fetchLabCatalog,
  fetchLabTests,
  type LabCatalogRecord,
  type LabTestRecord,
  updateLabTest,
  updateLabTestStatus,
} from "@/features/lab/services/labApi";
import {
  createLabReportJson,
  createLabReportWithFile,
  fetchLabReportById,
  fetchLabReportByLabTestId,
  fetchLabReports,
  type LabReportRecord,
  updateLabReport,
} from "@/features/lab/services/labApi";
import {
  createEmptyLabTestRow,
  createEmptyReportRow,
  extractClinicRows,
  labReportPrintStyles,
  normalizeClinicOptions,
  parseStoredJson,
  reportFieldPlaceholders,
} from "@/features/lab/tests/helpers";
import type {
  AppointmentLite,
  Doctor,
  InlineReportEditorState,
  LabTechnician,
  LabTestRow,
  Patient,
  PrescriptionHistory,
  ReportDataRow,
  ReportFormErrors,
  TestFormErrors,
} from "@/features/lab/tests/types";

type ReportEditorErrors = {
  price?: string;
  reportRows?: string;
  rows: Record<number, { parameter?: string; value?: string }>;
};

type PatientReportView = {
  clinicName: string;
  patientName: string;
  patientId: string;
  reports: LabReportRecord[];
  tests: LabTestRecord[];
};

export default function LabManagementPage() {
  const [searchParams] = useSearchParams();
  const dashboardLabStatus = String(searchParams.get("status") || "").trim();
  const dashboardClinicId = String(searchParams.get("clinic_id") || "").trim();
  const dashboardDate = String(searchParams.get("date") || "").trim();
  const dashboardDateFrom = String(searchParams.get("date_from") || "").trim();
  const dashboardDateTo = String(searchParams.get("date_to") || "").trim();
  const labPermission = useObjectPermission("Lab Tests");
  const reportPermission = useObjectPermission("Lab Reports");

  // State
  const [loading, setLoading] = useState(false);
  const [tests, setTests] = useState<LabTestRecord[]>([]);
  const [clinicCatalog, setClinicCatalog] = useState<LabCatalogRecord[]>([]);
  const [reports, setReports] = useState<LabReportRecord[]>([]);
  const checkedReportLabTestIdsRef = useRef<Set<number>>(new Set());
  const [patientFilter, setPatientFilter] = useState("");
  const [selectedClinicId, setSelectedClinicId] = useState<string>(
    dashboardClinicId,
  );
  const [clinicOptions, setClinicOptions] = useState<
    Array<{ id: string; name: string }>
  >([]);

  // Search states
  const [patientSearchTerm, setPatientSearchTerm] = useState("");
  const [patientSearchResults, setPatientSearchResults] = useState<Patient[]>(
    [],
  );
  const [showPatientDropdown, setShowPatientDropdown] = useState(false);

  const [doctorSearchTerm, setDoctorSearchTerm] = useState("");
  const [appointmentSearchTerm, setAppointmentSearchTerm] = useState("");
  const [showAppointmentDropdown, setShowAppointmentDropdown] = useState(false);
  const [appointments, setAppointments] = useState<AppointmentLite[]>([]);
  const [prescriptionHistory, setPrescriptionHistory] = useState<
    PrescriptionHistory[]
  >([]);
  const [patientLabTests, setPatientLabTests] = useState<LabTestRecord[]>([]);
  const [prescriptionLoading, setPrescriptionLoading] = useState(false);

  const [testSearchTerm, setTestSearchTerm] = useState("");
  const [testSearchResults, setTestSearchResults] = useState<LabTestRecord[]>(
    [],
  );
  const [showTestDropdown, setShowTestDropdown] = useState(false);

  const [currentUser, setCurrentUser] = useState<any>(null);

  // Dialog states
  const [isCreateTestDialogOpen, setIsCreateTestDialogOpen] = useState(false);
  const [isCreateReportDialogOpen, setIsCreateReportDialogOpen] =
    useState(false);
  const [isViewTestDialogOpen, setIsViewTestDialogOpen] = useState(false);
  const [isViewReportDialogOpen, setIsViewReportDialogOpen] = useState(false);
  const [isUpdateStatusDialogOpen, setIsUpdateStatusDialogOpen] =
    useState(false);
  const [isReportEditorDialogOpen, setIsReportEditorDialogOpen] =
    useState(false);
  const [
    selectedReportLabTestIdsByPatient,
    setSelectedReportLabTestIdsByPatient,
  ] = useState<Record<string, number[]>>({});
  const [expandedLabTestId, setExpandedLabTestId] = useState<number | null>(
    null,
  );
  const [inlineReportEditor, setInlineReportEditor] =
    useState<InlineReportEditorState | null>(null);
  const [savingInlineReport, setSavingInlineReport] = useState(false);
  const [patientReportView, setPatientReportView] =
    useState<PatientReportView | null>(null);
  const [selectedReport, setSelectedReport] = useState<LabReportRecord | null>(
    null,
  );

  // Form errors
  const [testFormErrors, setTestFormErrors] = useState<TestFormErrors>({});
  const [reportFormErrors, setReportFormErrors] = useState<ReportFormErrors>(
    {},
  );
  const [reportEditorErrors, setReportEditorErrors] =
    useState<ReportEditorErrors>({ rows: {} });

  // Form states
  const [newTest, setNewTest] = useState({
    clinic_id: "",
    patient_id: "",
    patient_name: "",
    doctor_id: "",
    doctor_name: "",
    appointment_id: "",
    test_name: "",
    test_code: "",
    test_type: "",
    urgency: "routine",
    price: "",
  });

  const [statusUpdate, setStatusUpdate] = useState({
    id: "",
    status: "sample_collected",
    sample_collected_at: "",
    result_uploaded_at: "",
    report_ready_at: "",
  });

  const [newReport, setNewReport] = useState({
    lab_test_id: "",
    lab_test_name: "",
    lab_technician_id: "",
    lab_technician_name: "",
    report_data: "",
    remarks: "",
    reference_range: "",
    is_abnormal: "0",
  });

  const [reportFile, setReportFile] = useState<File | null>(null);
  const [labTestRows, setLabTestRows] = useState<LabTestRow[]>([
    createEmptyLabTestRow(),
  ]);
  const [reportUpdate, setReportUpdate] = useState({ id: "", remarks: "" });

  const showSafeErrorToast = (error: unknown, fallbackMessage: string) => {
    const message = error instanceof Error ? error.message : fallbackMessage;
    if (String(message).toLowerCase().includes("failed to fetch")) {
      console.warn("Suppressed network fetch toast:", message);
      return;
    }
    toast.error(message || fallbackMessage);
  };

  const findClinicCatalogItem = useCallback(
    (test: Pick<LabTestRecord, "test_code" | "test_name">) => {
      const code = String(test.test_code || "").trim().toLowerCase();
      const name = String(test.test_name || "")
        .trim()
        .toLowerCase()
        .replace(/\s+/g, " ");
      const codeMatch = code
        ? clinicCatalog.find(
            (item) =>
              String(item.test_code || "").trim().toLowerCase() === code,
          )
        : undefined;
      if (codeMatch) return codeMatch;
      return name
        ? clinicCatalog.find(
            (item) =>
              String(item.test_name || "")
                .trim()
                .toLowerCase()
                .replace(/\s+/g, " ") === name,
          )
        : undefined;
    },
    [clinicCatalog],
  );

  const isTestAvailableInClinicInventory = useCallback(
    (test: LabTestRecord) => {
      const item = findClinicCatalogItem(test);
      return Boolean(
        item &&
          Number(item.is_available) === 1 &&
          Number(item.master_status) === 1,
      );
    },
    [findClinicCatalogItem],
  );

  const getClinicInventoryPrice = useCallback(
    (test: Pick<LabTestRecord, "test_code" | "test_name">) => {
      const item = findClinicCatalogItem(test);
      const price = Number(item?.price);
      return item && Number.isFinite(price) ? price : null;
    },
    [findClinicCatalogItem],
  );

  const mergeReportsIntoState = useCallback(
    (nextReports: LabReportRecord[]) => {
      if (nextReports.length === 0) return;
      setReports((prev) => {
        const map = new Map<number, LabReportRecord>();
        prev.forEach((report) => map.set(Number(report.lab_test_id), report));
        nextReports.forEach((report) =>
          map.set(Number(report.lab_test_id), report),
        );
        return Array.from(map.values());
      });
    },
    [],
  );

  const resolveReportForLabTest = useCallback(
    async (labTestId: number, options?: { force?: boolean }) => {
      const existing = reports.find(
        (report) => Number(report.lab_test_id) === Number(labTestId),
      );
      if (existing && !options?.force) return existing;

      try {
        const res = await fetchLabReportByLabTestId(labTestId);
        if (res.report) {
          mergeReportsIntoState([res.report]);
          return res.report;
        }
      } catch {
        return null;
      }
      return null;
    },
    [mergeReportsIntoState, reports],
  );

  const fetchReportForDownload = async (labTestId: number) => {
    try {
      const res = await fetchLabReportByLabTestId(labTestId);
      return res.report || null;
    } catch {
      return null;
    }
  };

  // Search functions
  const searchPatients = useCallback(
    async (searchTerm: string) => {
      if (!searchTerm.trim() || searchTerm.trim().length < 2) {
        setPatientSearchResults([]);
        return;
      }

      try {
        const params = new URLSearchParams({
          search: searchTerm,
          limit: "10",
        });
        if (selectedClinicId) params.set("clinic_id", selectedClinicId);
        const response = await fetch(
          `${API_ROOT}/patients?${params.toString()}`,
          {
            headers: {
              Authorization: `Bearer ${sessionStorage.getItem("token")}`,
            },
          },
        );
        const result = await response.json();
        let patients = [];
        if (result.success && result.data) {
          patients = Array.isArray(result.data)
            ? result.data
            : result.data.data || [];
        }
        setPatientSearchResults(patients);
        setShowPatientDropdown(true);
      } catch (error) {
        console.error("Error searching patients:", error);
      }
    },
    [selectedClinicId],
  );

  const searchDoctors = useCallback(
    async (searchTerm: string) => {
      if (!searchTerm.trim() || searchTerm.trim().length < 2) {
        setDoctorSearchResults([]);
        return;
      }

      try {
        const params = new URLSearchParams({
          search: searchTerm,
          limit: "10",
        });
        if (selectedClinicId) params.set("clinic_id", selectedClinicId);
        const response = await fetch(
          `${API_ROOT}/staff/doctors?${params.toString()}`,
          {
            headers: {
              Authorization: `Bearer ${sessionStorage.getItem("token")}`,
            },
          },
        );
        const result = await response.json();
        let doctors = [];
        if (result.success && result.data) {
          doctors = Array.isArray(result.data)
            ? result.data
            : result.data.data || [];
        }
        setDoctorSearchResults(doctors);
        setShowDoctorDropdown(true);
      } catch (error) {
        console.error("Error searching doctors:", error);
      }
    },
    [selectedClinicId],
  );

  const searchLabTests = useCallback(
    async (searchTerm: string) => {
      if (!searchTerm.trim() || searchTerm.trim().length < 2) {
        setTestSearchResults([]);
        return;
      }

      try {
        const params = new URLSearchParams({
          search: searchTerm,
          limit: "10",
        });
        if (selectedClinicId) params.set("clinic_id", selectedClinicId);
        const response = await fetch(
          `${API_ROOT}/labs/tests?${params.toString()}`,
          {
            headers: {
              Authorization: `Bearer ${sessionStorage.getItem("token")}`,
            },
          },
        );
        const result = await response.json();
        let tests_list = [];
        if (result.success && result.data) {
          tests_list = Array.isArray(result.data)
            ? result.data
            : result.data.data || [];
        }
        setTestSearchResults(tests_list);
        setShowTestDropdown(true);
      } catch (error) {
        console.error("Error searching tests:", error);
      }
    },
    [selectedClinicId],
  );

  const searchTechnicians = useCallback(
    async (searchTerm: string) => {
      if (!searchTerm.trim() || searchTerm.trim().length < 2) {
        setTechnicianSearchResults([]);
        return;
      }

      try {
        const params = new URLSearchParams({
          role: "lab_technician",
          search: searchTerm,
          limit: "10",
        });
        if (selectedClinicId) params.set("clinic_id", selectedClinicId);
        const response = await fetch(`${API_ROOT}/staff?${params.toString()}`, {
          headers: {
            Authorization: `Bearer ${sessionStorage.getItem("token")}`,
          },
        });
        const result = await response.json();
        let technicians = [];
        if (result.success && result.data) {
          technicians = Array.isArray(result.data)
            ? result.data
            : result.data.data || [];
        }
        setTechnicianSearchResults(technicians);
        setShowTechnicianDropdown(true);
      } catch (error) {
        console.error("Error searching technicians:", error);
      }
    },
    [selectedClinicId],
  );

  useEffect(() => {
    let mounted = true;
    const fromSession = parseStoredJson(sessionStorage.getItem("user"), {});
    const fromLocal = parseStoredJson(localStorage.getItem("user"), {});
    const user =
      fromSession && Object.keys(fromSession as Record<string, unknown>).length
        ? fromSession
        : fromLocal;
    setCurrentUser(user);

    const fallbackClinicId = String(
      sessionStorage.getItem("activeClinicId") ||
        localStorage.getItem("activeClinicId") ||
        (user as any)?.activeClinicId ||
        (user as any)?.clinicId ||
        (user as any)?.clinic_id ||
        "",
    ).trim();

    const storedClinics = normalizeClinicOptions(
      extractClinicRows(
        parseStoredJson(
          sessionStorage.getItem("clinics") || localStorage.getItem("clinics"),
          [],
        ),
      ),
    );

    const applyClinicOptions = (
      options: Array<{ id: string; name: string }>,
    ) => {
      if (!mounted) return;
      setClinicOptions(options);
      setSelectedClinicId((current) => {
        const currentStillAvailable = options.some(
          (clinic) => clinic.id === current,
        );
        const nextClinicId =
          current && currentStillAvailable
            ? current
            : options.find((clinic) => clinic.id === fallbackClinicId)?.id ||
              fallbackClinicId ||
              options[0]?.id ||
              "";
        setNewTest((prev) => ({ ...prev, clinic_id: nextClinicId }));
        return nextClinicId;
      });
    };

    applyClinicOptions(storedClinics);

    const loadClinicOptions = async () => {
      const token =
        sessionStorage.getItem("token") ||
        sessionStorage.getItem("accessToken") ||
        localStorage.getItem("token") ||
        localStorage.getItem("accessToken");
      if (!token) return;

      const endpoints = [
        `${API_ROOT}/clinics/my-clinics`,
        `${API_ROOT}/clinics`,
      ];
      for (const endpoint of endpoints) {
        try {
          const response = await fetch(endpoint, {
            headers: { Authorization: `Bearer ${token}` },
          });
          const result = await response.json().catch(() => ({}));
          if (!response.ok) continue;

          const apiClinics = normalizeClinicOptions(extractClinicRows(result));
          if (apiClinics.length > 0) {
            applyClinicOptions(apiClinics);
            sessionStorage.setItem("clinics", JSON.stringify(apiClinics));
            return;
          }
        } catch (error) {
          console.warn("Failed to load lab clinic options:", error);
        }
      }
    };

    void loadClinicOptions();

    return () => {
      mounted = false;
    };
  }, []);

  // Debounce searches
  useEffect(() => {
    const timer = setTimeout(() => searchPatients(patientSearchTerm), 500);
    return () => clearTimeout(timer);
  }, [patientSearchTerm, searchPatients]);

  useEffect(() => {
    const timer = setTimeout(() => searchLabTests(testSearchTerm), 500);
    return () => clearTimeout(timer);
  }, [testSearchTerm, searchLabTests]);

  const fetchPrescriptionHistory = useCallback(
    async (patientId: string, appointmentId?: string) => {
      if (!patientId) {
        setPrescriptionHistory([]);
        return [] as PrescriptionHistory[];
      }

      try {
        setPrescriptionLoading(true);
        const params = new URLSearchParams();
        params.append("patient_id", patientId);
        params.append("limit", "10");
        params.append("page", "1");
        if (selectedClinicId) params.append("clinic_id", selectedClinicId);
        if (appointmentId) params.append("appointment_id", appointmentId);

        const response = await fetch(
          `${API_ROOT}/prescriptions?${params.toString()}`,
          {
            headers: {
              Authorization: `Bearer ${sessionStorage.getItem("token")}`,
              "Content-Type": "application/json",
            },
          },
        );

        if (!response.ok)
          throw new Error("Failed to load prescription history");
        const result = await response.json();
        const rows = Array.isArray(result?.data?.data) ? result.data.data : [];

        const details = await Promise.all(
          rows.map(
            async (row: {
              id: number;
              appointment_id?: string | number;
              appointment_date?: string;
            }) => {
              const detailResponse = await fetch(
                `${API_ROOT}/prescriptions/${row.id}`,
                {
                  headers: {
                    Authorization: `Bearer ${sessionStorage.getItem("token")}`,
                    "Content-Type": "application/json",
                  },
                },
              );
              if (!detailResponse.ok) return null;
              const detail = await detailResponse.json();
              const prescription = detail?.data?.prescription || null;
              if (!prescription) return null;
              return {
                ...prescription,
                appointment_id:
                  prescription.appointment_id ?? row.appointment_id ?? null,
                appointment_date:
                  prescription.appointment_date ?? row.appointment_date ?? null,
              } as PrescriptionHistory;
            },
          ),
        );

        const normalized = details.filter(Boolean) as PrescriptionHistory[];
        setPrescriptionHistory(normalized);
        return normalized;
      } catch (error) {
        console.error("Error loading prescription history:", error);
        setPrescriptionHistory([]);
        return [] as PrescriptionHistory[];
      } finally {
        setPrescriptionLoading(false);
      }
    },
    [selectedClinicId],
  );

  const fetchCompletedAppointments = useCallback(
    async (patientId: string) => {
      if (!patientId) {
        setAppointments([]);
        return;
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
              Authorization: `Bearer ${sessionStorage.getItem("token")}`,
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
      } catch (error) {
        console.error("Error fetching completed appointments:", error);
        setAppointments([]);
      }
    },
    [selectedClinicId],
  );

  const fetchPatientLabTests = useCallback(
    async (patientId: string, appointmentId?: string) => {
      if (!patientId) {
        setPatientLabTests([]);
        return [] as LabTestRecord[];
      }
      try {
        const testsRes = await fetchLabTests(patientId, selectedClinicId);
        const allTests = testsRes.data || [];
        const filtered = appointmentId
          ? allTests.filter(
              (t) => String(t.appointment_id || "") === String(appointmentId),
            )
          : allTests;
        const inventoryPricedTests = filtered.map((test) => {
          const inventoryPrice = getClinicInventoryPrice(test);
          return inventoryPrice === null
            ? test
            : { ...test, price: inventoryPrice };
        });
        setPatientLabTests(inventoryPricedTests);
        return inventoryPricedTests;
      } catch (error) {
        console.error("Error fetching patient lab tests:", error);
        setPatientLabTests([]);
        return [] as LabTestRecord[];
      }
    },
    [getClinicInventoryPrice, selectedClinicId],
  );

  const getLabTestsForPrescription = useCallback(
    (prescription: PrescriptionHistory) => {
      if (!prescription.appointment_id) return [];
      return patientLabTests.filter(
        (t) =>
          String(t.appointment_id || "") ===
          String(prescription.appointment_id),
      );
    },
    [patientLabTests],
  );

  const mapLabTestToEditableRow = useCallback(
    (test: LabTestRecord): LabTestRow => {
      const inventoryPrice = getClinicInventoryPrice(test);
      return {
      lab_test_id: Number(test.id),
      selected: true,
      test_name: test.test_name || "",
      test_code: test.test_code || "",
      test_type: test.test_type || "",
      urgency: test.urgency || "routine",
      price:
        inventoryPrice !== null
          ? String(inventoryPrice)
          : test.price !== undefined && test.price !== null
          ? String(test.price)
          : "",
      report_rows: [createEmptyReportRow()],
      };
    },
    [getClinicInventoryPrice],
  );

  const addPrescriptionTestToForm = useCallback(
    (test: LabTestRecord) => {
      setLabTestRows((prev) => {
        const duplicate = prev.some(
          (row) =>
            row.test_name.trim().toLowerCase() ===
              String(test.test_name || "")
                .trim()
                .toLowerCase() &&
            row.test_type.trim().toLowerCase() ===
              String(test.test_type || "")
                .trim()
                .toLowerCase(),
        );
        if (duplicate) return prev;
        return [...prev, mapLabTestToEditableRow(test)];
      });
      toast.success(`Added "${test.test_name}" to Lab Tests`);
    },
    [mapLabTestToEditableRow],
  );

  const applyPrescriptionToLabTest = (
    prescription: PrescriptionHistory,
    linkedTestsOverride?: LabTestRecord[],
  ) => {
    const linkedLabTests =
      linkedTestsOverride ?? getLabTestsForPrescription(prescription);
    const firstLinkedLabTest = linkedLabTests[0];
    const firstTest = Array.isArray(prescription.tests)
      ? prescription.tests[0]
      : undefined;

    setNewTest((prev) => ({
      ...prev,
      appointment_id: prescription.appointment_id
        ? String(prescription.appointment_id)
        : prev.appointment_id,
      doctor_id: prescription.doctor_id
        ? String(prescription.doctor_id)
        : prev.doctor_id,
      doctor_name: prescription.doctor_name || prev.doctor_name,
      test_name:
        firstLinkedLabTest?.test_name ||
        firstTest?.test_name ||
        firstTest?.name ||
        prev.test_name,
      test_type:
        firstLinkedLabTest?.test_type ||
        firstTest?.test_type ||
        firstTest?.type ||
        prev.test_type,
      test_code:
        firstLinkedLabTest?.test_code ||
        firstTest?.test_code ||
        firstTest?.code ||
        prev.test_code,
    }));

    if (linkedLabTests.length > 0) {
      setLabTestRows(linkedLabTests.map((t) => mapLabTestToEditableRow(t)));
    } else {
      setLabTestRows((prev) => [
        {
          lab_test_id: undefined,
          selected: true,
          test_name:
            firstTest?.test_name || firstTest?.name || prev[0]?.test_name || "",
          test_code:
            firstTest?.test_code || firstTest?.code || prev[0]?.test_code || "",
          test_type:
            firstTest?.test_type || firstTest?.type || prev[0]?.test_type || "",
          urgency: prev[0]?.urgency || "routine",
          price: prev[0]?.price || "",
          report_rows: prev[0]?.report_rows?.length
            ? prev[0].report_rows
            : [createEmptyReportRow()],
        },
      ]);
    }

    if (prescription.doctor_name) {
      setDoctorSearchTerm(prescription.doctor_name);
    }
    if (prescription.appointment_id) {
      const apptText = prescription.appointment_date
        ? `${prescription.appointment_date} | Appt ID: ${prescription.appointment_id}`
        : `Appt ID: ${prescription.appointment_id}`;
      setAppointmentSearchTerm(apptText);
    }

    toast.success(`Prescription #${prescription.id} applied`);
  };

  const filteredAppointments = useMemo(() => {
    if (!appointments.length) return [];
    const q = appointmentSearchTerm.trim().toLowerCase();
    if (!q) return appointments;
    return appointments.filter((appt) => {
      const idText = String(appt.id || "").toLowerCase();
      const dateText = String(appt.appointment_date || "").toLowerCase();
      const timeText = String(appt.appointment_time || "").toLowerCase();
      return idText.includes(q) || dateText.includes(q) || timeText.includes(q);
    });
  }, [appointments, appointmentSearchTerm]);

  // Select handlers
  const selectPatient = (patient: Patient) => {
    setNewTest((prev) => ({
      ...prev,
      patient_id: patient.id.toString(),
      patient_name: patient.full_name,
    }));
    setPatientSearchTerm(
      `${patient.full_name} (${patient.phone || patient.email})`,
    );
    setShowPatientDropdown(false);
    setAppointmentSearchTerm("");
    setShowAppointmentDropdown(false);
    setAppointments([]);
    setPrescriptionHistory([]);
    setPatientLabTests([]);
    void Promise.all([
      fetchPrescriptionHistory(patient.id.toString()),
      fetchPatientLabTests(patient.id.toString()),
    ]).then(([rows, linkedTests]) => {
      if (rows.length > 0) applyPrescriptionToLabTest(rows[0], linkedTests);
    });
    void fetchCompletedAppointments(patient.id.toString());
    setTestFormErrors((prev) => ({ ...prev, patient_search: undefined }));
  };

  const selectTest = (test: LabTestRecord) => {
    setNewReport((prev) => ({
      ...prev,
      lab_test_id: test.id.toString(),
      lab_test_name: test.test_name,
    }));
    setTestSearchTerm(`${test.test_name} (ID: ${test.id})`);
    setShowTestDropdown(false);
    setReportFormErrors((prev) => ({ ...prev, test_search: undefined }));
  };

  const currentTechnicianId =
    Number(
      currentUser?.id ??
        currentUser?.userId ??
        currentUser?.staff_id ??
        currentUser?.staffId ??
        0,
    ) || undefined;
  const currentTechnicianName =
    currentUser?.full_name || currentUser?.name || currentUser?.email || "";

  // Validation functions
  const validateTestForm = (): boolean => {
    const errors: TestFormErrors = {};
    let isValid = true;

    if (!newTest.patient_id) {
      errors.patient_search = "Please select a patient";
      isValid = false;
    }
    const selectedRows = labTestRows.filter(
      (r) => Number(r.lab_test_id) > 0 && Boolean(r.selected),
    );
    if (selectedRows.length === 0) {
      errors.test_name = "Select at least one test for report data";
      isValid = false;
    }

    setTestFormErrors(errors);
    return isValid;
  };

  const validateReportForm = (): boolean => {
    const errors: ReportFormErrors = {};
    let isValid = true;

    if (!newReport.lab_test_id) {
      errors.test_search = "Please select a lab test";
      isValid = false;
    }
    if (!reportFile && !newReport.report_data) {
      errors.report_data = "Either upload a file or enter report data";
      isValid = false;
    }

    setReportFormErrors(errors);
    return isValid;
  };

  // Load data
  const loadData = async () => {
    if (!selectedClinicId) {
      setTests([]);
      setReports([]);
      setClinicCatalog([]);
      return;
    }
    checkedReportLabTestIdsRef.current.clear();
    setLoading(true);
    try {
      if (labPermission.canView) {
        const testsRes = await fetchLabTests(
          undefined,
          selectedClinicId,
          patientFilter.trim() || undefined,
          dashboardLabStatus || undefined,
          { limit: 100, page: 1 },
        );
        const testPageCount = Math.max(
          1,
          Math.ceil(Number(testsRes.total || 0) / Number(testsRes.limit || 100)),
        );
        const remainingTestPages =
          testPageCount > 1
            ? await Promise.all(
                Array.from({ length: testPageCount - 1 }, (_, index) =>
                  fetchLabTests(
                    undefined,
                    selectedClinicId,
                    patientFilter.trim() || undefined,
                    dashboardLabStatus || undefined,
                    { limit: 100, page: index + 2 },
                  ),
                ),
              )
            : [];
        setTests([
          ...(testsRes.data || []),
          ...remainingTestPages.flatMap((page) => page.data || []),
        ]);
        const catalogRes = await fetchLabCatalog(selectedClinicId, {
          limit: 100,
          page: 1,
          forceRefresh: true,
        });
        const catalogPageCount = Math.max(
          1,
          Math.ceil(Number(catalogRes.total || 0) / Number(catalogRes.limit || 100)),
        );
        const remainingCatalogPages =
          catalogPageCount > 1
            ? await Promise.all(
                Array.from({ length: catalogPageCount - 1 }, (_, index) =>
                  fetchLabCatalog(selectedClinicId, {
                    limit: 100,
                    page: index + 2,
                    forceRefresh: true,
                  }),
                ),
              )
            : [];
        setClinicCatalog([
          ...(catalogRes.data || []),
          ...remainingCatalogPages.flatMap((page) => page.data || []),
        ]);
      }
      if (reportPermission.canView) {
        const reportsRes = await fetchLabReports(selectedClinicId, {
          limit: 100,
        });
        setReports(reportsRes.data || []);
      }
    } catch (error) {
      showSafeErrorToast(error, "Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (labPermission.canView || reportPermission.canView) {
      loadData();
    }
  }, [patientFilter, selectedClinicId, dashboardLabStatus]);

  // Test CRUD
  const handleCreateTest = async () => {
    if (!validateTestForm()) return;

    try {
      const normalizedRows = labTestRows.filter(
        (r) => Number(r.lab_test_id) > 0 && Boolean(r.selected),
      );
      if (normalizedRows.length === 0) {
        toast.error("Select at least one test you want to save");
        return;
      }
      for (let i = 0; i < normalizedRows.length; i++) {
        const selectedTestId = Number(normalizedRows?.[i]?.lab_test_id || 0);
        if (!selectedTestId) continue;
        const rowPrice = Number(normalizedRows[i]?.price || 0);

        await updateLabTest(selectedTestId, {
          price: Number.isFinite(rowPrice) ? rowPrice : 0,
        });

        const testReportRows = (normalizedRows[i]?.report_rows || [])
          .map((r) => ({
            parameter: r.parameter.trim(),
            value: r.value.trim(),
            unit: r.unit.trim(),
            reference_range: r.reference_range.trim(),
          }))
          .filter((r) => r.parameter || r.value || r.unit || r.reference_range);

        if (testReportRows.length > 0) {
          const existingReport = await resolveReportForLabTest(selectedTestId);
          const reportPayload = {
            report_data: { rows: testReportRows },
            remarks: newReport.remarks || undefined,
            reference_range: newReport.reference_range || undefined,
            is_abnormal: Number(newReport.is_abnormal || "0"),
          };

          if (existingReport?.id) {
            await updateLabReport(String(existingReport.id), reportPayload);
          } else {
            await createLabReportJson({
              lab_test_id: selectedTestId,
              lab_technician_id: currentTechnicianId,
              ...reportPayload,
            });
          }
        }
        checkedReportLabTestIdsRef.current.delete(selectedTestId);
      }

      const firstSelectedTestId = Number(normalizedRows?.[0]?.lab_test_id || 0);
      if (firstSelectedTestId && reportFile) {
        await createLabReportWithFile({
          lab_test_id: firstSelectedTestId,
          lab_technician_id: currentTechnicianId,
          report_file: reportFile,
        });
      }
      toast.success("Lab report data saved successfully");
      setIsCreateTestDialogOpen(false);
      resetTestForm();
      resetReportForm();
      setLabTestRows([createEmptyLabTestRow()]);
      loadData();
    } catch (error) {
      showSafeErrorToast(error, "Failed to save report data");
    }
  };

  const handleUpdateStatus = async () => {
    if (!statusUpdate.id) {
      toast.error("Please select a test");
      return;
    }

    try {
      await updateLabTestStatus(statusUpdate.id, {
        status: statusUpdate.status,
        sample_collected_at: statusUpdate.sample_collected_at || undefined,
        result_uploaded_at: statusUpdate.result_uploaded_at || undefined,
        report_ready_at: statusUpdate.report_ready_at || undefined,
      });
      toast.success("Status updated successfully");
      setIsUpdateStatusDialogOpen(false);
      resetStatusForm();
      loadData();
    } catch (error) {
      showSafeErrorToast(error, "Failed to update status");
    }
  };

  const openPatientReportView = async (view: PatientReportView) => {
    const availableTests = view.tests.filter((test) =>
      isTestAvailableInClinicInventory(test),
    );
    const resolvedReports = await resolvePatientReportsForAction(
      view.reports,
      availableTests,
    );
    mergeReportsIntoState(resolvedReports);
    setPatientReportView({
      ...view,
      tests: availableTests,
      reports: resolvedReports,
    });
    setIsViewTestDialogOpen(true);
  };

  // Report CRUD
  const handleCreateReport = async () => {
    if (!validateReportForm()) return;

    try {
      if (reportFile) {
        await createLabReportWithFile({
          lab_test_id: Number(newReport.lab_test_id),
          lab_technician_id: newReport.lab_technician_id
            ? Number(newReport.lab_technician_id)
            : undefined,
          report_file: reportFile,
        });
      } else {
        await createLabReportJson({
          lab_test_id: Number(newReport.lab_test_id),
          lab_technician_id: newReport.lab_technician_id
            ? Number(newReport.lab_technician_id)
            : undefined,
          report_data: JSON.parse(newReport.report_data || "{}"),
          remarks: newReport.remarks || undefined,
          reference_range: newReport.reference_range || undefined,
          is_abnormal: Number(newReport.is_abnormal || "0"),
        });
      }
      toast.success("Report created successfully");
      setIsCreateReportDialogOpen(false);
      resetReportForm();
      loadData();
    } catch (error) {
      showSafeErrorToast(error, "Failed to create report");
    }
  };

  const handleUpdateReport = async () => {
    if (!reportUpdate.id) {
      toast.error("Please select a report");
      return;
    }

    try {
      await updateLabReport(reportUpdate.id, { remarks: reportUpdate.remarks });
      toast.success("Report updated successfully");
      loadData();
    } catch (error) {
      showSafeErrorToast(error, "Failed to update report");
    }
  };

  const handleViewReport = async (id: number) => {
    try {
      const res = await fetchLabReportById(id);
      setSelectedReport(res.report);
      setIsViewReportDialogOpen(true);
    } catch (error) {
      showSafeErrorToast(error, "Failed to fetch report details");
    }
  };

  const handleViewReportByLabTestId = async (labTestId: number) => {
    try {
      const res = await fetchLabReportByLabTestId(labTestId);
      setSelectedReport(res.report);
      setIsViewReportDialogOpen(true);
    } catch (error) {
      showSafeErrorToast(error, "No report found for this lab test");
    }
  };

  const openReportEditorDialog = async (test: LabTestRecord) => {
    const existingReport =
      reportByLabTestId.get(Number(test.id)) ||
      (await fetchReportForDownload(Number(test.id)));
    if (!existingReport && !isTestAvailableInClinicInventory(test)) {
      toast.error(
        `${test.test_name} is not available in ${selectedClinicName} inventory.`,
      );
      return;
    }
    const rows = existingReport ? getReportRows(existingReport) : [];
    setInlineReportEditor({
      reportId: existingReport?.id,
      lab_test_id: Number(test.id),
      price:
        getClinicInventoryPrice(test) !== null
          ? String(getClinicInventoryPrice(test))
          : test.price !== undefined && test.price !== null
          ? String(test.price)
          : "",
      remarks: existingReport?.remarks || "",
      reference_range: existingReport?.reference_range || "",
      is_abnormal: String(existingReport?.is_abnormal ? 1 : 0),
      report_rows: rows.length > 0 ? rows : [createEmptyReportRow()],
    });
    setReportEditorErrors({ rows: {} });
    setIsReportEditorDialogOpen(true);
  };

  const validateReportEditorDialog = () => {
    if (!inlineReportEditor) return false;

    const errors: ReportEditorErrors = { rows: {} };
    const priceText = String(inlineReportEditor.price ?? "").trim();
    const price = Number(priceText);

    if (!priceText) {
      errors.price = "Test price is required.";
    } else if (!Number.isFinite(price) || price <= 0) {
      errors.price = "Test price must be greater than 0.";
    }

    const rows = inlineReportEditor.report_rows || [];
    if (rows.length === 0) {
      errors.reportRows = "Add at least one report parameter.";
    }

    rows.forEach((row, index) => {
      const rowErrors: { parameter?: string; value?: string } = {};
      if (!row.parameter.trim()) {
        rowErrors.parameter = "Parameter name is required.";
      }
      if (!row.value.trim()) {
        rowErrors.value = "Result value is required.";
      }
      if (rowErrors.parameter || rowErrors.value) {
        errors.rows[index] = rowErrors;
      }
    });

    setReportEditorErrors(errors);
    return (
      !errors.price &&
      !errors.reportRows &&
      Object.keys(errors.rows).length === 0
    );
  };

  const saveReportEditorDialog = () => {
    if (!validateReportEditorDialog()) return;
    void saveInlineReportEditor();
  };

  const saveInlineReportEditor = async () => {
    if (!inlineReportEditor?.lab_test_id) return;
    const cleanedRows = (inlineReportEditor.report_rows || [])
      .map((r) => ({
        parameter: r.parameter.trim(),
        value: r.value.trim(),
        unit: r.unit.trim(),
        reference_range: r.reference_range.trim(),
      }))
      .filter((r) => r.parameter || r.value || r.unit || r.reference_range);

    try {
      setSavingInlineReport(true);
      await updateLabTest(String(inlineReportEditor.lab_test_id), {
        price: Number(inlineReportEditor.price || 0),
      });
      if (inlineReportEditor.reportId) {
        await updateLabReport(String(inlineReportEditor.reportId), {
          report_data: { rows: cleanedRows },
          remarks: inlineReportEditor.remarks || undefined,
          reference_range: inlineReportEditor.reference_range || undefined,
          is_abnormal: Number(inlineReportEditor.is_abnormal || 0),
        });
      } else {
        const res = await createLabReportJson({
          lab_test_id: inlineReportEditor.lab_test_id,
          lab_technician_id: currentTechnicianId,
          report_data: { rows: cleanedRows },
          remarks: inlineReportEditor.remarks || undefined,
          reference_range: inlineReportEditor.reference_range || undefined,
          is_abnormal: Number(inlineReportEditor.is_abnormal || 0),
        });
        if (res.report) mergeReportsIntoState([res.report]);
      }
      checkedReportLabTestIdsRef.current.delete(inlineReportEditor.lab_test_id);
      toast.success("Lab report saved");
      setIsReportEditorDialogOpen(false);
      setInlineReportEditor(null);
      setReportEditorErrors({ rows: {} });
      setExpandedLabTestId(null);
      await loadData();
    } catch (error) {
      showSafeErrorToast(error, "Failed to save lab report");
    } finally {
      setSavingInlineReport(false);
    }
  };

  const getReportRows = (report: LabReportRecord) => {
    const payload = report.report_data as
      | { rows?: Array<Record<string, unknown>> }
      | null
      | undefined;
    const rows = Array.isArray(payload?.rows) ? payload.rows : [];
    return rows.map((r) => ({
      parameter: String(r.parameter ?? ""),
      value: String(r.value ?? ""),
      unit: String(r.unit ?? ""),
      reference_range: String(r.reference_range ?? ""),
    }));
  };

  const buildReportHtml = (report: LabReportRecord) => {
    const linkedTest = tests.find(
      (t) => Number(t.id) === Number(report.lab_test_id),
    );
    const rows = getReportRows(report);
    const uploadedAt = report.uploaded_at
      ? new Date(report.uploaded_at).toLocaleString()
      : "-";
    const abnormal = Number(report.is_abnormal) ? "Abnormal" : "Normal";
    const price = Number(linkedTest?.price ?? report.price ?? 0);
    const patientName =
      linkedTest?.patient_name || (report as any)?.patient_name || "-";
    const patientId = String(
      linkedTest?.patient_id || (report as any)?.patient_id || "-",
    );
    const doctorName =
      linkedTest?.doctor_name || (report as any)?.doctor_name || "-";
    const testName =
      linkedTest?.test_name ||
      report.test_name ||
      `Test #${report.lab_test_id}`;

    const reportRows =
      rows.length > 0
        ? rows
            .map(
              (row) => `
            <tr>
              <td>${testName}</td>
              <td>${report.id}</td>
              <td>${row.parameter || "-"}</td>
              <td>${row.value || "-"}</td>
              <td>${row.unit || "-"}</td>
              <td>${row.reference_range || "-"}</td>
              <td>${abnormal}</td>
              <td>${uploadedAt}</td>
              <td class="right">Rs ${price.toFixed(2)}</td>
            </tr>`,
            )
            .join("")
        : `
          <tr>
            <td>${testName}</td>
            <td>${report.id}</td>
            <td>-</td>
            <td>-</td>
            <td>-</td>
            <td>-</td>
            <td>${abnormal}</td>
            <td>${uploadedAt}</td>
            <td class="right">Rs ${price.toFixed(2)}</td>
          </tr>`;

    return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${selectedClinicName} - Lab Report #${report.id}</title>
  <style>
${labReportPrintStyles}
  </style>
</head>
<body>
  <div class="page">
    <div class="header">
      <h1>${selectedClinicName || "Clinic"}</h1>
      <p class="subtitle">Lab Diagnostic Report</p>
      <p>Generated on: ${uploadedAt}</p>
    </div>
    <div class="info">
      <div class="info-card">
        <p><b>Patient Name:</b> ${patientName}</p>
        <p><b>Patient ID:</b> ${patientId}</p>
        <p><b>Test Name:</b> ${testName}</p>
      </div>
      <div class="info-card">
        <p><b>Report ID:</b> ${report.id}</p>
        <p><b>Referred Doctor:</b> ${doctorName}</p>
        <p><b>Status:</b> ${abnormal}</p>
        <p><b>Price:</b> Rs ${price.toFixed(2)}</p>
      </div>
    </div>
    <div class="tbl-wrap">
      <table>
        <thead>
          <tr>
            <th>Test Name</th>
            <th>Report ID</th>
            <th>Parameter</th>
            <th>Value</th>
            <th>Unit</th>
            <th>Reference Range</th>
            <th>Status</th>
            <th>Uploaded At</th>
            <th class="right">Price</th>
          </tr>
        </thead>
        <tbody>
          ${reportRows}
        </tbody>
      </table>
    </div>
    <div class="summary">
      <div class="summary-box">
        <h3>Remarks</h3>
        <p>${report.remarks || "-"}</p>
      </div>
    </div>
    <div class="foot">
      <span>Clinic: ${selectedClinicName || "-"}</span>
      <span>Patient: ${patientName} (${patientId})</span>
    </div>
  </div>
</body>
</html>`;
  };
  const handlePrintReport = (report: LabReportRecord) => {
    const w = window.open("", "_blank", "width=1000,height=800");
    if (!w) return;
    w.document.open();
    w.document.write(buildReportHtml(report));
    w.document.close();
    w.focus();
    w.print();
  };

  const handleDownloadReport = (report: LabReportRecord) => {
    const html = buildReportHtml(report);
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `lab-report-${report.id}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const buildCombinedPatientReportsHtml = (
    clinicName: string,
    patientName: string,
    patientId: string,
    patientReports: LabReportRecord[],
    patientTests: LabTestRecord[],
    clinicLogoUrl = "",
  ) => {
    const reportByTestId = new Map(
      patientReports.map((report) => [
        Number(report.lab_test_id),
        report,
      ] as const),
    );
    const doctorNames = Array.from(
      new Set(
        patientTests
          .map((t) => String(t.doctor_name || "").trim())
          .filter((name) => name.length > 0),
      ),
    );
    const reportRowsFlattened = patientTests.flatMap((test) => {
      const report = reportByTestId.get(Number(test.id));
      const price =
        getClinicInventoryPrice(test) ?? Number(test.price ?? report?.price ?? 0);
      if (!report) {
        return [
          `
            <tr>
              <td>${test.test_name || `Test #${test.id}`}</td>
              <td class="muted">Awaiting report</td>
              <td>-</td>
              <td>-</td>
              <td>-</td>
              <td><span class="status-pill pending">Pending</span></td>
              <td class="right">Rs ${price.toFixed(2)}</td>
            </tr>
          `,
        ];
      }
      const abnormalText = Number(report.is_abnormal) ? "Abnormal" : "Normal";
      const rows = getReportRows(report);
      if (rows.length === 0) {
        return [
          `
            <tr>
              <td>${test.test_name || report.test_name || `Test #${report.lab_test_id}`}</td>
              <td>-</td>
              <td>-</td>
              <td>-</td>
              <td>-</td>
              <td><span class="status-pill ${Number(report.is_abnormal) ? "abnormal" : "normal"}">${abnormalText}</span></td>
              <td class="right">Rs ${price.toFixed(2)}</td>
            </tr>
          `,
        ];
      }
      return rows.map(
        (row, idx) => `
          <tr>
            <td>${idx === 0 ? test.test_name || report.test_name || `Test #${report.lab_test_id}` : ""}</td>
            <td>${row.parameter || "-"}</td>
            <td>${row.value || "-"}</td>
            <td>${row.unit || "-"}</td>
            <td>${row.reference_range || "-"}</td>
            <td>${idx === 0 ? `<span class="status-pill ${Number(report.is_abnormal) ? "abnormal" : "normal"}">${abnormalText}</span>` : ""}</td>
            <td class="right">${idx === 0 ? `Rs ${price.toFixed(2)}` : ""}</td>
          </tr>
        `,
      );
    });

    const totalPrice = patientTests.reduce(
      (sum, test) =>
        sum +
        (getClinicInventoryPrice(test) ?? Number(test.price ?? 0)),
      0,
    );

    const reportRemarks = patientTests
      .map((test) => {
        const report = reportByTestId.get(Number(test.id));
        if (!report?.remarks) return "";
        return `<li><b>${test.test_name || `Test #${test.id}`}:</b> ${report.remarks}</li>`;
      })
      .filter(Boolean)
      .join("");
    return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${clinicName} - Lab Report - ${patientName}</title>
  <style>
${labReportPrintStyles}
    *, *::before, *::after { box-sizing:border-box; -webkit-print-color-adjust:exact; print-color-adjust:exact; }
    body { padding:0; }
    .page { width:100%; max-width:896px; margin:0 auto; border:1px solid #e2e8f0; box-shadow:0 8px 24px rgba(15,23,42,.08); }
    .report-heading { display:flex; align-items:flex-start; justify-content:space-between; gap:24px; border-bottom:2px solid hsl(174 62% 40%); padding:22px 24px; background:#fff; }
    .brand-mark { width:48px; height:48px; display:flex; align-items:center; justify-content:center; border-radius:8px; background:hsl(174 50% 92%); color:hsl(174 62% 30%); font-size:24px; font-weight:700; }
    .brand { display:flex; min-width:0; align-items:center; gap:12px; }
    .brand h1, .report-meta h2 { margin:0; }
    .brand h1 { font-size:24px; line-height:1.2; }
    .brand p, .report-meta p { margin:5px 0 0; font-size:12px; color:hsl(215 15% 45%); }
    .report-meta { flex:0 0 auto; text-align:right; }
    .report-meta .kind { color:hsl(174 62% 30%); font-size:12px; font-weight:700; text-transform:uppercase; white-space:nowrap; }
    .muted { color:hsl(215 15% 50%); }
    .info { border-bottom-color:#e2e8f0; }
    .info-card { padding:18px 24px; border-right-color:#e2e8f0; }
    .report-results th { background:#020617; border-color:#020617; color:#fff; padding:12px 10px; }
    .report-results td { padding:12px 10px; }
    .report-results tbody tr:last-child td { background:#f0fdfa; }
    .status-pill { display:inline-block; border-radius:999px; padding:4px 10px; font-size:11px; font-weight:700; }
    .status-pill.normal { background:#d1fae5; color:#047857; }
    .status-pill.abnormal { background:#fee2e2; color:#b91c1c; }
    .status-pill.pending { border:1px solid #fcd34d; background:#fffbeb; color:#b45309; }
    .report-summary { display:grid; grid-template-columns:1fr 1fr; gap:24px; border-top:1px solid #e2e8f0; margin:0 24px; padding:18px 0; }
    .report-summary h3 { margin:0 0 8px; color:#64748b; font-size:11px; text-transform:uppercase; }
    .report-summary p { margin:0; color:#334155; font-size:13px; }
    .report-summary .status { text-align:right; }
    .report-note { padding:14px 18px; text-align:center; color:hsl(215 15% 50%); font-size:11px; border-top:1px solid hsl(214 25% 90%); }
    @media (max-width:640px) { .report-heading, .info, .report-summary { display:block; } .report-meta, .report-summary .status { margin-top:16px; text-align:left; } }
    @page { size:A4 portrait; margin:10mm; }
    @media print {
      html, body { margin:0; padding:0; background:#fff; }
      .page { max-width:none; border:1px solid #e2e8f0; box-shadow:none; }
      .report-results th { background:#020617 !important; color:#fff !important; border-color:#020617 !important; }
      .report-results tbody tr:last-child td { background:#f0fdfa !important; }
      .status-pill.normal { background:#d1fae5 !important; color:#047857 !important; }
      .status-pill.abnormal { background:#fee2e2 !important; color:#b91c1c !important; }
      .status-pill.pending { background:#fffbeb !important; color:#b45309 !important; }
    }
  </style>
</head>
<body>
  <div class="page">
    <div class="report-heading">
      <div class="brand">
        <div class="brand-mark">${
          clinicLogoUrl
            ? `<img src="${clinicLogoUrl}" alt="${clinicName || "Clinic"} logo" style="width:100%;height:100%;object-fit:contain;" />`
            : "+"
        }</div>
        <div>
          <h1>${clinicName || "Clinic"}</h1>
          <p>Diagnostic &amp; Laboratory Services</p>
        </div>
      </div>
      <div class="report-meta">
        <p class="kind">Lab Diagnostic Report</p>
        <p>Issued ${new Date().toLocaleString()}</p>
      </div>
    </div>
    <div class="info">
      <div class="info-card">
        <p class="muted"><b>PATIENT DETAILS</b></p>
        <p><b>${patientName || "-"}</b></p>
      </div>
      <div class="info-card">
        <p class="muted"><b>DOCTOR &amp; STATUS</b></p>
        <p><b>${doctorNames.length > 0 ? doctorNames.join(", ") : "-"}</b></p>
        <p>${patientReports.length} of ${patientTests.length} reports ready</p>
      </div>
    </div>
    <div class="tbl-wrap">
      <p style="margin:0 0 10px;font-size:11px;font-weight:700;color:#475569;text-transform:uppercase;">Test Results</p>
      <table class="report-results">
        <thead>
          <tr>
            <th>Test</th>
            <th>Parameter</th>
            <th>Result</th>
            <th>Unit</th>
            <th>Reference</th>
            <th>Status</th>
            <th class="right">Price</th>
          </tr>
        </thead>
        <tbody>
          ${reportRowsFlattened.join("") || `<tr><td colspan="7" style="text-align:center;">No tests available</td></tr>`}
          <tr>
            <td colspan="6" class="right"><b>Total</b></td>
            <td class="right"><b>Rs ${totalPrice.toFixed(2)}</b></td>
          </tr>
        </tbody>
      </table>
    </div>
    <div class="report-summary">
      <div>
        <h3>Remarks</h3>
        <p>${reportRemarks ? `<ul style="margin:0;padding-left:18px;">${reportRemarks}</ul>` : "Report results are pending."}</p>
      </div>
      <div class="status">
        <h3>Report Status</h3>
        <p><b>${patientReports.length === patientTests.length && patientTests.length > 0 ? "Complete" : "In progress"}</b></p>
      </div>
    </div>
    <div class="report-note">This is a system-generated diagnostic report.</div>
  </div>
</body>
</html>`;
  };

  const resolvePatientReportsForAction = async (
    patientReports: LabReportRecord[],
    patientTests: LabTestRecord[],
  ) => {
    const reportMap = new Map<number, LabReportRecord>();
    patientReports.forEach((report) =>
      reportMap.set(Number(report.lab_test_id), report),
    );

    const missingTestIds = patientTests
      .map((test) => Number(test.id))
      .filter((id) => Number.isFinite(id) && id > 0 && !reportMap.has(id));

    if (missingTestIds.length > 0) {
      const fetchedReports = await Promise.all(
        missingTestIds.map((id) => fetchReportForDownload(id)),
      );
      fetchedReports
        .filter((report): report is LabReportRecord => Boolean(report))
        .forEach((report) => reportMap.set(Number(report.lab_test_id), report));
    }

    return Array.from(reportMap.values());
  };

  const getClinicLogoForExport = async () => {
    const logoUrl = String(labClinicLogoUrl || "").trim();
    if (!logoUrl || logoUrl.startsWith("data:image/")) return logoUrl;

    try {
      const response = await fetch(logoUrl);
      if (!response.ok) return "";
      const blob = await response.blob();
      return await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () =>
          resolve(typeof reader.result === "string" ? reader.result : "");
        reader.onerror = () => resolve("");
        reader.readAsDataURL(blob);
      });
    } catch {
      return "";
    }
  };

  const handleDownloadPatientReports = async (
    clinicName: string,
    patientName: string,
    patientId: string,
    patientReports: LabReportRecord[],
    patientTests: LabTestRecord[],
  ) => {
    const resolvedReports = await resolvePatientReportsForAction(
      patientReports,
      patientTests,
    );
    const exportLogo = await getClinicLogoForExport();
    const html = buildCombinedPatientReportsHtml(
      clinicName,
      patientName,
      patientId,
      resolvedReports,
      patientTests,
      exportLogo,
    );
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `patient-${patientId}-lab-report.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePrintPatientReports = async (
    clinicName: string,
    patientName: string,
    patientId: string,
    patientReports: LabReportRecord[],
    patientTests: LabTestRecord[],
  ) => {
    const resolvedReports = await resolvePatientReportsForAction(
      patientReports,
      patientTests,
    );
    const exportLogo = await getClinicLogoForExport();
    const w = window.open("", "_blank", "width=1100,height=850");
    if (!w) return;
    w.document.open();
    w.document.write(
      buildCombinedPatientReportsHtml(
        clinicName,
        patientName,
        patientId,
        resolvedReports,
        patientTests,
        exportLogo,
      ),
    );
    w.document.close();
    const printReport = () => {
      w.focus();
      w.print();
    };
    const logo = w.document.querySelector<HTMLImageElement>(".brand-mark img");
    if (logo && !logo.complete) {
      logo.addEventListener("load", printReport, { once: true });
      logo.addEventListener("error", printReport, { once: true });
    } else {
      window.setTimeout(printReport, 100);
    }
  };

  const togglePatientReportSelection = (
    patientId: string,
    labTestId: number,
  ) => {
    setSelectedReportLabTestIdsByPatient((prev) => {
      const existing = prev[patientId] || [];
      const next = existing.includes(labTestId)
        ? existing.filter((id) => id !== labTestId)
        : [...existing, labTestId];
      return { ...prev, [patientId]: next };
    });
  };

  // Reset forms
  const resetTestForm = () => {
    setNewTest({
      clinic_id: selectedClinicId || "",
      patient_id: "",
      patient_name: "",
      doctor_id: "",
      doctor_name: "",
      appointment_id: "",
      test_name: "",
      test_code: "",
      test_type: "",
      urgency: "routine",
      price: "",
    });
    setPatientSearchTerm("");
    setDoctorSearchTerm("");
    setAppointmentSearchTerm("");
    setShowAppointmentDropdown(false);
    setAppointments([]);
    setPrescriptionHistory([]);
    setPatientLabTests([]);
    setTestFormErrors({});
    setLabTestRows([createEmptyLabTestRow()]);
  };

  const resetReportForm = () => {
    setNewReport({
      lab_test_id: "",
      lab_test_name: "",
      lab_technician_id: currentTechnicianId ? String(currentTechnicianId) : "",
      lab_technician_name: currentTechnicianName,
      report_data: "",
      remarks: "",
      reference_range: "",
      is_abnormal: "0",
    });
    setReportFile(null);
    setTestSearchTerm("");
    setReportFormErrors({});
  };

  const resetStatusForm = () => {
    setStatusUpdate({
      id: "",
      status: "sample_collected",
      sample_collected_at: "",
      result_uploaded_at: "",
      report_ready_at: "",
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "pending":
        return "bg-gray-100 text-gray-700";
      case "sample_collected":
        return "bg-blue-100 text-blue-700";
      case "processing":
        return "bg-yellow-100 text-yellow-700";
      case "completed":
        return "bg-green-100 text-green-700";
      case "cancelled":
        return "bg-red-100 text-red-700";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  const visibleClinicTests = useMemo(
    () =>
      tests.filter((test) => {
        if (!isTestAvailableInClinicInventory(test)) return false;
        const dateKey = String(
          test.report_uploaded_at || test.updated_at || test.created_at || "",
        ).slice(0, 10);
        if (dashboardDate) return dateKey === dashboardDate;
        if (dashboardDateFrom && dateKey < dashboardDateFrom) return false;
        if (dashboardDateTo && dateKey > dashboardDateTo) return false;
        return true;
      }),
    [
      dashboardDate,
      dashboardDateFrom,
      dashboardDateTo,
      isTestAvailableInClinicInventory,
      tests,
    ],
  );

  const activeTests = useMemo(
    () => visibleClinicTests.filter((t) => t.status !== "cancelled"),
    [visibleClinicTests],
  );

  const reportByLabTestId = useMemo(
    () =>
      new Map(
        reports
          .map((report) => [Number(report.lab_test_id), report] as const)
          .filter(([id]) => Number.isFinite(id) && id > 0),
      ),
    [reports],
  );

  const hasSavedReportForTest = useCallback(
    (test: LabTestRecord) =>
      Number(test.report_ready || 0) === 1 ||
      reportByLabTestId.has(Number(test.id)) ||
      String(test.status || "").toLowerCase() === "completed",
    [reportByLabTestId],
  );

  const getReportForDownloadOnly = async (labTestId: number) =>
    reportByLabTestId.get(Number(labTestId)) ||
    (await fetchReportForDownload(Number(labTestId)));

  const selectedClinicName = useMemo(() => {
    return (
      clinicOptions.find((c) => c.id === selectedClinicId)?.name ||
      currentUser?.clinic_name ||
      "Selected Clinic"
    );
  }, [clinicOptions, selectedClinicId, currentUser]);
  const { clinicLogoPreviewUrl: labClinicLogoUrl } = useClinicBranding({
    activeClinic: {
      id: selectedClinicId,
      name: selectedClinicName,
    },
    activeClinicId: selectedClinicId,
    normalizedRole: String(
      currentUser?.userType || currentUser?.role || currentUser?.roleName || "",
    )
      .trim()
      .toLowerCase()
      .replace(/[\s-]+/g, "_"),
    user: currentUser,
  });

  const groupedTestsByPatient = useMemo(() => {
    const groups = new Map<
      string,
      { patientName: string; patientId: string; tests: LabTestRecord[] }
    >();
    visibleClinicTests.forEach((test) => {
      const rawPatientId =
        test.patient_id === null || test.patient_id === undefined
          ? ""
          : String(test.patient_id);
      const key = rawPatientId || `unknown-${test.id}`;
      if (!groups.has(key)) {
        groups.set(key, {
          patientName: String(test.patient_name || test.patient_id || "-"),
          patientId: rawPatientId || "-",
          tests: [],
        });
      }
      groups.get(key)!.tests.push(test);
    });
    return Array.from(groups.values()).map((g) => {
      const sortedTests = [...g.tests].sort((a, b) => b.id - a.id);
      const reportReadyCount = sortedTests.filter(hasSavedReportForTest).length;
      return {
        ...g,
        tests: sortedTests,
        reportReadyCount,
      };
    });
  }, [visibleClinicTests, hasSavedReportForTest]);
  const testGroupPagination = useClientPagination(groupedTestsByPatient);

  return (
    <DashboardLayout>
      <div className="space-y-4 sm:space-y-6">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start lg:grid-cols-[minmax(0,1fr)_minmax(220px,280px)_auto]">
          <div className="flex min-w-0 items-center gap-3 sm:col-span-2 lg:col-span-1">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-teal-100 text-teal-700 shadow-sm">
              <TestTube className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Lab Tests</h1>
              <p className="text-xs text-muted-foreground sm:text-sm">Manage clinic tests and diagnostic reports</p>
            </div>
          </div>
          {clinicOptions.length > 0 ? (
            <div className="w-full min-w-0">
              <Select
                value={selectedClinicId}
                onValueChange={(value) => {
                  setSelectedClinicId(value);
                  setNewTest((prev) => ({ ...prev, clinic_id: value }));
                }}
              >
                <SelectTrigger className="clinic-select-trigger !w-full">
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
            </div>
          ) : <div className="hidden lg:block" />}
          <RefreshButton onRefresh={loadData} loading={loading} containerClassName="sm:justify-self-end" />
        </div>

        {!labPermission.canView ? (
          <Card>
            <CardContent className="p-6 text-center text-sm text-muted-foreground">
              You do not have read permission to view lab tests.
            </CardContent>
          </Card>
        ) : (
          <>
                <Card className="overflow-hidden border-teal-100 bg-gradient-to-r from-white via-white to-teal-50/50 shadow-sm">
                  <CardContent className="p-4 sm:p-5">
                    <div className="flex flex-col gap-3 sm:flex-row">
                      <div className="relative flex-1">
                      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        placeholder="Search by patient ID, name, or mobile..."
                        value={patientFilter}
                        onChange={(e) => setPatientFilter(e.target.value)}
                        className="h-11 rounded-xl bg-white pl-10 pr-10"
                      />
                      {patientFilter && (
                        <button
                          type="button"
                          onClick={() => setPatientFilter("")}
                          className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500"
                          aria-label="Clear search"
                          title="Clear search"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      )}
                      </div>
                      <Button
                        className="h-11 w-full rounded-xl px-6 shadow-sm sm:w-auto"
                        onClick={() => loadData()}
                      >
                        Search
                      </Button>
                    </div>
                    <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
                      <span className="h-2 w-2 rounded-full bg-emerald-500" />
                      Showing data for <span className="font-semibold text-foreground">{selectedClinicName}</span>
                    </div>
                  </CardContent>
                </Card>

                <Card className="lab-tests-stage overflow-hidden border-slate-200 bg-white shadow-sm">
                  <CardHeader className="lab-tests-stage__header border-b border-slate-200 px-4 py-5 sm:px-6">
                    <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                      <div className="flex min-w-0 items-center gap-3.5">
                        <div className="lab-tests-stage__icon flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-teal-600 text-white shadow-lg shadow-teal-900/15">
                          <TestTube className="h-6 w-6" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <CardTitle className="text-xl font-semibold text-slate-950">
                              Lab Tests
                            </CardTitle>
                            <span className="inline-flex h-7 min-w-7 items-center justify-center rounded-full bg-slate-950 px-2 text-xs font-bold text-white">
                              {visibleClinicTests.length}
                            </span>
                          </div>
                          <p className="mt-1 text-sm text-slate-500">
                            Patient-wise diagnostic orders and report progress
                          </p>
                        </div>
                      </div>
                      <div className="grid grid-cols-3 divide-x divide-slate-200 rounded-lg border border-slate-200 bg-white shadow-sm">
                        <div className="flex min-w-0 items-center gap-2 px-3 py-2.5 sm:px-4">
                          <UsersRound className="h-4 w-4 shrink-0 text-blue-600" />
                          <div>
                            <p className="text-[11px] font-medium uppercase text-slate-500">Patients</p>
                            <p className="text-sm font-bold text-slate-900">{groupedTestsByPatient.length}</p>
                          </div>
                        </div>
                        <div className="flex min-w-0 items-center gap-2 px-3 py-2.5 sm:px-4">
                          <Activity className="h-4 w-4 shrink-0 text-emerald-600" />
                          <div>
                            <p className="text-[11px] font-medium uppercase text-slate-500">Active</p>
                            <p className="text-sm font-bold text-slate-900">{activeTests.length}</p>
                          </div>
                        </div>
                        <div className="flex min-w-0 items-center gap-2 px-3 py-2.5 sm:px-4">
                          <ClipboardCheck className="h-4 w-4 shrink-0 text-amber-600" />
                          <div>
                            <p className="text-[11px] font-medium uppercase text-slate-500">Reports</p>
                            <p className="text-sm font-bold text-slate-900">{reports.length}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="p-3 sm:p-5">
                    <div className="hidden overflow-x-auto rounded-lg border border-slate-200 bg-white xl:block">
                      <Table className="min-w-[980px]">
                        <TableHeader>
                          <TableRow className="border-slate-200 bg-slate-950 hover:bg-slate-950">
                            <TableHead className="hidden md:table-cell">
                              Patient ID
                            </TableHead>
                            <TableHead>Patient</TableHead>
                            <TableHead>Tests</TableHead>
                            <TableHead className="hidden lg:table-cell">
                              Doctors
                            </TableHead>
                            <TableHead className="hidden lg:table-cell">
                              Status Mix
                            </TableHead>
                            <TableHead className="hidden sm:table-cell">
                              Total Price
                            </TableHead>
                            <TableHead className="text-right">
                              Actions
                            </TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {testGroupPagination.paginatedItems.map((group, groupIndex) => {
                            const doctorText = Array.from(
                              new Set(
                                group.tests.map(
                                  (t) =>
                                    t.doctor_name || String(t.doctor_id || "-"),
                                ),
                              ),
                            ).join(", ");
                            const statuses = Array.from(
                              new Set(group.tests.map((t) => t.status || "-")),
                            );
                            const totalPrice = group.tests.reduce(
                              (sum, t) =>
                                sum +
                                (getClinicInventoryPrice(t) ??
                                  Number(t.price || 0)),
                              0,
                            );
                            const latestTest = group.tests[0];
                            const patientReports = group.tests
                              .map((t) => reportByLabTestId.get(Number(t.id)))
                              .filter((r): r is LabReportRecord => Boolean(r));
                            const selectedLabTestIds =
                              selectedReportLabTestIdsByPatient[
                                group.patientId
                              ] || [];
                            const selectedPatientReports =
                              patientReports.filter((r) =>
                                selectedLabTestIds.includes(
                                  Number(r.lab_test_id),
                                ),
                              );
                            const reportsForCombinedAction =
                              selectedPatientReports.length > 0
                                ? selectedPatientReports
                                : patientReports;
                            return (
                              <TableRow
                                key={`${group.patientId}-${latestTest?.id || "x"}`}
                                className="lab-test-patient-row border-slate-200 align-top"
                                style={{ "--lab-row-index": groupIndex } as React.CSSProperties}
                              >
                                <TableCell className="hidden pt-5 md:table-cell">
                                  <span className="inline-flex rounded-md bg-blue-50 px-2 py-1 font-mono text-xs font-semibold text-blue-700">
                                    {group.patientId || "-"}
                                  </span>
                                </TableCell>
                                <TableCell className="pt-5 font-medium">
                                  <div className="flex items-center gap-2.5">
                                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-sm font-bold text-slate-700">
                                      {group.patientName.trim().charAt(0).toUpperCase() || "P"}
                                    </span>
                                    <span className="text-sm font-semibold text-slate-900">{group.patientName}</span>
                                  </div>
                                </TableCell>
                                <TableCell>
                                  <div className="space-y-2">
                                    {group.tests.map((t) => (
                                      <div
                                        key={t.id}
                                        className="lab-test-item border-l-2 border-slate-200 bg-slate-50/70 p-3"
                                      >
                                        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                                          <button
                                            type="button"
                                            className="text-sm font-medium text-left hover:underline"
                                            onClick={() =>
                                              void openReportEditorDialog(t)
                                            }
                                          >
                                            #{t.id} - {t.test_name}
                                          </button>
                                          <div className="flex flex-wrap items-center gap-1">
                                            {getClinicInventoryPrice(t) !== null ? (
                                              <Badge className="border border-teal-200 bg-teal-50 font-semibold text-teal-800 hover:bg-teal-50">
                                                ₹{getClinicInventoryPrice(t)!.toFixed(2)}
                                              </Badge>
                                            ) : null}
                                            {hasSavedReportForTest(t) ? (
                                              <>
                                                <Badge className="bg-emerald-100 text-emerald-700">
                                                  Report Ready
                                                </Badge>
                                                <Checkbox
                                                  checked={selectedLabTestIds.includes(
                                                    Number(t.id),
                                                  )}
                                                  onCheckedChange={() =>
                                                    togglePatientReportSelection(
                                                      group.patientId,
                                                      Number(t.id),
                                                    )
                                                  }
                                                  aria-label={`Select report for ${t.test_name}`}
                                                />
                                                <Button
                                                  size="sm"
                                                  variant="ghost"
                                                  onClick={() =>
                                                    void openReportEditorDialog(
                                                      t,
                                                    )
                                                  }
                                                  aria-label={`Edit report for ${t.test_name}`}
                                                >
                                                  <Pencil className="h-4 w-4" />
                                                  <span className="ml-1">
                                                    Edit
                                                  </span>
                                                </Button>
                                              </>
                                            ) : (
                                              <>
                                                <Badge className="border border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-50">
                                                  No Report
                                                </Badge>
                                                {isTestAvailableInClinicInventory(t) ? <Button
                                                  size="sm"
                                                  variant="outline"
                                                  className="border-teal-200 text-teal-700 hover:bg-teal-50 hover:text-teal-800"
                                                  onClick={() =>
                                                    void openReportEditorDialog(
                                                      t,
                                                    )
                                                  }
                                                  aria-label={`Add report for ${t.test_name}`}
                                                >
                                                  <Plus className="h-4 w-4" />
                                                  <span className="ml-1">
                                                    Add
                                                  </span>
                                                </Button> : (
                                                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-red-50 px-2.5 py-1.5 text-xs font-medium text-red-700" title={`${t.test_name} is not available in ${selectedClinicName} inventory`}>
                                                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                                                    Not in clinic inventory
                                                  </span>
                                                )}
                                              </>
                                            )}
                                          </div>
                                        </div>
                                        {expandedLabTestId === Number(t.id) &&
                                          inlineReportEditor &&
                                          inlineReportEditor.lab_test_id ===
                                            Number(t.id) && (
                                            <div className="mt-3 space-y-3 rounded-md border bg-muted/20 p-3">
                                              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                                                <p className="text-sm font-semibold">
                                                  Lab Report Fields
                                                </p>
                                                <div className="flex flex-wrap items-center gap-2">
                                                  <Button
                                                    size="sm"
                                                    variant="outline"
                                                    onClick={() =>
                                                      setInlineReportEditor(
                                                        (prev) =>
                                                          prev
                                                            ? {
                                                                ...prev,
                                                                report_rows: [
                                                                  ...(prev.report_rows ||
                                                                    []),
                                                                  createEmptyReportRow(),
                                                                ],
                                                              }
                                                            : prev,
                                                      )
                                                    }
                                                  >
                                                    Add Parameter
                                                  </Button>
                                                  <Button
                                                    size="icon"
                                                    variant="ghost"
                                                    onClick={() => {
                                                      setExpandedLabTestId(
                                                        null,
                                                      );
                                                      setInlineReportEditor(
                                                        null,
                                                      );
                                                    }}
                                                    aria-label="Close report editor"
                                                  >
                                                    <XCircle className="h-4 w-4" />
                                                  </Button>
                                                </div>
                                              </div>
                                              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                                                <div>
                                                  <Label>Test Price</Label>
                                                  <Input
                                                    type="number"
                                                    min="0"
                                                    step="0.01"
                                                    value={
                                                      inlineReportEditor.price
                                                    }
                                                    onChange={(e) =>
                                                      setInlineReportEditor(
                                                        (prev) =>
                                                          prev
                                                            ? {
                                                                ...prev,
                                                                price:
                                                                  e.target
                                                                    .value,
                                                              }
                                                            : prev,
                                                      )
                                                    }
                                                    placeholder="Enter test price"
                                                  />
                                                </div>
                                              </div>
                                              <div className="hidden overflow-x-auto md:block">
                                                <Table className="min-w-[900px] table-fixed">
                                                  <TableHeader>
                                                    <TableRow>
                                                      <TableHead className="w-[30%]">
                                                        Parameter
                                                      </TableHead>
                                                      <TableHead className="w-[22%]">
                                                        Value
                                                      </TableHead>
                                                      <TableHead className="w-[16%]">
                                                        Unit
                                                      </TableHead>
                                                      <TableHead className="w-[24%]">
                                                        Reference
                                                      </TableHead>
                                                      <TableHead className="w-[8%]">
                                                        Action
                                                      </TableHead>
                                                    </TableRow>
                                                  </TableHeader>
                                                  <TableBody>
                                                    {(
                                                      inlineReportEditor.report_rows ||
                                                      []
                                                    ).map((r, idx) => (
                                                      <TableRow
                                                        key={`${t.id}-param-${idx}`}
                                                      >
                                                        <TableCell className="align-top">
                                                          <Input
                                                            className="h-10"
                                                            value={r.parameter}
                                                            onChange={(e) =>
                                                              setInlineReportEditor(
                                                                (prev) =>
                                                                  prev
                                                                    ? {
                                                                        ...prev,
                                                                        report_rows:
                                                                          prev.report_rows.map(
                                                                            (
                                                                              pr,
                                                                              pidx,
                                                                            ) =>
                                                                              pidx ===
                                                                              idx
                                                                                ? {
                                                                                    ...pr,
                                                                                    parameter:
                                                                                      e
                                                                                        .target
                                                                                        .value,
                                                                                  }
                                                                                : pr,
                                                                          ),
                                                                      }
                                                                    : prev,
                                                              )
                                                            }
                                                          />
                                                        </TableCell>
                                                        <TableCell className="align-top">
                                                          <Input
                                                            className="h-10"
                                                            value={r.value}
                                                            onChange={(e) =>
                                                              setInlineReportEditor(
                                                                (prev) =>
                                                                  prev
                                                                    ? {
                                                                        ...prev,
                                                                        report_rows:
                                                                          prev.report_rows.map(
                                                                            (
                                                                              pr,
                                                                              pidx,
                                                                            ) =>
                                                                              pidx ===
                                                                              idx
                                                                                ? {
                                                                                    ...pr,
                                                                                    value:
                                                                                      e
                                                                                        .target
                                                                                        .value,
                                                                                  }
                                                                                : pr,
                                                                          ),
                                                                      }
                                                                    : prev,
                                                              )
                                                            }
                                                          />
                                                        </TableCell>
                                                        <TableCell className="align-top">
                                                          <Input
                                                            className="h-10"
                                                            value={r.unit}
                                                            onChange={(e) =>
                                                              setInlineReportEditor(
                                                                (prev) =>
                                                                  prev
                                                                    ? {
                                                                        ...prev,
                                                                        report_rows:
                                                                          prev.report_rows.map(
                                                                            (
                                                                              pr,
                                                                              pidx,
                                                                            ) =>
                                                                              pidx ===
                                                                              idx
                                                                                ? {
                                                                                    ...pr,
                                                                                    unit: e
                                                                                      .target
                                                                                      .value,
                                                                                  }
                                                                                : pr,
                                                                          ),
                                                                      }
                                                                    : prev,
                                                              )
                                                            }
                                                          />
                                                        </TableCell>
                                                        <TableCell className="align-top">
                                                          <Input
                                                            className="h-10"
                                                            value={
                                                              r.reference_range
                                                            }
                                                            onChange={(e) =>
                                                              setInlineReportEditor(
                                                                (prev) =>
                                                                  prev
                                                                    ? {
                                                                        ...prev,
                                                                        report_rows:
                                                                          prev.report_rows.map(
                                                                            (
                                                                              pr,
                                                                              pidx,
                                                                            ) =>
                                                                              pidx ===
                                                                              idx
                                                                                ? {
                                                                                    ...pr,
                                                                                    reference_range:
                                                                                      e
                                                                                        .target
                                                                                        .value,
                                                                                  }
                                                                                : pr,
                                                                          ),
                                                                      }
                                                                    : prev,
                                                              )
                                                            }
                                                          />
                                                        </TableCell>
                                                        <TableCell className="align-top">
                                                          <Button
                                                            size="sm"
                                                            variant="ghost"
                                                            onClick={() =>
                                                              setInlineReportEditor(
                                                                (prev) =>
                                                                  prev
                                                                    ? {
                                                                        ...prev,
                                                                        report_rows:
                                                                          prev
                                                                            .report_rows
                                                                            .length >
                                                                          1
                                                                            ? prev.report_rows.filter(
                                                                                (
                                                                                  _pr,
                                                                                  pidx,
                                                                                ) =>
                                                                                  pidx !==
                                                                                  idx,
                                                                              )
                                                                            : prev.report_rows,
                                                                      }
                                                                    : prev,
                                                              )
                                                            }
                                                          >
                                                            <Trash2 className="h-4 w-4" />
                                                          </Button>
                                                        </TableCell>
                                                      </TableRow>
                                                    ))}
                                                  </TableBody>
                                                </Table>
                                              </div>
                                              <div className="space-y-3 md:hidden">
                                                {(
                                                  inlineReportEditor.report_rows ||
                                                  []
                                                ).map((r, idx) => (
                                                  <div
                                                    key={`${t.id}-param-mobile-${idx}`}
                                                    className="rounded-md border bg-background p-3"
                                                  >
                                                    <div className="grid grid-cols-1 gap-2">
                                                      <Input
                                                        placeholder={reportFieldPlaceholders.parameter}
                                                        value={r.parameter}
                                                        onChange={(e) =>
                                                          setInlineReportEditor(
                                                            (prev) =>
                                                              prev
                                                                ? {
                                                                    ...prev,
                                                                    report_rows:
                                                                      prev.report_rows.map(
                                                                        (
                                                                          pr,
                                                                          pidx,
                                                                        ) =>
                                                                          pidx ===
                                                                          idx
                                                                            ? {
                                                                                ...pr,
                                                                                parameter:
                                                                                  e
                                                                                    .target
                                                                                    .value,
                                                                              }
                                                                            : pr,
                                                                      ),
                                                                  }
                                                                : prev,
                                                          )
                                                        }
                                                      />
                                                      <Input
                                                        placeholder={reportFieldPlaceholders.value}
                                                        value={r.value}
                                                        onChange={(e) =>
                                                          setInlineReportEditor(
                                                            (prev) =>
                                                              prev
                                                                ? {
                                                                    ...prev,
                                                                    report_rows:
                                                                      prev.report_rows.map(
                                                                        (
                                                                          pr,
                                                                          pidx,
                                                                        ) =>
                                                                          pidx ===
                                                                          idx
                                                                            ? {
                                                                                ...pr,
                                                                                value:
                                                                                  e
                                                                                    .target
                                                                                    .value,
                                                                              }
                                                                            : pr,
                                                                      ),
                                                                  }
                                                                : prev,
                                                          )
                                                        }
                                                      />
                                                      <Input
                                                        placeholder={reportFieldPlaceholders.unit}
                                                        value={r.unit}
                                                        onChange={(e) =>
                                                          setInlineReportEditor(
                                                            (prev) =>
                                                              prev
                                                                ? {
                                                                    ...prev,
                                                                    report_rows:
                                                                      prev.report_rows.map(
                                                                        (
                                                                          pr,
                                                                          pidx,
                                                                        ) =>
                                                                          pidx ===
                                                                          idx
                                                                            ? {
                                                                                ...pr,
                                                                                unit: e
                                                                                  .target
                                                                                  .value,
                                                                              }
                                                                            : pr,
                                                                      ),
                                                                  }
                                                                : prev,
                                                          )
                                                        }
                                                      />
                                                      <Input
                                                        placeholder={reportFieldPlaceholders.reference_range}
                                                        value={
                                                          r.reference_range
                                                        }
                                                        onChange={(e) =>
                                                          setInlineReportEditor(
                                                            (prev) =>
                                                              prev
                                                                ? {
                                                                    ...prev,
                                                                    report_rows:
                                                                      prev.report_rows.map(
                                                                        (
                                                                          pr,
                                                                          pidx,
                                                                        ) =>
                                                                          pidx ===
                                                                          idx
                                                                            ? {
                                                                                ...pr,
                                                                                reference_range:
                                                                                  e
                                                                                    .target
                                                                                    .value,
                                                                              }
                                                                            : pr,
                                                                      ),
                                                                  }
                                                                : prev,
                                                          )
                                                        }
                                                      />
                                                      <div className="flex justify-end">
                                                        <Button
                                                          size="sm"
                                                          variant="ghost"
                                                          onClick={() =>
                                                            setInlineReportEditor(
                                                              (prev) =>
                                                                prev
                                                                  ? {
                                                                      ...prev,
                                                                      report_rows:
                                                                        prev
                                                                          .report_rows
                                                                          .length >
                                                                        1
                                                                          ? prev.report_rows.filter(
                                                                              (
                                                                                _pr,
                                                                                pidx,
                                                                              ) =>
                                                                                pidx !==
                                                                                idx,
                                                                            )
                                                                          : prev.report_rows,
                                                                    }
                                                                  : prev,
                                                            )
                                                          }
                                                        >
                                                          <Trash2 className="h-4 w-4" />
                                                        </Button>
                                                      </div>
                                                    </div>
                                                  </div>
                                                ))}
                                              </div>
                                              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                                                <div className="md:col-span-2">
                                                  <Label>Remarks</Label>
                                                  <Textarea
                                                    value={
                                                      inlineReportEditor.remarks
                                                    }
                                                    onChange={(e) =>
                                                      setInlineReportEditor(
                                                        (prev) =>
                                                          prev
                                                            ? {
                                                                ...prev,
                                                                remarks:
                                                                  e.target
                                                                    .value,
                                                              }
                                                            : prev,
                                                      )
                                                    }
                                                  />
                                                </div>
                                                <div>
                                                  <Label>Abnormal</Label>
                                                  <Select
                                                    value={
                                                      inlineReportEditor.is_abnormal
                                                    }
                                                    onValueChange={(value) =>
                                                      setInlineReportEditor(
                                                        (prev) =>
                                                          prev
                                                            ? {
                                                                ...prev,
                                                                is_abnormal:
                                                                  value,
                                                              }
                                                            : prev,
                                                      )
                                                    }
                                                  >
                                                    <SelectTrigger>
                                                      <SelectValue />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                      <SelectItem value="0">
                                                        No
                                                      </SelectItem>
                                                      <SelectItem value="1">
                                                        Yes
                                                      </SelectItem>
                                                    </SelectContent>
                                                  </Select>
                                                </div>
                                              </div>
                                              <div className="flex justify-end">
                                                <Button
                                                  onClick={
                                                    saveInlineReportEditor
                                                  }
                                                  disabled={savingInlineReport}
                                                >
                                                  {savingInlineReport
                                                    ? "Saving..."
                                                    : "Save Report"}
                                                </Button>
                                              </div>
                                            </div>
                                          )}
                                      </div>
                                    ))}
                                  </div>
                                </TableCell>
                                <TableCell className="hidden lg:table-cell">
                                  {doctorText || "-"}
                                </TableCell>
                                <TableCell className="hidden lg:table-cell">
                                  <div className="flex flex-wrap gap-1">
                                    {statuses.map((st) => (
                                      <Badge
                                        key={st}
                                        className={getStatusColor(st)}
                                      >
                                        {st.replace(/_/g, " ")}
                                      </Badge>
                                    ))}
                                  </div>
                                </TableCell>
                                <TableCell className="hidden sm:table-cell">
                                  Rs {totalPrice.toFixed(2)}
                                </TableCell>
                                <TableCell className="text-left sm:text-right">
                                  <div className="flex flex-wrap justify-start gap-2 sm:justify-end">
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      className="h-9 gap-2 border-slate-200 bg-white px-3 text-slate-700 shadow-sm hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800"
                                      onClick={() =>
                                        openPatientReportView({
                                          clinicName: selectedClinicName,
                                          patientName: group.patientName,
                                          patientId: group.patientId,
                                          reports: reportsForCombinedAction,
                                          tests: group.tests,
                                        })
                                      }
                                      aria-label={`View reports for ${group.patientName}`}
                                    >
                                      <Eye className="h-4 w-4" />
                                      View
                                    </Button>
                                  </div>
                                  <p className="mt-1 text-xs text-muted-foreground">
                                    {selectedPatientReports.length > 0
                                      ? `${selectedPatientReports.length} selected`
                                      : `${group.reportReadyCount} ready`}
                                  </p>
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    </div>
                    <div className="space-y-3 xl:hidden">
                      {testGroupPagination.paginatedItems.map((group, groupIndex) => {
                        const doctorText = Array.from(
                          new Set(
                            group.tests.map(
                              (t) =>
                                t.doctor_name || String(t.doctor_id || "-"),
                            ),
                          ),
                        ).join(", ");
                        const statuses = Array.from(
                          new Set(group.tests.map((t) => t.status || "-")),
                        );
                        const totalPrice = group.tests.reduce(
                          (sum, t) =>
                            sum +
                            (getClinicInventoryPrice(t) ?? Number(t.price || 0)),
                          0,
                        );
                        const latestTest = group.tests[0];
                        const patientReports = group.tests
                          .map((t) => reportByLabTestId.get(Number(t.id)))
                          .filter((r): r is LabReportRecord => Boolean(r));
                        const selectedLabTestIds =
                          selectedReportLabTestIdsByPatient[group.patientId] ||
                          [];
                        const selectedPatientReports = patientReports.filter(
                          (r) =>
                            selectedLabTestIds.includes(Number(r.lab_test_id)),
                        );
                        const reportsForCombinedAction =
                          selectedPatientReports.length > 0
                            ? selectedPatientReports
                            : patientReports;

                        return (
                          <div
                            key={`m-${group.patientId}-${latestTest?.id || "x"}`}
                            className="lab-test-patient-card overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm"
                            style={{ "--lab-row-index": groupIndex } as React.CSSProperties}
                          >
                            <div className="border-b border-slate-200 bg-slate-50 px-4 py-3.5">
                              <div className="flex items-start justify-between gap-3">
                                <div className="flex min-w-0 items-center gap-2.5">
                                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-600 text-sm font-bold text-white">
                                    {group.patientName.trim().charAt(0).toUpperCase() || "P"}
                                  </span>
                                  <div className="min-w-0">
                                    <p className="truncate text-sm font-semibold text-slate-950">
                                      {group.patientName}
                                    </p>
                                    <p className="text-xs text-slate-500">
                                      ID {group.patientId || "-"} · {group.tests.length} {group.tests.length === 1 ? "test" : "tests"}
                                    </p>
                                  </div>
                                </div>
                                <p className="shrink-0 text-sm font-bold text-slate-950">
                                  Rs {totalPrice.toFixed(2)}
                                </p>
                              </div>
                              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                                <p className="text-xs text-slate-500">
                                  Dr. {doctorText.replace(/^Dr\.?\s*/i, "") || "-"}
                                </p>
                                <div className="flex flex-wrap gap-1">
                                {statuses.map((st) => (
                                  <Badge
                                    key={`${group.patientId}-${st}`}
                                    className={getStatusColor(st)}
                                  >
                                    {st.replace(/_/g, " ")}
                                  </Badge>
                                ))}
                                </div>
                              </div>
                            </div>

                            <div className="space-y-2 p-3 sm:p-4">
                              {group.tests.map((t) => (
                                <div
                                  key={`m-test-${t.id}`}
                                  className="lab-test-item border-l-2 border-slate-200 bg-slate-50/70 p-3"
                                >
                                  <div className="flex flex-col gap-2">
                                    <button
                                      type="button"
                                      className="text-left text-sm font-medium hover:underline"
                                      onClick={() =>
                                        void openReportEditorDialog(t)
                                      }
                                    >
                                      #{t.id} - {t.test_name}
                                    </button>
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      {getClinicInventoryPrice(t) !== null ? (
                                        <Badge className="border border-teal-200 bg-teal-50 font-semibold text-teal-800 hover:bg-teal-50">
                                          ₹{getClinicInventoryPrice(t)!.toFixed(2)}
                                        </Badge>
                                      ) : null}
                                      {hasSavedReportForTest(t) ? (
                                        <>
                                          <Badge className="bg-emerald-100 text-emerald-700">
                                            Report Ready
                                          </Badge>
                                          <Checkbox
                                            checked={selectedLabTestIds.includes(
                                              Number(t.id),
                                            )}
                                            onCheckedChange={() =>
                                              togglePatientReportSelection(
                                                group.patientId,
                                                Number(t.id),
                                              )
                                            }
                                            aria-label={`Select report for ${t.test_name}`}
                                          />
                                          <Button
                                            size="sm"
                                            variant="ghost"
                                            onClick={() =>
                                              void openReportEditorDialog(t)
                                            }
                                            className="h-8 px-2"
                                          >
                                            <Pencil className="h-4 w-4" />
                                            <span className="ml-1">Edit</span>
                                          </Button>
                                        </>
                                      ) : (
                                        <>
                                          <Badge className="border border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-50">
                                            No Report
                                          </Badge>
                                          {isTestAvailableInClinicInventory(t) ? <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={() =>
                                              void openReportEditorDialog(t)
                                            }
                                            className="h-8"
                                          >
                                            <Plus className="h-4 w-4" />
                                            <span className="ml-1">Add</span>
                                          </Button> : (
                                            <span className="inline-flex items-center gap-1.5 rounded-lg bg-red-50 px-2.5 py-1.5 text-xs font-medium text-red-700">
                                              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                                              Not in clinic inventory
                                            </span>
                                          )}
                                        </>
                                      )}
                                    </div>
                                  </div>

                                  {expandedLabTestId === Number(t.id) &&
                                    inlineReportEditor &&
                                    inlineReportEditor.lab_test_id ===
                                      Number(t.id) && (
                                      <div className="mt-3 space-y-3 rounded-md border bg-muted/20 p-3">
                                        <div className="flex flex-wrap items-center gap-2">
                                          <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={() =>
                                              setInlineReportEditor((prev) =>
                                                prev
                                                  ? {
                                                      ...prev,
                                                      report_rows: [
                                                        ...(prev.report_rows ||
                                                          []),
                                                        createEmptyReportRow(),
                                                      ],
                                                    }
                                                  : prev,
                                              )
                                            }
                                          >
                                            Add Parameter
                                          </Button>
                                          <Button
                                            size="icon"
                                            variant="ghost"
                                            onClick={() => {
                                              setExpandedLabTestId(null);
                                              setInlineReportEditor(null);
                                            }}
                                          >
                                            <XCircle className="h-4 w-4" />
                                          </Button>
                                        </div>
                                        <div>
                                          <Label>Test Price</Label>
                                          <Input
                                            type="number"
                                            min="0"
                                            step="0.01"
                                            value={inlineReportEditor.price}
                                            onChange={(e) =>
                                              setInlineReportEditor((prev) =>
                                                prev
                                                  ? {
                                                      ...prev,
                                                      price: e.target.value,
                                                    }
                                                  : prev,
                                              )
                                            }
                                          />
                                        </div>
                                        <div className="space-y-3">
                                          {(
                                            inlineReportEditor.report_rows || []
                                          ).map((r, idx) => (
                                            <div
                                              key={`m-param-${t.id}-${idx}`}
                                              className="rounded-md border bg-background p-2"
                                            >
                                              <div className="grid grid-cols-1 gap-2">
                                                <Input
                                                  placeholder={reportFieldPlaceholders.parameter}
                                                  value={r.parameter}
                                                  onChange={(e) =>
                                                    setInlineReportEditor(
                                                      (prev) =>
                                                        prev
                                                          ? {
                                                              ...prev,
                                                              report_rows:
                                                                prev.report_rows.map(
                                                                  (pr, pidx) =>
                                                                    pidx === idx
                                                                      ? {
                                                                          ...pr,
                                                                          parameter:
                                                                            e
                                                                              .target
                                                                              .value,
                                                                        }
                                                                      : pr,
                                                                ),
                                                            }
                                                          : prev,
                                                    )
                                                  }
                                                />
                                                <Input
                                                  placeholder={reportFieldPlaceholders.value}
                                                  value={r.value}
                                                  onChange={(e) =>
                                                    setInlineReportEditor(
                                                      (prev) =>
                                                        prev
                                                          ? {
                                                              ...prev,
                                                              report_rows:
                                                                prev.report_rows.map(
                                                                  (pr, pidx) =>
                                                                    pidx === idx
                                                                      ? {
                                                                          ...pr,
                                                                          value:
                                                                            e
                                                                              .target
                                                                              .value,
                                                                        }
                                                                      : pr,
                                                                ),
                                                            }
                                                          : prev,
                                                    )
                                                  }
                                                />
                                                <Input
                                                  placeholder={reportFieldPlaceholders.unit}
                                                  value={r.unit}
                                                  onChange={(e) =>
                                                    setInlineReportEditor(
                                                      (prev) =>
                                                        prev
                                                          ? {
                                                              ...prev,
                                                              report_rows:
                                                                prev.report_rows.map(
                                                                  (pr, pidx) =>
                                                                    pidx === idx
                                                                      ? {
                                                                          ...pr,
                                                                          unit: e
                                                                            .target
                                                                            .value,
                                                                        }
                                                                      : pr,
                                                                ),
                                                            }
                                                          : prev,
                                                    )
                                                  }
                                                />
                                                <Input
                                                  placeholder={reportFieldPlaceholders.reference_range}
                                                  value={r.reference_range}
                                                  onChange={(e) =>
                                                    setInlineReportEditor(
                                                      (prev) =>
                                                        prev
                                                          ? {
                                                              ...prev,
                                                              report_rows:
                                                                prev.report_rows.map(
                                                                  (pr, pidx) =>
                                                                    pidx === idx
                                                                      ? {
                                                                          ...pr,
                                                                          reference_range:
                                                                            e
                                                                              .target
                                                                              .value,
                                                                        }
                                                                      : pr,
                                                                ),
                                                            }
                                                          : prev,
                                                    )
                                                  }
                                                />
                                                <div className="flex justify-end">
                                                  <Button
                                                    size="sm"
                                                    variant="ghost"
                                                    onClick={() =>
                                                      setInlineReportEditor(
                                                        (prev) =>
                                                          prev
                                                            ? {
                                                                ...prev,
                                                                report_rows:
                                                                  prev
                                                                    .report_rows
                                                                    .length > 1
                                                                    ? prev.report_rows.filter(
                                                                        (
                                                                          _pr,
                                                                          pidx,
                                                                        ) =>
                                                                          pidx !==
                                                                          idx,
                                                                      )
                                                                    : prev.report_rows,
                                                              }
                                                            : prev,
                                                      )
                                                    }
                                                  >
                                                    <Trash2 className="h-4 w-4" />
                                                  </Button>
                                                </div>
                                              </div>
                                            </div>
                                          ))}
                                        </div>
                                        <div className="grid grid-cols-1 gap-3">
                                          <div>
                                            <Label>Remarks</Label>
                                            <Textarea
                                              value={inlineReportEditor.remarks}
                                              onChange={(e) =>
                                                setInlineReportEditor((prev) =>
                                                  prev
                                                    ? {
                                                        ...prev,
                                                        remarks: e.target.value,
                                                      }
                                                    : prev,
                                                )
                                              }
                                            />
                                          </div>
                                          <div>
                                            <Label>Abnormal</Label>
                                            <Select
                                              value={
                                                inlineReportEditor.is_abnormal
                                              }
                                              onValueChange={(value) =>
                                                setInlineReportEditor((prev) =>
                                                  prev
                                                    ? {
                                                        ...prev,
                                                        is_abnormal: value,
                                                      }
                                                    : prev,
                                                )
                                              }
                                            >
                                              <SelectTrigger>
                                                <SelectValue />
                                              </SelectTrigger>
                                              <SelectContent>
                                                <SelectItem value="0">
                                                  No
                                                </SelectItem>
                                                <SelectItem value="1">
                                                  Yes
                                                </SelectItem>
                                              </SelectContent>
                                            </Select>
                                          </div>
                                        </div>
                                        <div className="flex justify-end">
                                          <Button
                                            onClick={saveInlineReportEditor}
                                            disabled={savingInlineReport}
                                          >
                                            {savingInlineReport
                                              ? "Saving..."
                                              : "Save Report"}
                                          </Button>
                                        </div>
                                      </div>
                                    )}
                                </div>
                              ))}
                            </div>

                            <div className="mt-3 flex flex-wrap items-center gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-9 gap-2 border-slate-200 bg-white px-3 text-slate-700 shadow-sm hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800"
                                onClick={() =>
                                  openPatientReportView({
                                    clinicName: selectedClinicName,
                                    patientName: group.patientName,
                                    patientId: group.patientId,
                                    reports: reportsForCombinedAction,
                                    tests: group.tests,
                                  })
                                }
                              >
                                <Eye className="h-4 w-4" />
                                View
                              </Button>
                              <p className="text-xs text-muted-foreground">
                                {selectedPatientReports.length > 0
                                  ? `${selectedPatientReports.length} selected`
                                  : `${group.reportReadyCount} ready`}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    <ListPagination
                      currentPage={testGroupPagination.currentPage}
                      itemLabel="patients"
                      onPageChange={testGroupPagination.setCurrentPage}
                      onPageSizeChange={testGroupPagination.setPageSize}
                      pageSize={testGroupPagination.pageSize}
                      totalItems={groupedTestsByPatient.length}
                    />
                    {groupedTestsByPatient.length === 0 && (
                      <div className="py-12 text-center">
                        <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-lg bg-slate-100">
                          <TestTube className="h-7 w-7 text-slate-400" />
                        </span>
                        <p className="font-medium text-slate-700">
                          No lab reports created yet
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>
          </>
        )}
      </div>

      {/* Create Test Dialog */}
      <Dialog
        open={isCreateTestDialogOpen}
        onOpenChange={setIsCreateTestDialogOpen}
      >
        <DialogContent className="max-h-[90vh] w-[calc(100vw-1.5rem)] max-w-2xl overflow-y-auto sm:w-full">
          <DialogHeader>
            <DialogTitle>Lab Report Entry</DialogTitle>
            <DialogDescription>
              Add report data for existing lab tests from prescription
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {/* Patient Search */}
            <div className="space-y-2">
              <Label>Patient *</Label>
              <div className="relative">
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search patient by name or phone..."
                    value={patientSearchTerm}
                    onChange={(e) => {
                      setPatientSearchTerm(e.target.value);
                      if (!e.target.value) {
                        setNewTest((prev) => ({
                          ...prev,
                          patient_id: "",
                          patient_name: "",
                        }));
                      }
                    }}
                    className={`pl-10 ${testFormErrors.patient_search ? "border-red-500" : ""}`}
                  />
                </div>
                {showPatientDropdown && patientSearchResults.length > 0 && (
                  <div className="absolute z-10 w-full mt-1 bg-white dark:bg-gray-800 border rounded-md shadow-lg max-h-60 overflow-y-auto">
                    {patientSearchResults.map((patient) => (
                      <div
                        key={patient.id}
                        className="p-3 hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer border-b"
                        onClick={() => selectPatient(patient)}
                      >
                        <p className="font-medium">{patient.full_name}</p>
                        <p className="text-sm text-muted-foreground">
                          {patient.phone}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              {testFormErrors.patient_search && (
                <p className="text-sm text-red-500 flex items-center gap-1">
                  <AlertCircle className="h-3 w-3" />{" "}
                  {testFormErrors.patient_search}
                </p>
              )}
              {newTest.patient_name && (
                <p className="text-sm text-green-600">
                  Selected: {newTest.patient_name}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label>Doctor</Label>
              <Input
                value={newTest.doctor_name || ""}
                readOnly
                placeholder="Auto selected from prescription"
              />
            </div>

            <div className="space-y-2">
              <Label>Appointment (Optional)</Label>
              <div className="relative">
                <Input
                  placeholder="Type date or appointment ID"
                  value={appointmentSearchTerm}
                  onFocus={() => {
                    if (newTest.patient_id) setShowAppointmentDropdown(true);
                  }}
                  onChange={(e) => {
                    const value = e.target.value;
                    setAppointmentSearchTerm(value);
                    setShowAppointmentDropdown(Boolean(newTest.patient_id));
                    if (!value.trim() && newTest.patient_id) {
                      void fetchPrescriptionHistory(newTest.patient_id);
                    }
                  }}
                  className={appointmentSearchTerm ? "pr-10" : ""}
                />
                {appointmentSearchTerm && (
                  <button
                    type="button"
                    aria-label="Clear appointment search"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    onClick={() => {
                      setAppointmentSearchTerm("");
                      setShowAppointmentDropdown(false);
                      setNewTest((prev) => ({ ...prev, appointment_id: "" }));
                      if (newTest.patient_id) {
                        void fetchPrescriptionHistory(newTest.patient_id);
                      }
                    }}
                  >
                    <XCircle className="w-4 h-4" />
                  </button>
                )}
                {showAppointmentDropdown && newTest.patient_id && (
                  <div className="absolute z-10 w-full mt-1 bg-white dark:bg-gray-800 border rounded-md shadow-lg max-h-60 overflow-y-auto">
                    {filteredAppointments.length > 0 ? (
                      filteredAppointments.map((appt) => (
                        <div
                          key={String(appt.id)}
                          className="p-3 hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer border-b last:border-b-0"
                          onClick={() => {
                            const selectedLabel = `${appt.appointment_date || "-"} | Appt ID: ${appt.id}`;
                            setAppointmentSearchTerm(selectedLabel);
                            setShowAppointmentDropdown(false);
                            setNewTest((prev) => ({
                              ...prev,
                              appointment_id: String(appt.id),
                            }));
                            void Promise.all([
                              fetchPrescriptionHistory(
                                newTest.patient_id,
                                String(appt.id),
                              ),
                              fetchPatientLabTests(
                                newTest.patient_id,
                                String(appt.id),
                              ),
                            ]).then(([rows, linkedTests]) => {
                              if (rows.length > 0) {
                                applyPrescriptionToLabTest(
                                  rows[0],
                                  linkedTests,
                                );
                              }
                            });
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

            <div className="space-y-3 border rounded-lg p-4 bg-muted/30">
              <p className="text-sm font-medium">Prescription History</p>
              {!newTest.patient_id && (
                <p className="text-sm text-muted-foreground">
                  Select patient to view prescription history.
                </p>
              )}
              {prescriptionLoading && (
                <p className="text-sm text-muted-foreground">
                  Loading prescription history...
                </p>
              )}
              {newTest.patient_id &&
                !prescriptionLoading &&
                prescriptionHistory.length === 0 && (
                  <p className="text-sm text-muted-foreground">
                    No prescription history found.
                  </p>
                )}
              {prescriptionHistory.map((prescription) => (
                <div key={prescription.id} className="rounded-md border p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium">
                      Prescription #{prescription.id}
                    </p>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        applyPrescriptionToLabTest(
                          prescription,
                          getLabTestsForPrescription(prescription),
                        )
                      }
                    >
                      Use Prescription
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Appointment ID: {prescription.appointment_id ?? "-"}
                  </p>
                  <p className="text-sm mt-1">
                    Diagnosis: {prescription.diagnosis || "-"}
                  </p>
                  <p className="text-sm">
                    Advice: {prescription.advice || "-"}
                  </p>
                  <div className="mt-3">
                    <p className="text-xs font-medium text-muted-foreground mb-1">
                      Lab Tests
                    </p>
                    {getLabTestsForPrescription(prescription).length > 0 ? (
                      <div className="rounded border">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead className="h-8">Test Name</TableHead>
                              <TableHead className="h-8">Type</TableHead>
                              <TableHead className="h-8">Urgency</TableHead>
                              <TableHead className="h-8">Price</TableHead>
                              <TableHead className="h-8 text-right">
                                Action
                              </TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {getLabTestsForPrescription(prescription).map(
                              (test) => (
                                <TableRow key={test.id}>
                                  <TableCell className="py-2">
                                    {test.test_name}
                                  </TableCell>
                                  <TableCell className="py-2">
                                    {test.test_type || "-"}
                                  </TableCell>
                                  <TableCell className="py-2">
                                    {test.urgency || "-"}
                                  </TableCell>
                                  <TableCell className="py-2">
                                    ₹{(
                                      getClinicInventoryPrice(test) ??
                                      Number(test.price || 0)
                                    ).toFixed(2)}
                                  </TableCell>
                                  <TableCell className="py-2 text-right">
                                    <Button
                                      type="button"
                                      size="icon"
                                      variant="outline"
                                      aria-label="Add test"
                                      onClick={() =>
                                        addPrescriptionTestToForm(test)
                                      }
                                    >
                                      <Plus className="h-4 w-4" />
                                    </Button>
                                  </TableCell>
                                </TableRow>
                              ),
                            )}
                          </TableBody>
                        </Table>
                      </div>
                    ) : (
                      <p className="text-xs text-muted-foreground">
                        No lab tests linked to this prescription.
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Lab Tests *</Label>
                <Button type="button" size="sm" variant="outline" disabled>
                  Add Test
                </Button>
              </div>
              <div className="space-y-3">
                {labTestRows.map((row, idx) => (
                  <div key={idx} className="rounded border p-3 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Checkbox
                          checked={row.selected ?? true}
                          onCheckedChange={(checked) =>
                            setLabTestRows((prev) =>
                              prev.map((r, i) =>
                                i === idx
                                  ? { ...r, selected: Boolean(checked) }
                                  : r,
                              ),
                            )
                          }
                        />
                        <p className="text-sm font-medium">Test #{idx + 1}</p>
                        <span className="text-xs text-muted-foreground">
                          Include
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          aria-label="Edit test"
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          aria-label="Delete test"
                          onClick={() =>
                            setLabTestRows((prev) =>
                              prev.length === 1
                                ? prev
                                : prev.filter((_, i) => i !== idx),
                            )
                          }
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>

                    <div
                      className={`grid grid-cols-1 md:grid-cols-4 gap-3 ${
                        row.selected === false ? "opacity-60" : ""
                      }`}
                    >
                      <Input
                        value={row.test_name}
                        onChange={(e) =>
                          setLabTestRows((prev) =>
                            prev.map((r, i) =>
                              i === idx
                                ? { ...r, test_name: e.target.value }
                                : r,
                            ),
                          )
                        }
                        placeholder="Test Name"
                      />
                      <Select
                        value={row.test_type}
                        onValueChange={(value) =>
                          setLabTestRows((prev) =>
                            prev.map((r, i) =>
                              i === idx ? { ...r, test_type: value } : r,
                            ),
                          )
                        }
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Test Type" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Blood">Blood</SelectItem>
                          <SelectItem value="Urine">Urine</SelectItem>
                          <SelectItem value="X-Ray">X-Ray</SelectItem>
                          <SelectItem value="MRI">MRI</SelectItem>
                          <SelectItem value="CT Scan">CT Scan</SelectItem>
                          <SelectItem value="Other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                      <Select
                        value={row.urgency}
                        onValueChange={(value) =>
                          setLabTestRows((prev) =>
                            prev.map((r, i) =>
                              i === idx ? { ...r, urgency: value } : r,
                            ),
                          )
                        }
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Urgency" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="routine">Routine</SelectItem>
                          <SelectItem value="urgent">Urgent</SelectItem>
                          <SelectItem value="stat">STAT</SelectItem>
                        </SelectContent>
                      </Select>
                      <Input
                        type="number"
                        min="0"
                        step="0.01"
                        value={row.price}
                        onChange={(e) =>
                          setLabTestRows((prev) =>
                            prev.map((r, i) =>
                              i === idx ? { ...r, price: e.target.value } : r,
                            ),
                          )
                        }
                        placeholder="Price"
                        className="bg-teal-50/50 font-semibold text-teal-800"
                      />
                    </div>

                    <div
                      className={`space-y-2 ${
                        row.selected === false ? "opacity-60" : ""
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-medium text-muted-foreground">
                          Parameters
                        </p>
                        <Button
                          type="button"
                          size="icon"
                          variant="outline"
                          aria-label="Add parameter"
                          onClick={() =>
                            setLabTestRows((prev) =>
                              prev.map((r, i) =>
                                i === idx
                                  ? {
                                      ...r,
                                      report_rows: [
                                        ...(r.report_rows || []),
                                        createEmptyReportRow(),
                                      ],
                                    }
                                  : r,
                              ),
                            )
                          }
                        >
                          <Plus className="h-4 w-4" />
                        </Button>
                      </div>
                      {(row.report_rows || [createEmptyReportRow()]).map(
                        (rr, rIdx) => (
                          <div
                            key={`${idx}-${rIdx}`}
                            className="grid grid-cols-1 md:grid-cols-5 gap-3"
                          >
                            <Input
                              value={rr.parameter}
                              onChange={(e) =>
                                setLabTestRows((prev) =>
                                  prev.map((r, i) =>
                                    i === idx
                                      ? {
                                          ...r,
                                          report_rows: (
                                            r.report_rows || []
                                          ).map((x, xi) =>
                                            xi === rIdx
                                              ? {
                                                  ...x,
                                                  parameter: e.target.value,
                                                }
                                              : x,
                                          ),
                                        }
                                      : r,
                                  ),
                                )
                              }
                              placeholder={reportFieldPlaceholders.parameter}
                            />
                            <Input
                              value={rr.value}
                              onChange={(e) =>
                                setLabTestRows((prev) =>
                                  prev.map((r, i) =>
                                    i === idx
                                      ? {
                                          ...r,
                                          report_rows: (
                                            r.report_rows || []
                                          ).map((x, xi) =>
                                            xi === rIdx
                                              ? { ...x, value: e.target.value }
                                              : x,
                                          ),
                                        }
                                      : r,
                                  ),
                                )
                              }
                              placeholder={reportFieldPlaceholders.value}
                            />
                            <Input
                              value={rr.unit}
                              onChange={(e) =>
                                setLabTestRows((prev) =>
                                  prev.map((r, i) =>
                                    i === idx
                                      ? {
                                          ...r,
                                          report_rows: (
                                            r.report_rows || []
                                          ).map((x, xi) =>
                                            xi === rIdx
                                              ? { ...x, unit: e.target.value }
                                              : x,
                                          ),
                                        }
                                      : r,
                                  ),
                                )
                              }
                              placeholder={reportFieldPlaceholders.unit}
                            />
                            <Input
                              value={rr.reference_range}
                              onChange={(e) =>
                                setLabTestRows((prev) =>
                                  prev.map((r, i) =>
                                    i === idx
                                      ? {
                                          ...r,
                                          report_rows: (
                                            r.report_rows || []
                                          ).map((x, xi) =>
                                            xi === rIdx
                                              ? {
                                                  ...x,
                                                  reference_range:
                                                    e.target.value,
                                                }
                                              : x,
                                          ),
                                        }
                                      : r,
                                  ),
                                )
                              }
                              placeholder={reportFieldPlaceholders.reference_range}
                            />
                            <Button
                              type="button"
                              variant="ghost"
                              className="h-10"
                              onClick={() =>
                                setLabTestRows((prev) =>
                                  prev.map((r, i) =>
                                    i === idx
                                      ? {
                                          ...r,
                                          report_rows:
                                            (r.report_rows || []).length === 1
                                              ? r.report_rows
                                              : (r.report_rows || []).filter(
                                                  (_, xi) => xi !== rIdx,
                                                ),
                                        }
                                      : r,
                                  ),
                                )
                              }
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        ),
                      )}
                    </div>
                  </div>
                ))}
              </div>
              {testFormErrors.test_name && (
                <p className="text-sm text-red-500">
                  {testFormErrors.test_name}
                </p>
              )}
              {testFormErrors.price && (
                <p className="text-sm text-red-500">{testFormErrors.price}</p>
              )}
            </div>

            <div className="space-y-3 border rounded-lg p-4">
              <p className="text-sm font-medium">Report Details (Same Form)</p>
              <div className="space-y-2">
                <Label>Lab Technician</Label>
                <Input
                  value={currentTechnicianName}
                  readOnly
                  placeholder="Auto from login"
                />
              </div>
              <p className="text-xs text-muted-foreground">
                Add report data against each lab test row above.
              </p>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Remarks</Label>
                  <Input
                    value={newReport.remarks}
                    onChange={(e) =>
                      setNewReport((prev) => ({
                        ...prev,
                        remarks: e.target.value,
                      }))
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label>Abnormal</Label>
                  <Select
                    value={newReport.is_abnormal}
                    onValueChange={(value) =>
                      setNewReport((prev) => ({ ...prev, is_abnormal: value }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="0">No</SelectItem>
                      <SelectItem value="1">Yes</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Upload Report File (Optional)</Label>
                <Input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,.doc,.docx,.txt"
                  onChange={(e) => setReportFile(e.target.files?.[0] || null)}
                />
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsCreateTestDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button onClick={handleCreateTest}>Save Report Data</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add/Edit Report Dialog */}
      <Dialog
        open={isReportEditorDialogOpen}
        onOpenChange={(open) => {
          setIsReportEditorDialogOpen(open);
          if (!open) {
            setInlineReportEditor(null);
            setReportEditorErrors({ rows: {} });
            setExpandedLabTestId(null);
          }
        }}
      >
        <DialogContent className="max-h-[90vh] w-[calc(100vw-1.5rem)] max-w-4xl overflow-y-auto sm:w-full">
          <DialogHeader>
            <DialogTitle>
              {inlineReportEditor?.reportId
                ? "Edit Lab Report"
                : "Add Lab Report"}
            </DialogTitle>
            <DialogDescription>
              {inlineReportEditor?.reportId
                ? "Update report data for this test."
                : "Add report data for this test."}
            </DialogDescription>
          </DialogHeader>

          {inlineReportEditor && (
            <div className="space-y-4 py-2">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                <div className="space-y-1.5">
                  <Label htmlFor="report-test-price">
                    Test Price <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="report-test-price"
                    type="number"
                    min="0"
                    step="0.01"
                    value={inlineReportEditor.price}
                    onChange={(e) => {
                      setInlineReportEditor((prev) =>
                        prev ? { ...prev, price: e.target.value } : prev,
                      );
                      if (reportEditorErrors.price) {
                        setReportEditorErrors((prev) => ({
                          ...prev,
                          price: undefined,
                        }));
                      }
                    }}
                    placeholder="e.g. 250"
                    aria-invalid={Boolean(reportEditorErrors.price)}
                    aria-describedby={
                      reportEditorErrors.price
                        ? "report-test-price-error"
                        : undefined
                    }
                    className={
                      reportEditorErrors.price
                        ? "border-red-500 focus-visible:ring-red-200"
                        : ""
                    }
                  />
                  {reportEditorErrors.price && (
                    <p
                      id="report-test-price-error"
                      className="text-sm font-medium text-red-500"
                    >
                      {reportEditorErrors.price}
                    </p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label>Abnormal</Label>
                  <Select
                    value={inlineReportEditor.is_abnormal}
                    onValueChange={(value) =>
                      setInlineReportEditor((prev) =>
                        prev ? { ...prev, is_abnormal: value } : prev,
                      )
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="0">No</SelectItem>
                      <SelectItem value="1">Yes</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <Label>
                      Report Parameters <span className="text-red-500">*</span>
                    </Label>
                    {reportEditorErrors.reportRows && (
                      <p className="mt-1 text-sm font-medium text-red-500">
                        {reportEditorErrors.reportRows}
                      </p>
                    )}
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setInlineReportEditor((prev) =>
                        prev
                          ? {
                              ...prev,
                              report_rows: [
                                ...(prev.report_rows || []),
                                createEmptyReportRow(),
                              ],
                            }
                          : prev,
                      );
                      if (reportEditorErrors.reportRows) {
                        setReportEditorErrors((prev) => ({
                          ...prev,
                          reportRows: undefined,
                        }));
                      }
                    }}
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    Add Parameter
                  </Button>
                </div>

                {(inlineReportEditor.report_rows || []).map((row, idx) => (
                  <div
                    key={`report-dialog-row-${idx}`}
                    className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-slate-50/60 p-3 lg:grid-cols-[1fr_1fr_1fr_1fr_auto]"
                  >
                    {(
                      ["parameter", "value", "unit", "reference_range"] as const
                    ).map((field) => {
                      const required =
                        field === "parameter" || field === "value";
                      const fieldError = required
                        ? reportEditorErrors.rows[idx]?.[field]
                        : undefined;
                      const fieldLabel = {
                        parameter: "Parameter",
                        value: "Result",
                        unit: "Unit",
                        reference_range: "Reference Range",
                      }[field];

                      return (
                        <div key={field} className="space-y-1.5">
                          <Label
                            htmlFor={`report-row-${idx}-${field}`}
                            className="text-xs text-slate-600"
                          >
                            {fieldLabel}{" "}
                            {required && (
                              <span className="text-red-500">*</span>
                            )}
                          </Label>
                          <Input
                            id={`report-row-${idx}-${field}`}
                            placeholder={reportFieldPlaceholders[field]}
                            value={row[field]}
                            onChange={(e) => {
                              setInlineReportEditor((prev) =>
                                prev
                                  ? {
                                      ...prev,
                                      report_rows: prev.report_rows.map(
                                        (item, rowIdx) =>
                                          rowIdx === idx
                                            ? {
                                                ...item,
                                                [field]: e.target.value,
                                              }
                                            : item,
                                      ),
                                    }
                                  : prev,
                              );
                              if (fieldError) {
                                setReportEditorErrors((prev) => {
                                  const nextRowErrors = {
                                    ...prev.rows[idx],
                                    [field]: undefined,
                                  };
                                  return {
                                    ...prev,
                                    rows: {
                                      ...prev.rows,
                                      [idx]: nextRowErrors,
                                    },
                                  };
                                });
                              }
                            }}
                            aria-invalid={Boolean(fieldError)}
                            aria-describedby={
                              fieldError
                                ? `report-row-${idx}-${field}-error`
                                : undefined
                            }
                            className={
                              fieldError
                                ? "border-red-500 bg-white focus-visible:ring-red-200"
                                : "bg-white"
                            }
                          />
                          {fieldError && (
                            <p
                              id={`report-row-${idx}-${field}-error`}
                              className="text-xs font-medium text-red-500"
                            >
                              {fieldError}
                            </p>
                          )}
                        </div>
                      );
                    })}
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      onClick={() => {
                      setInlineReportEditor((prev) =>
                          prev
                            ? {
                                ...prev,
                                report_rows:
                                  prev.report_rows.length > 1
                                    ? prev.report_rows.filter(
                                        (_row, rowIdx) => rowIdx !== idx,
                                      )
                                    : prev.report_rows,
                              }
                            : prev,
                        );
                        setReportEditorErrors((prev) => ({
                          ...prev,
                          rows: {},
                        }));
                      }}
                      aria-label="Delete parameter"
                      className="self-end"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>

              <div>
                <Label>Remarks</Label>
                <Textarea
                  value={inlineReportEditor.remarks}
                  onChange={(e) =>
                    setInlineReportEditor((prev) =>
                      prev ? { ...prev, remarks: e.target.value } : prev,
                    )
                  }
                  placeholder="e.g. Sample adequate. Values are within normal range."
                />
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsReportEditorDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              onClick={saveReportEditorDialog}
              disabled={savingInlineReport || !inlineReportEditor}
            >
              {savingInlineReport
                ? "Saving..."
                : inlineReportEditor?.reportId
                  ? "Update Report"
                  : "Add Report"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Update Status Dialog */}
      <Dialog
        open={isUpdateStatusDialogOpen}
        onOpenChange={setIsUpdateStatusDialogOpen}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Update Test Status</DialogTitle>
            <DialogDescription>
              Update the status of the lab test
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Status</Label>
              <Select
                value={statusUpdate.status}
                onValueChange={(value) =>
                  setStatusUpdate((prev) => ({ ...prev, status: value }))
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="sample_collected">
                    Sample Collected
                  </SelectItem>
                  <SelectItem value="processing">Processing</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Sample Collected At</Label>
              <Input
                type="datetime-local"
                value={statusUpdate.sample_collected_at}
                onChange={(e) =>
                  setStatusUpdate((prev) => ({
                    ...prev,
                    sample_collected_at: e.target.value,
                  }))
                }
              />
            </div>

            <div className="space-y-2">
              <Label>Result Uploaded At</Label>
              <Input
                type="datetime-local"
                value={statusUpdate.result_uploaded_at}
                onChange={(e) =>
                  setStatusUpdate((prev) => ({
                    ...prev,
                    result_uploaded_at: e.target.value,
                  }))
                }
              />
            </div>

            <div className="space-y-2">
              <Label>Report Ready At</Label>
              <Input
                type="datetime-local"
                value={statusUpdate.report_ready_at}
                onChange={(e) =>
                  setStatusUpdate((prev) => ({
                    ...prev,
                    report_ready_at: e.target.value,
                  }))
                }
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsUpdateStatusDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button onClick={handleUpdateStatus}>Update Status</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Test Dialog */}
      <Dialog
        open={isViewTestDialogOpen}
        onOpenChange={(open) => {
          setIsViewTestDialogOpen(open);
          if (!open) setPatientReportView(null);
        }}
      >
        <DialogContent className="flex max-h-[90vh] w-[calc(100vw-1.5rem)] max-w-4xl flex-col gap-0 overflow-hidden border-t-4 border-t-teal-500 p-0 sm:w-full">
          <DialogHeader className="border-b border-slate-200 bg-white px-5 py-4 pr-12 sm:px-6">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-teal-600 text-white shadow-md shadow-teal-900/15">
                <TestTube className="h-5 w-5" />
              </span>
              <div>
                <DialogTitle className="text-xl text-slate-950">
                  Lab Report Overview
                </DialogTitle>
                <DialogDescription className="mt-1">
                  {patientReportView?.patientName || "Patient lab tests"}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
          {patientReportView && (
            <div className="min-h-0 flex-1 overflow-y-auto bg-slate-100 p-3 sm:p-6">
              <div className="mx-auto max-w-4xl overflow-hidden border border-slate-200 bg-white shadow-sm">
                <div className="flex flex-col gap-5 border-b-2 border-teal-600 px-5 py-5 sm:flex-row sm:items-start sm:justify-between sm:px-8 sm:py-7">
                  <div className="flex items-center gap-3">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-teal-50 text-teal-700 ring-1 ring-teal-200">
                      {labClinicLogoUrl ? (
                        <img
                          src={labClinicLogoUrl}
                          alt={`${patientReportView.clinicName || "Clinic"} logo`}
                          className="h-full w-full object-contain p-1"
                        />
                      ) : (
                        <TestTube className="h-6 w-6" />
                      )}
                    </span>
                    <div>
                      <h2 className="text-lg font-bold text-slate-950 sm:text-2xl">
                        {patientReportView.clinicName || "Clinic"}
                      </h2>
                      <p className="mt-1 text-xs font-semibold uppercase text-teal-700">
                        Diagnostic &amp; Laboratory Services
                      </p>
                    </div>
                  </div>
                  <div className="sm:text-right">
                    <p className="text-xs font-bold uppercase text-teal-700">
                      Lab Diagnostic Report
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Issued {new Date().toLocaleString()}
                    </p>
                  </div>
                </div>

                <div className="grid border-b border-slate-200 sm:grid-cols-2">
                  <div className="px-5 py-5 sm:border-r sm:border-slate-200 sm:px-8">
                    <p className="text-xs font-bold uppercase text-slate-500">
                      Patient Details
                    </p>
                    <p className="mt-3 text-lg font-bold text-slate-950">
                      {patientReportView.patientName || "-"}
                    </p>
                  </div>
                  <div className="border-t border-slate-200 px-5 py-5 sm:border-t-0 sm:px-8 sm:text-right">
                    <p className="text-xs font-bold uppercase text-slate-500">
                      Doctor &amp; Status
                    </p>
                    <p className="mt-3 font-semibold text-slate-950">
                      {Array.from(
                        new Set(
                          patientReportView.tests.map(
                            (test) =>
                              test.doctor_name || String(test.doctor_id || "-"),
                          ),
                        ),
                      ).join(", ")}
                    </p>
                    <p className="mt-1 text-sm text-slate-600">
                      {patientReportView.reports.length} of{" "}
                      {patientReportView.tests.length} reports ready
                    </p>
                  </div>
                </div>

                <div className="px-4 py-5 sm:px-8 sm:py-7">
                  <p className="mb-3 text-xs font-bold uppercase text-slate-600">
                    Test Results
                  </p>
                  <div className="overflow-x-auto border border-slate-200">
                    <Table className="min-w-[760px]">
                      <TableHeader>
                        <TableRow className="bg-slate-950 hover:bg-slate-950">
                          <TableHead className="text-white">Test</TableHead>
                          <TableHead className="text-white">Parameter</TableHead>
                          <TableHead className="text-white">Result</TableHead>
                          <TableHead className="text-white">Unit</TableHead>
                          <TableHead className="text-white">Reference</TableHead>
                          <TableHead className="text-white">Status</TableHead>
                          <TableHead className="text-right text-white">Price</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {patientReportView.tests.flatMap((test) => {
                          const report = patientReportView.reports.find(
                            (item) =>
                              Number(item.lab_test_id) === Number(test.id),
                          );
                          const rows = report ? getReportRows(report) : [];
                          const displayRows =
                            rows.length > 0
                              ? rows
                              : [
                                  {
                                    parameter: "Awaiting report",
                                    value: "-",
                                    unit: "-",
                                    reference_range: "-",
                                  },
                                ];
                          return displayRows.map((row, rowIndex) => (
                            <TableRow key={`report-paper-${test.id}-${rowIndex}`}>
                              <TableCell className="font-semibold text-slate-950">
                                {rowIndex === 0 ? test.test_name : ""}
                              </TableCell>
                              <TableCell className="text-slate-600">
                                {row.parameter || "-"}
                              </TableCell>
                              <TableCell className="font-semibold text-slate-900">
                                {row.value || "-"}
                              </TableCell>
                              <TableCell>{row.unit || "-"}</TableCell>
                              <TableCell>{row.reference_range || "-"}</TableCell>
                              <TableCell>
                                {rowIndex === 0 && (
                                  <Badge
                                    className={
                                      report
                                        ? Number(report.is_abnormal)
                                          ? "bg-red-100 text-red-700 hover:bg-red-100"
                                          : "bg-emerald-100 text-emerald-700 hover:bg-emerald-100"
                                        : "border border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-50"
                                    }
                                  >
                                    {report
                                      ? Number(report.is_abnormal)
                                        ? "Abnormal"
                                        : "Normal"
                                      : "Pending"}
                                  </Badge>
                                )}
                              </TableCell>
                              <TableCell className="text-right font-semibold">
                                {rowIndex === 0
                                  ? `Rs ${(
                                      getClinicInventoryPrice(test) ??
                                      Number(test.price || 0)
                                    ).toFixed(2)}`
                                  : ""}
                              </TableCell>
                            </TableRow>
                          ));
                        })}
                        <TableRow className="bg-teal-50 hover:bg-teal-50">
                          <TableCell
                            colSpan={6}
                            className="text-right font-bold text-slate-950"
                          >
                            Total
                          </TableCell>
                          <TableCell className="text-right font-bold text-slate-950">
                            Rs{" "}
                            {patientReportView.tests
                              .reduce(
                                (sum, test) =>
                                  sum +
                                  (getClinicInventoryPrice(test) ??
                                    Number(test.price || 0)),
                                0,
                              )
                              .toFixed(2)}
                          </TableCell>
                        </TableRow>
                      </TableBody>
                    </Table>
                  </div>

                  <div className="mt-6 grid gap-5 border-t border-slate-200 pt-5 sm:grid-cols-2">
                    <div>
                      <p className="text-xs font-bold uppercase text-slate-500">
                        Remarks
                      </p>
                      <p className="mt-2 text-sm text-slate-700">
                        {patientReportView.reports
                          .map((report) => report.remarks)
                          .filter(Boolean)
                          .join(" · ") || "Report results are pending."}
                      </p>
                    </div>
                    <div className="sm:text-right">
                      <p className="text-xs font-bold uppercase text-slate-500">
                        Report Status
                      </p>
                      <p className="mt-2 text-sm font-semibold text-slate-950">
                        {patientReportView.reports.length ===
                          patientReportView.tests.length &&
                        patientReportView.tests.length > 0
                          ? "Complete"
                          : "In progress"}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="border-t border-slate-200 bg-slate-50 px-5 py-3 text-center text-xs text-slate-500">
                  This is a system-generated diagnostic report.
                </div>
              </div>
            </div>
          )}
          <div className="flex shrink-0 flex-col gap-2 border-t border-slate-200 bg-white px-4 py-4 sm:flex-row sm:items-center sm:px-6">
            <Button
              variant="outline"
              className="sm:mr-auto"
              onClick={() => setIsViewTestDialogOpen(false)}
            >
              Close
            </Button>
            <Button
              variant="outline"
              className="gap-2"
              permissionAction="none"
              disabled={!patientReportView}
              onClick={() =>
                patientReportView &&
                void handleDownloadPatientReports(
                  patientReportView.clinicName,
                  patientReportView.patientName,
                  patientReportView.patientId,
                  patientReportView.reports,
                  patientReportView.tests,
                )
              }
            >
              <Download className="h-4 w-4" />
              Download Report
            </Button>
            <Button
              className="gap-2 bg-teal-600 hover:bg-teal-700"
              permissionAction="none"
              disabled={!patientReportView}
              onClick={() =>
                patientReportView &&
                void handlePrintPatientReports(
                  patientReportView.clinicName,
                  patientReportView.patientName,
                  patientReportView.patientId,
                  patientReportView.reports,
                  patientReportView.tests,
                )
              }
            >
              <Printer className="h-4 w-4" />
              Print Report
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* View Report Dialog */}
      <Dialog
        open={isViewReportDialogOpen}
        onOpenChange={setIsViewReportDialogOpen}
      >
        <DialogContent className="w-[calc(100vw-1.5rem)] max-w-2xl sm:w-full">
          <DialogHeader>
            <DialogTitle>Report Details</DialogTitle>
          </DialogHeader>
          {selectedReport && (
            <div className="space-y-4">
              <div className="rounded-xl border p-4 bg-gradient-to-br from-cyan-50 via-sky-50 to-blue-50">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <Label>Test</Label>
                    <p className="font-medium">
                      {selectedReport.test_name || selectedReport.lab_test_id}
                    </p>
                  </div>
                  <div>
                    <Label>Technician</Label>
                    <p>
                      {selectedReport.technician_name ||
                        selectedReport.lab_technician_id ||
                        "-"}
                    </p>
                  </div>
                  <div>
                    <Label>Is Abnormal</Label>
                    <Badge
                      variant={
                        selectedReport.is_abnormal ? "destructive" : "outline"
                      }
                    >
                      {selectedReport.is_abnormal ? "Yes" : "No"}
                    </Badge>
                  </div>
                  <div>
                    <Label>Uploaded At</Label>
                    <p>
                      {selectedReport.uploaded_at
                        ? new Date(selectedReport.uploaded_at).toLocaleString()
                        : "-"}
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border overflow-hidden">
                <div className="px-4 py-2 bg-teal-50 border-b">
                  <p className="text-sm font-semibold text-teal-700">
                    Report Parameters
                  </p>
                </div>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Parameter</TableHead>
                        <TableHead>Value</TableHead>
                        <TableHead>Unit</TableHead>
                        <TableHead>Reference</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {getReportRows(selectedReport).length > 0 ? (
                        getReportRows(selectedReport).map((row, idx) => (
                          <TableRow key={`${selectedReport.id}-${idx}`}>
                            <TableCell>{row.parameter || "-"}</TableCell>
                            <TableCell>{row.value || "-"}</TableCell>
                            <TableCell>{row.unit || "-"}</TableCell>
                            <TableCell>{row.reference_range || "-"}</TableCell>
                          </TableRow>
                        ))
                      ) : (
                        <TableRow>
                          <TableCell colSpan={4} className="text-center">
                            No parameter data
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <Label>Reference Range</Label>
                  <p>{selectedReport.reference_range || "-"}</p>
                </div>
                <div>
                  <Label>Remarks</Label>
                  <p>{selectedReport.remarks || "-"}</p>
                </div>
              </div>
              {selectedReport.report_file_url && (
                <div>
                  <Label>Report File</Label>
                  <Button variant="outline" asChild className="mt-2">
                    <a
                      href={selectedReport.report_file_url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <FileText className="mr-2 h-4 w-4" />
                      Download Report
                    </a>
                  </Button>
                </div>
              )}
            </div>
          )}
          <DialogFooter>
            {selectedReport && (
              <>
                <Button
                  variant="outline"
                  onClick={() => handleDownloadReport(selectedReport)}
                >
                  <Download className="mr-2 h-4 w-4" />
                  Download
                </Button>
                <Button
                  variant="outline"
                  onClick={() => handlePrintReport(selectedReport)}
                >
                  <Printer className="mr-2 h-4 w-4" />
                  Print
                </Button>
              </>
            )}
            <Button onClick={() => setIsViewReportDialogOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
