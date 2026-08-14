import { useCallback, useEffect, useMemo, useState } from "react";
import type { DateRange } from "react-day-picker";
import { toast } from "sonner";
import { patientService } from "@/services/api/patient";
import { DEFAULT_PATIENT_COLUMN_VISIBILITY } from "@/features/patient/constants";
import type {
  ApiPatient,
  ClinicOption,
  PaginatedPatientData,
  PatientApiResponse,
  PatientColumnVisibility,
} from "@/features/patient/types";
import { transformPatient } from "@/features/patient/utils";
import { DEFAULT_PAGE_SIZE } from "@/config/pagination";
import { fetchMyClinics } from "@/services/api/clinics/myClinics";
import { useSearchParams } from "react-router-dom";

interface UsePatientListParams {
  isSuperAdmin: boolean;
  isClinicAdmin: boolean;
  userClinicId: string;
  onUnauthorized: () => void;
}

export const usePatientList = ({
  isSuperAdmin,
  isClinicAdmin,
  userClinicId,
  onUnauthorized,
}: UsePatientListParams) => {
  const [searchParams] = useSearchParams();
  const dashboardClinicId = String(searchParams.get("clinic_id") || "").trim();
  const dashboardStatus = String(searchParams.get("status") || "all")
    .trim()
    .toLowerCase();
  const [patients, setPatients] = useState<ApiPatient[]>([]);
  const [clinics, setClinics] = useState<ClinicOption[]>([]);
  const [selectedClinicId, setSelectedClinicId] = useState(
    () => dashboardClinicId || userClinicId,
  );
  const [loading, setLoading] = useState(false);
  const [patientsAccessDenied, setPatientsAccessDenied] = useState(false);
  const [statusCounts, setStatusCounts] = useState({
    total: 0,
    active: 0,
    inactive: 0,
    today: 0,
    thisWeek: 0,
  });
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedGender, setSelectedGender] = useState("all");
  const [selectedBloodGroup, setSelectedBloodGroup] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState(
    dashboardStatus === "active"
      ? "Active"
      : dashboardStatus === "inactive"
        ? "Inactive"
        : "all",
  );
  const [dateRange, setDateRange] = useState<DateRange | undefined>();
  const [columnVisibility, setColumnVisibility] =
    useState<PatientColumnVisibility>(DEFAULT_PATIENT_COLUMN_VISIBILITY);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalItems: 0,
    limit: DEFAULT_PAGE_SIZE,
  });

  const toggleColumn = (column: keyof PatientColumnVisibility) => {
    setColumnVisibility((prev) => ({ ...prev, [column]: !prev[column] }));
  };
  const handlePageChange = (page: number) => {
    if (page < 1 || page > pagination.totalPages) return;
    setPagination((prev) => ({ ...prev, currentPage: page }));
  };
  const handleLimitChange = (limit: number) => {
    setPagination((prev) => ({ ...prev, limit, currentPage: 1 }));
  };

  const fetchPatients = useCallback(async () => {
    setLoading(true);
    try {
      setPatientsAccessDenied(false);
      if (!sessionStorage.getItem("token")) {
        toast.error("Authentication required");
        return;
      }
      if ((isSuperAdmin || isClinicAdmin) && !selectedClinicId) {
        // Do not make an unscoped request while the clinic selector is still
        // being initialized.
        return;
      }
      const params = new URLSearchParams({
        page: String(pagination.currentPage),
        limit: String(pagination.limit),
      });
      const clinicId = isSuperAdmin || isClinicAdmin ? selectedClinicId : userClinicId;
      if (clinicId && clinicId !== "all") params.append("clinic_id", clinicId);
      if (selectedStatus !== "all")
        params.append(
          "is_active",
          selectedStatus.trim().toLowerCase() === "active" ? "1" : "0",
        );
      if (selectedBloodGroup !== "all") params.append("blood_group", selectedBloodGroup);
      if (debouncedSearch) params.append("search", debouncedSearch);

      const response = await patientService.listPatients(params.toString());
      if (!response.ok) {
        if (response.status === 401) return onUnauthorized();
        if (response.status === 403) {
          setPatients([]);
          setPatientsAccessDenied(true);
          return;
        }
        throw new Error(`HTTP Error: ${response.status}`);
      }
      const result: PatientApiResponse = await response.json();
      if (!result.success) {
        toast.error(result.message || "Failed to load patients");
        return;
      }
      const hasPagedData =
        result.data &&
        typeof result.data === "object" &&
        !Array.isArray(result.data) &&
        "data" in result.data;
      const paged = result.data as PaginatedPatientData;
      const rows = hasPagedData ? paged.data : (result.data as ApiPatient[]);
      const total = hasPagedData ? paged.total : rows.length;
      const limit = hasPagedData ? paged.limit : pagination.limit;
      setPatients(rows);
      const fallbackActive = rows.filter(
        (patient) => Number(patient.is_active) === 1,
      ).length;
      setStatusCounts({
        total: Number(paged?.stats?.total_patients ?? total),
        active: Number(paged?.stats?.active_patients ?? fallbackActive),
        inactive: Number(
          paged?.stats?.inactive_patients ?? rows.length - fallbackActive,
        ),
        today: Number(paged?.stats?.today_visits ?? 0),
        thisWeek: Number(paged?.stats?.new_this_week ?? 0),
      });
      setPagination((prev) => ({
        ...prev,
        totalItems: total,
        totalPages: Math.ceil(total / limit),
        currentPage: hasPagedData ? paged.page : pagination.currentPage,
        limit,
      }));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to load patients");
    } finally {
      setLoading(false);
    }
  }, [
    pagination.currentPage,
    pagination.limit,
    selectedClinicId,
    selectedStatus,
    selectedBloodGroup,
    debouncedSearch,
    isSuperAdmin,
    isClinicAdmin,
    userClinicId,
    onUnauthorized,
  ]);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(searchQuery.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);
  useEffect(() => {
    setPagination((prev) =>
      prev.currentPage === 1 ? prev : { ...prev, currentPage: 1 },
    );
  }, [debouncedSearch]);
  useEffect(() => {
    setPagination((prev) => ({ ...prev, currentPage: 1 }));
  }, [selectedStatus, selectedBloodGroup, selectedClinicId]);
  useEffect(() => {
    void fetchPatients();
  }, [fetchPatients]);
  useEffect(() => {
    if (!sessionStorage.getItem("token")) return;
    const fetchClinics = async () => {
      try {
        if (!isSuperAdmin && !isClinicAdmin) {
          if (userClinicId) setSelectedClinicId(userClinicId);
          return;
        }
        let rows: any[] = [];
        if (isClinicAdmin) {
          rows = await fetchMyClinics();
        } else {
          const response = await patientService.listClinics(true);
          const result = await response.json();
          if (!response.ok) {
            if (response.status === 401) return onUnauthorized();
            throw new Error(result?.message || "Failed to load clinics");
          }
          rows = Array.isArray(result?.clinics)
            ? result.clinics
            : Array.isArray(result?.data)
              ? result.data
              : Array.isArray(result?.data?.rows)
                ? result.data.rows
                : [];
        }
        const mapped = rows
          .map((clinic) => ({ id: String(clinic.id ?? ""), name: String(clinic.name ?? "Unnamed Clinic") }))
          .filter((clinic) => clinic.id);
        setClinics(mapped);
        setSelectedClinicId((current) =>
          !current || current === "all"
            ? userClinicId || mapped[0]?.id || ""
            : current,
        );
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Failed to load clinics");
      }
    };
    void fetchClinics();
  }, [isSuperAdmin, isClinicAdmin, userClinicId, onUnauthorized]);
  useEffect(() => {
    if (!isSuperAdmin || !userClinicId) return;
    setSelectedClinicId((prev) => (prev === userClinicId ? prev : userClinicId));
    setPagination((prev) => ({ ...prev, currentPage: 1 }));
  }, [isSuperAdmin, userClinicId]);

  const filteredPatients = useMemo(
    () =>
      patients
        .filter((patient) => {
          const matchesGender =
            selectedGender === "all" ||
            (patient.gender || "").toLowerCase() === selectedGender.toLowerCase();
          const matchesBloodGroup =
            selectedBloodGroup === "all" ||
            String(patient.blood_group || "").trim().toLowerCase() ===
              selectedBloodGroup.trim().toLowerCase();
          if (!dateRange?.from) return matchesGender && matchesBloodGroup;
          const createdAt = new Date(patient.created_at);
          if (Number.isNaN(createdAt.getTime())) return false;
          const matchesDate = dateRange.to
            ? createdAt >= dateRange.from && createdAt <= dateRange.to
            : createdAt >= dateRange.from;
          return matchesGender && matchesBloodGroup && matchesDate;
        })
        .map(transformPatient),
    [patients, selectedGender, selectedBloodGroup, dateRange],
  );

  const clearFilters = () => {
    setSearchQuery("");
    setSelectedGender("all");
    setSelectedBloodGroup("all");
    setSelectedStatus("all");
    setDateRange(undefined);
    setPagination((prev) => ({ ...prev, currentPage: 1 }));
  };

  return {
    patients,
    clinics,
    selectedClinicId,
    setSelectedClinicId,
    loading,
    patientsAccessDenied,
    statusCounts,
    searchQuery,
    setSearchQuery,
    selectedGender,
    setSelectedGender,
    selectedBloodGroup,
    setSelectedBloodGroup,
    selectedStatus,
    setSelectedStatus,
    dateRange,
    setDateRange,
    columnVisibility,
    pagination,
    setPagination,
    toggleColumn,
    handlePageChange,
    handleLimitChange,
    fetchPatients,
    filteredPatients,
    clearFilters,
  };
};
