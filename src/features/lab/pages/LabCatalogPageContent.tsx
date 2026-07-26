import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { TestTube } from "lucide-react";
import { toast } from "sonner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useObjectPermission } from "@/features/permissions/useObjectPermission";
import { LabCatalogPanel } from "@/features/lab/components/LabCatalogPanel";
import {
  createLabCatalogItem,
  fetchLabCatalog,
  fetchMasterLabTests,
  mapMasterLabTestToClinic,
  type LabCatalogPayload,
  type LabCatalogRecord,
  type LabCatalogMappingPayload,
  type MasterLabTestRecord,
  uploadLabCatalogExcel,
  updateLabCatalogItem,
} from "@/features/lab/services/labApi";
import {
  extractClinicRows,
  normalizeClinicOptions,
  parseStoredJson,
} from "@/features/lab/tests/helpers";
import { API_ROOT } from "@/config/api";
import { DEFAULT_PAGE_SIZE } from "@/config/pagination";
import { validateMedicineExcelFile } from "@/validation";

type InventoryFormState = {
  test_name: string;
  test_code: string;
  description: string;
  price: string;
  discount_price: string;
  home_collection_available: string;
  is_available: string;
  status: string;
};

type MasterMappingFormState = {
  price: string;
  discount_price: string;
  home_collection_available: string;
  is_available: string;
};

const defaultInventoryForm: InventoryFormState = {
  test_name: "",
  test_code: "",
  description: "",
  price: "",
  discount_price: "",
  home_collection_available: "0",
  is_available: "1",
  status: "1",
};

const defaultMasterMappingForm: MasterMappingFormState = {
  price: "",
  discount_price: "",
  home_collection_available: "0",
  is_available: "1",
};

export default function LabCatalogPageContent() {
  const labPermission = useObjectPermission("Lab Tests");
  const [loading, setLoading] = useState(false);
  const [masterLoading, setMasterLoading] = useState(false);
  const [selectedClinicId, setSelectedClinicId] = useState("");
  const [clinicOptions, setClinicOptions] = useState<Array<{ id: string; name: string }>>([]);
  const [catalogItems, setCatalogItems] = useState<LabCatalogRecord[]>([]);
  const [masterTests, setMasterTests] = useState<MasterLabTestRecord[]>([]);
  const [catalogSearch, setCatalogSearch] = useState("");
  const [masterSearch, setMasterSearch] = useState("");
  const [masterMappedFilter, setMasterMappedFilter] = useState<"all" | "mapped" | "unmapped">("all");
  const [catalogPagination, setCatalogPagination] = useState({
    currentPage: 1,
    totalItems: 0,
    totalPages: 1,
    limit: DEFAULT_PAGE_SIZE,
  });
  const [masterPagination, setMasterPagination] = useState({
    currentPage: 1,
    totalItems: 0,
    totalPages: 1,
    limit: DEFAULT_PAGE_SIZE,
  });
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [isImportCatalogDialogOpen, setIsImportCatalogDialogOpen] = useState(false);
  const [isInventoryDialogOpen, setIsInventoryDialogOpen] = useState(false);
  const [isMasterDialogOpen, setIsMasterDialogOpen] = useState(false);
  const [isMasterMappingDialogOpen, setIsMasterMappingDialogOpen] = useState(false);
  const [catalogExcelFile, setCatalogExcelFile] = useState<File | null>(null);
  const catalogExcelInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedCatalogItem, setSelectedCatalogItem] = useState<LabCatalogRecord | null>(null);
  const [selectedMasterTest, setSelectedMasterTest] = useState<MasterLabTestRecord | null>(null);
  const [inventoryMode, setInventoryMode] = useState<"add" | "edit">("add");
  const [inventoryForm, setInventoryForm] = useState<InventoryFormState>(defaultInventoryForm);
  const [masterMappingForm, setMasterMappingForm] = useState<MasterMappingFormState>(defaultMasterMappingForm);
  const [visibleColumns, setVisibleColumns] = useState<Set<string>>(
    () =>
      new Set([
        "test_name",
        "test_code",
        "price",
        "discount_price",
        "home_collection_available",
        "is_available",
        "status",
        "description",
        "actions",
      ]),
  );

  const labCatalogImportColumns = [
    "test_name",
    "test_code",
    "description",
    "price",
    "discount_price",
    "home_collection_available",
    "is_available",
    "status",
  ] as const;

  const showSafeErrorToast = (error: unknown, fallbackMessage: string) => {
    const message = error instanceof Error ? error.message : fallbackMessage;
    toast.error(message || fallbackMessage);
  };

  const resetCatalogImportForm = useCallback(() => {
    setCatalogExcelFile(null);
    if (catalogExcelInputRef.current) {
      catalogExcelInputRef.current.value = "";
    }
  }, []);

  const resetInventoryForm = useCallback(() => {
    setSelectedCatalogItem(null);
    setInventoryMode("add");
    setInventoryForm(defaultInventoryForm);
  }, []);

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

    const applyClinicOptions = (options: Array<{ id: string; name: string }>) => {
      if (!mounted) return;
      setClinicOptions(options);
      setSelectedClinicId((current) => {
        const currentStillAvailable = options.some((clinic) => clinic.id === current);
        return current && currentStillAvailable
          ? current
          : options.find((clinic) => clinic.id === fallbackClinicId)?.id ||
              fallbackClinicId ||
              options[0]?.id ||
              "";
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

      const endpoints = [`${API_ROOT}/clinics/my-clinics`, `${API_ROOT}/clinics`];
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
        } catch {
          // noop
        }
      }
    };

    void loadClinicOptions();

    return () => {
      mounted = false;
    };
  }, []);

  const selectedClinicName = useMemo(() => {
    return (
      clinicOptions.find((clinic) => clinic.id === selectedClinicId)?.name ||
      currentUser?.clinic_name ||
      "Selected Clinic"
    );
  }, [clinicOptions, currentUser, selectedClinicId]);

  const catalogStats = useMemo(() => {
    const availableCount = catalogItems.filter((item) => item.is_available).length;
    const homeCollectionCount = catalogItems.filter(
      (item) => item.home_collection_available,
    ).length;
    const discountedCount = catalogItems.filter(
      (item) => Number(item.discount_price || 0) > 0,
    ).length;

    return {
      mapped: catalogPagination.totalItems,
      available: availableCount,
      homeCollection: homeCollectionCount,
      discounted: discountedCount,
    };
  }, [catalogItems, catalogPagination.totalItems]);

  const loadCatalog = useCallback(async (forceRefresh = false) => {
    if (!selectedClinicId) {
      setCatalogItems([]);
      setCatalogPagination((prev) => ({
        ...prev,
        currentPage: 1,
        totalItems: 0,
        totalPages: 1,
      }));
      return;
    }

    setLoading(true);
    try {
      const catalogRes = await fetchLabCatalog(selectedClinicId, {
        limit: catalogPagination.limit,
        page: catalogPagination.currentPage,
        search: catalogSearch.trim() || undefined,
        forceRefresh,
      });
      setCatalogItems(catalogRes.data || []);
      setCatalogPagination((prev) => ({
        ...prev,
        totalItems: catalogRes.total || 0,
        totalPages: Math.max(1, Math.ceil((catalogRes.total || 0) / (catalogRes.limit || prev.limit))),
        limit: catalogRes.limit || prev.limit,
      }));
    } catch (error) {
      showSafeErrorToast(error, "Failed to load lab inventory");
    } finally {
      setLoading(false);
    }
  }, [catalogPagination.currentPage, catalogPagination.limit, catalogSearch, selectedClinicId]);

  const loadMasterTests = useCallback(async (forceRefresh = false) => {
    if (!selectedClinicId) {
      setMasterTests([]);
      setMasterPagination((prev) => ({
        ...prev,
        currentPage: 1,
        totalItems: 0,
        totalPages: 1,
      }));
      return;
    }

    setMasterLoading(true);
    try {
      const masterRes = await fetchMasterLabTests(selectedClinicId, {
        limit: masterPagination.limit,
        page: masterPagination.currentPage,
        search: masterSearch.trim() || undefined,
        mapped: masterMappedFilter,
        forceRefresh,
      });
      setMasterTests(masterRes.data || []);
      setMasterPagination((prev) => ({
        ...prev,
        totalItems: masterRes.total || 0,
        totalPages: Math.max(1, Math.ceil((masterRes.total || 0) / (masterRes.limit || prev.limit))),
        limit: masterRes.limit || prev.limit,
      }));
    } catch (error) {
      showSafeErrorToast(error, "Failed to load master lab tests");
    } finally {
      setMasterLoading(false);
    }
  }, [
    masterMappedFilter,
    masterPagination.currentPage,
    masterPagination.limit,
    masterSearch,
    selectedClinicId,
  ]);

  useEffect(() => {
    if (labPermission.canView) {
      void loadCatalog();
    }
  }, [labPermission.canView, loadCatalog]);

  useEffect(() => {
    if (labPermission.canView && isMasterDialogOpen) {
      void loadMasterTests();
    }
  }, [isMasterDialogOpen, labPermission.canView, loadMasterTests]);

  useEffect(() => {
    setCatalogPagination((prev) => ({ ...prev, currentPage: 1 }));
  }, [catalogSearch, selectedClinicId]);

  useEffect(() => {
    setMasterPagination((prev) => ({ ...prev, currentPage: 1 }));
  }, [masterSearch, masterMappedFilter, selectedClinicId]);

  const handleCatalogExcelFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      setCatalogExcelFile(null);
      return;
    }

    const error = validateMedicineExcelFile(file);
    if (error) {
      toast.error(error);
      event.target.value = "";
      setCatalogExcelFile(null);
      return;
    }

    setCatalogExcelFile(file);
  };

  const handleCatalogExcelUpload = async () => {
    if (!selectedClinicId || !catalogExcelFile) {
      toast.error("Please select a clinic and choose an Excel file");
      return;
    }

    const error = validateMedicineExcelFile(catalogExcelFile);
    if (error) {
      toast.error(error);
      return;
    }

    setLoading(true);
    try {
      const response = await uploadLabCatalogExcel({
        clinicId: selectedClinicId,
        file: catalogExcelFile,
      });
      toast.success(
        response.message ||
          `Imported ${response.data.inserted} lab tests successfully`,
      );
      setIsImportCatalogDialogOpen(false);
      resetCatalogImportForm();
      await loadCatalog();
    } catch (error) {
      showSafeErrorToast(error, "Failed to import lab inventory");
    } finally {
      setLoading(false);
    }
  };

  const handleInventoryFieldChange = (
    field: keyof InventoryFormState,
    value: string,
  ) => {
    setInventoryForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleMasterMappingFieldChange = (
    field: keyof MasterMappingFormState,
    value: string,
  ) => {
    setMasterMappingForm((prev) => ({ ...prev, [field]: value }));
  };

  const buildInventoryPayload = (): LabCatalogPayload => ({
    clinic_id: Number(selectedClinicId),
    test_name: inventoryForm.test_name.trim(),
    test_code: inventoryForm.test_code.trim() || null,
    description: inventoryForm.description.trim() || null,
    price: Number(inventoryForm.price || 0),
    discount_price: Number(inventoryForm.discount_price || 0),
    home_collection_available: Number(inventoryForm.home_collection_available || 0),
    is_available: Number(inventoryForm.is_available || 0),
    status: Number(inventoryForm.status || 0),
  });

  const buildMasterMappingPayload = (): LabCatalogMappingPayload | null => {
    if (!selectedMasterTest) return null;
    return {
      clinic_id: Number(selectedClinicId),
      lab_test_id: selectedMasterTest.id,
      price: Number(masterMappingForm.price || 0),
      discount_price: Number(masterMappingForm.discount_price || 0),
      home_collection_available: Number(masterMappingForm.home_collection_available || 0),
      is_available: Number(masterMappingForm.is_available || 0),
    };
  };

  const handleSaveInventory = async () => {
    if (!selectedClinicId) {
      toast.error("Please select a clinic");
      return;
    }

    if (!inventoryForm.test_name.trim()) {
      toast.error("Test name is required");
      return;
    }

    if (!inventoryForm.price || Number(inventoryForm.price) < 0) {
      toast.error("Valid price is required");
      return;
    }

    setLoading(true);
    try {
      const payload = buildInventoryPayload();
      if (inventoryMode === "edit" && selectedCatalogItem) {
        await updateLabCatalogItem(selectedCatalogItem.id, payload);
        toast.success("Lab inventory item updated");
      } else {
        await createLabCatalogItem(payload);
        toast.success("Custom lab test added to clinic inventory");
      }
      setIsInventoryDialogOpen(false);
      resetInventoryForm();
      await loadCatalog();
      if (isMasterDialogOpen) {
        await loadMasterTests();
      }
    } catch (error) {
      showSafeErrorToast(error, "Failed to save lab inventory item");
    } finally {
      setLoading(false);
    }
  };

  const handleSaveMasterMapping = async () => {
    if (!selectedClinicId) {
      toast.error("Please select a clinic");
      return;
    }
    if (!selectedMasterTest) {
      toast.error("Select a master lab test first");
      return;
    }
    if (!masterMappingForm.price || Number(masterMappingForm.price) < 0) {
      toast.error("Valid Test Price is required");
      return;
    }

    const payload = buildMasterMappingPayload();
    if (!payload) return;

    setLoading(true);
    try {
      const response = await mapMasterLabTestToClinic(payload);
      toast.success(
        response.action === "created"
          ? "Master test mapped to clinic"
          : "Clinic mapping updated",
      );
      await Promise.all([loadCatalog(true), loadMasterTests(true)]);
      const mappedItem = response.item;
      setSelectedMasterTest((current) =>
        current && current.id === mappedItem.lab_test_id
          ? {
              ...current,
              clinic_map_id: mappedItem.id,
              clinic_price: mappedItem.price,
              clinic_discount_price: mappedItem.discount_price,
              clinic_home_collection_available: mappedItem.home_collection_available,
              clinic_is_available: mappedItem.is_available,
              is_mapped_for_clinic: 1,
            }
          : current,
      );
      setIsMasterMappingDialogOpen(false);
      setSelectedMasterTest(null);
    } catch (error) {
      showSafeErrorToast(error, "Failed to map master lab test");
    } finally {
      setLoading(false);
    }
  };

  const handleOpenAdd = (initialTestName = "") => {
    resetInventoryForm();
    if (initialTestName.trim()) {
      setInventoryForm((prev) => ({ ...prev, test_name: initialTestName.trim() }));
    }
    setInventoryMode("add");
    setIsInventoryDialogOpen(true);
  };

  const handleEditItem = (item: LabCatalogRecord) => {
    setSelectedCatalogItem(item);
    setInventoryMode("edit");
    setInventoryForm({
      test_name: item.test_name || "",
      test_code: item.test_code || "",
      description: item.description || "",
      price: String(item.price ?? ""),
      discount_price: String(item.discount_price ?? ""),
      home_collection_available: String(item.home_collection_available ? 1 : 0),
      is_available: String(item.is_available ? 1 : 0),
      status: String(item.master_status ? 1 : 0),
    });
    setIsInventoryDialogOpen(true);
  };

  const handleSelectMasterTest = (item: MasterLabTestRecord) => {
    setSelectedMasterTest(item);
    setMasterMappingForm({
      price: item.clinic_price != null ? String(item.clinic_price) : "",
      discount_price:
        item.clinic_discount_price != null ? String(item.clinic_discount_price) : "",
      home_collection_available: String(item.clinic_home_collection_available ? 1 : 0),
      is_available: String(item.clinic_is_available === 0 ? 0 : 1),
    });
    setIsMasterMappingDialogOpen(true);
  };

  const toggleColumn = (key: string) => {
    setVisibleColumns((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <h1 className="flex items-center gap-2 text-xl font-bold sm:text-2xl">
              <TestTube className="h-6 w-6" />
              Lab Inventory
            </h1>
            <p className="text-sm text-muted-foreground">
              Search master tests, set Test Price, and manage lab availability for{" "}
              {selectedClinicName}
            </p>
          </div>

          {clinicOptions.length > 0 ? (
            <Select value={selectedClinicId} onValueChange={setSelectedClinicId}>
              <SelectTrigger className="clinic-select-trigger w-full sm:w-auto">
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
          ) : null}
        </div>

        <LabCatalogPanel
          canAdd={labPermission.canAdd}
          canEdit={labPermission.canEdit}
          canView={labPermission.canView}
          catalogItems={catalogItems}
          catalogPagination={catalogPagination}
          catalogSearch={catalogSearch}
          catalogStats={catalogStats}
          excelInputRef={catalogExcelInputRef}
          importColumns={labCatalogImportColumns}
          importDialogOpen={isImportCatalogDialogOpen}
          inventoryDialogOpen={isInventoryDialogOpen}
          inventoryForm={inventoryForm}
          inventoryMode={inventoryMode}
          loading={loading}
          masterDialogOpen={isMasterDialogOpen}
          masterLoading={masterLoading}
          masterMappedFilter={masterMappedFilter}
          masterPagination={masterPagination}
          masterSearch={masterSearch}
          masterTests={masterTests}
          onCatalogSearchChange={setCatalogSearch}
          onEditItem={handleEditItem}
          onFieldChange={handleInventoryFieldChange}
          onFileChange={handleCatalogExcelFileChange}
          onImportDialogChange={(open) => {
            setIsImportCatalogDialogOpen(open);
            if (!open) resetCatalogImportForm();
          }}
          onInventoryDialogChange={(open) => {
            setIsInventoryDialogOpen(open);
            if (!open) resetInventoryForm();
          }}
          onLimitChange={(limit) =>
            setCatalogPagination((prev) => ({
              ...prev,
              limit,
              currentPage: 1,
            }))
          }
          onMasterDialogChange={(open) => {
            setIsMasterDialogOpen(open);
          }}
          onMasterMappingDialogChange={(open) => {
            setIsMasterMappingDialogOpen(open);
            if (!open) {
              setSelectedMasterTest(null);
            }
          }}
          onMasterFilterChange={setMasterMappedFilter}
          onMasterLimitChange={(limit) =>
            setMasterPagination((prev) => ({
              ...prev,
              limit,
              currentPage: 1,
            }))
          }
          onMasterPageChange={(page) =>
            setMasterPagination((prev) => ({
              ...prev,
              currentPage: Math.max(1, Math.min(page, prev.totalPages)),
            }))
          }
          onMasterSearchChange={setMasterSearch}
          onMasterSelect={handleSelectMasterTest}
          onMasterFormChange={handleMasterMappingFieldChange}
          onOpenAdd={handleOpenAdd}
          onOpenMasterSearch={() => setIsMasterDialogOpen(true)}
          onPageChange={(page) =>
            setCatalogPagination((prev) => ({
              ...prev,
              currentPage: Math.max(1, Math.min(page, prev.totalPages)),
            }))
          }
          onRefresh={() => loadCatalog(true)}
          onRefreshMaster={() => loadMasterTests(true)}
          onSaveInventory={handleSaveInventory}
          onSaveMasterMapping={handleSaveMasterMapping}
          onUpload={handleCatalogExcelUpload}
          selectedClinicName={selectedClinicName}
          selectedExcelFile={catalogExcelFile}
          masterMappingDialogOpen={isMasterMappingDialogOpen}
          selectedMasterTest={selectedMasterTest}
          selectedMasterMappingForm={masterMappingForm}
          toggleColumn={toggleColumn}
          visibleColumns={visibleColumns}
        />
      </div>
    </DashboardLayout>
  );
}
