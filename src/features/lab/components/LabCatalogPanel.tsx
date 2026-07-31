import { useEffect, useState, type ChangeEvent, type RefObject } from "react";
import {
  CheckCircle2,
  Edit,
  FileSpreadsheet,
  IndianRupee,
  Loader2,
  Plus,
  RefreshCcw,
  Search,
  ShieldCheck,
  TestTube2,
  Upload,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { RefreshButton } from "@/components/common/RefreshButton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { BillingColumnSelector } from "@/features/billing/components/BillingColumnSelector";
import { LabInventoryPagination } from "@/features/lab/components/LabInventoryPagination";
import type {
  LabCatalogRecord,
  MasterLabTestRecord,
} from "@/features/lab/services/labApi";
import { MAX_EXCEL_FILE_SIZE_MB } from "@/features/medicines/constants";
import { cn } from "@/lib/utils";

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

type InventoryFormErrors = Partial<Record<"test_name" | "price", string>>;
type MasterMappingFormErrors = Partial<Record<"price", string>>;

type PaginationState = {
  currentPage: number;
  totalItems: number;
  totalPages: number;
  limit: number;
};

type LabCatalogPanelProps = {
  canAdd: boolean;
  canEdit: boolean;
  canView: boolean;
  catalogItems: LabCatalogRecord[];
  catalogPagination: PaginationState;
  catalogSearch: string;
  catalogStats: {
    mapped: number;
    available: number;
    homeCollection: number;
    discounted: number;
  };
  excelInputRef: RefObject<HTMLInputElement | null>;
  importColumns: readonly string[];
  importDialogOpen: boolean;
  inventoryDialogOpen: boolean;
  inventoryForm: InventoryFormState;
  inventoryMode: "add" | "edit";
  loading: boolean;
  masterDialogOpen: boolean;
  masterMappingDialogOpen: boolean;
  masterLoading: boolean;
  masterMappedFilter: "all" | "mapped" | "unmapped";
  masterPagination: PaginationState;
  masterSearch: string;
  masterTests: MasterLabTestRecord[];
  onCatalogSearchChange: (value: string) => void;
  onEditItem: (item: LabCatalogRecord) => void;
  onFieldChange: (field: keyof InventoryFormState, value: string) => void;
  onFileChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onImportDialogChange: (open: boolean) => void;
  onInventoryDialogChange: (open: boolean) => void;
  onLimitChange: (limit: number) => void;
  onMasterDialogChange: (open: boolean) => void;
  onMasterMappingDialogChange: (open: boolean) => void;
  onMasterFilterChange: (value: "all" | "mapped" | "unmapped") => void;
  onMasterFormChange: (field: keyof MasterMappingFormState, value: string) => void;
  onMasterLimitChange: (limit: number) => void;
  onMasterPageChange: (page: number) => void;
  onMasterSearchChange: (value: string) => void;
  onMasterSelect: (item: MasterLabTestRecord) => void;
  onOpenAdd: (initialTestName?: string) => void;
  onOpenMasterSearch: () => void;
  onPageChange: (page: number) => void;
  onRefresh: () => void | Promise<unknown>;
  onRefreshMaster: () => void | Promise<unknown>;
  onSaveInventory: () => void;
  onSaveMasterMapping: () => void;
  onUpload: () => void;
  selectedClinicName: string;
  selectedExcelFile: File | null;
  selectedMasterMappingForm: MasterMappingFormState;
  selectedMasterTest: MasterLabTestRecord | null;
  toggleColumn: (key: string) => void;
  visibleColumns: Set<string>;
};

const inventoryColumns = [
  { key: "test_name", label: "Test Name", defaultVisible: true },
  { key: "test_code", label: "Code", defaultVisible: true },
  { key: "price", label: "Price", defaultVisible: true },
  { key: "discount_price", label: "Discount Price", defaultVisible: true },
  { key: "home_collection_available", label: "Home Collection", defaultVisible: true },
  { key: "is_available", label: "Available", defaultVisible: true },
  { key: "description", label: "Description", defaultVisible: true },
  { key: "actions", label: "Actions", defaultVisible: true },
] as const;

export function LabCatalogPanel({
  canAdd,
  canEdit,
  canView,
  catalogItems,
  catalogPagination,
  catalogSearch,
  catalogStats,
  excelInputRef,
  importColumns,
  importDialogOpen,
  inventoryDialogOpen,
  inventoryForm,
  inventoryMode,
  loading,
  masterDialogOpen,
  masterMappingDialogOpen,
  masterLoading,
  masterMappedFilter,
  masterPagination,
  masterSearch,
  masterTests,
  onCatalogSearchChange,
  onEditItem,
  onFieldChange,
  onFileChange,
  onImportDialogChange,
  onInventoryDialogChange,
  onLimitChange,
  onMasterDialogChange,
  onMasterMappingDialogChange,
  onMasterFilterChange,
  onMasterFormChange,
  onMasterLimitChange,
  onMasterPageChange,
  onMasterSearchChange,
  onMasterSelect,
  onOpenAdd,
  onOpenMasterSearch,
  onPageChange,
  onRefresh,
  onRefreshMaster,
  onSaveInventory,
  onSaveMasterMapping,
  onUpload,
  selectedClinicName,
  selectedExcelFile,
  selectedMasterMappingForm,
  selectedMasterTest,
  toggleColumn,
  visibleColumns,
}: LabCatalogPanelProps) {
  const [inventoryErrors, setInventoryErrors] = useState<InventoryFormErrors>({});
  const [masterMappingErrors, setMasterMappingErrors] = useState<MasterMappingFormErrors>({});

  useEffect(() => {
    if (!inventoryDialogOpen) setInventoryErrors({});
  }, [inventoryDialogOpen]);

  useEffect(() => {
    if (!masterMappingDialogOpen) setMasterMappingErrors({});
  }, [masterMappingDialogOpen]);

  const handleInventoryFieldChange = (field: keyof InventoryFormState, value: string) => {
    onFieldChange(field, value);
    if (field === "test_name" || field === "price") {
      setInventoryErrors((current) => ({ ...current, [field]: undefined }));
    }
  };

  const handleSaveInventory = () => {
    const nextErrors: InventoryFormErrors = {};
    if (!inventoryForm.test_name.trim()) nextErrors.test_name = "Test name is required";

    const price = Number(inventoryForm.price);
    if (!inventoryForm.price.trim()) {
      nextErrors.price = "Price is required";
    } else if (!Number.isFinite(price) || price < 0) {
      nextErrors.price = "Enter a valid price";
    }

    setInventoryErrors(nextErrors);
    if (Object.keys(nextErrors).length === 0) onSaveInventory();
  };

  const handleMasterMappingFieldChange = (field: keyof MasterMappingFormState, value: string) => {
    onMasterFormChange(field, value);
    if (field === "price") {
      setMasterMappingErrors((current) => ({ ...current, price: undefined }));
    }
  };

  const handleSaveMasterMapping = () => {
    const nextErrors: MasterMappingFormErrors = {};
    const price = Number(selectedMasterMappingForm.price);
    if (!selectedMasterMappingForm.price.trim()) {
      nextErrors.price = "Test Price is required";
    } else if (!Number.isFinite(price) || price < 0) {
      nextErrors.price = "Enter a valid Test Price";
    }

    setMasterMappingErrors(nextErrors);
    if (Object.keys(nextErrors).length === 0) onSaveMasterMapping();
  };

  if (!canView) {
    return (
      <Card>
        <CardContent className="p-6 text-center text-sm text-muted-foreground">
          You do not have read permission to view lab inventory.
        </CardContent>
      </Card>
    );
  }

  const statCards = [
    {
      label: "Mapped Tests",
      value: catalogStats.mapped,
      icon: TestTube2,
    },
    {
      label: "Available Today",
      value: catalogStats.available,
      icon: CheckCircle2,
    },
    {
      label: "Home Collection",
      value: catalogStats.homeCollection,
      icon: ShieldCheck,
    },
    {
      label: "Discounted",
      value: catalogStats.discounted,
      icon: IndianRupee,
    },
  ];

  return (
    <>
      <div className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
        {statCards.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label}>
              <CardContent className="flex items-center justify-between gap-2 p-3 sm:p-5">
                <div>
                  <p className="text-xs text-muted-foreground sm:text-sm">{stat.label}</p>
                  <p className="mt-1 text-xl font-semibold sm:text-2xl">{stat.value}</p>
                </div>
                <div className="hidden rounded-full bg-primary/10 p-3 text-primary min-[390px]:block">
                  <Icon className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card>
        <CardHeader className="gap-4 p-4 pb-3 sm:p-6 sm:pb-3">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <div>
              <CardTitle>Clinic Lab Inventory</CardTitle>
              <p className="mt-1 text-sm text-muted-foreground">
                Search the master catalog, map tests to {selectedClinicName}, and maintain clinic pricing.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 sm:items-start">
              <RefreshButton onRefresh={onRefresh} loading={loading} />
              {canAdd ? (
                <Button className="w-full sm:w-auto" onClick={onOpenMasterSearch}>
                  <Search className="mr-2 h-4 w-4" />
                  Add From Master
                </Button>
              ) : null}
            </div>
          </div>

          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative w-full lg:max-w-sm">
              <Input
                placeholder="Search clinic-mapped tests by name, code, price..."
                value={catalogSearch}
                onChange={(event) => onCatalogSearchChange(event.target.value)}
                className="pr-10"
              />
              {catalogSearch ? (
                <button
                  type="button"
                  onClick={() => onCatalogSearchChange("")}
                  aria-label="Clear search"
                  title="Clear search"
                  className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <X className="h-4 w-4" />
                </button>
              ) : null}
            </div>
            <BillingColumnSelector
              columns={[...inventoryColumns]}
              visibleColumns={visibleColumns}
              toggleColumn={toggleColumn}
            />
          </div>
        </CardHeader>

        <CardContent className="px-3 pb-4 sm:px-6 sm:pb-6">
          <div className="space-y-3 md:hidden">
            {catalogItems.length > 0 ? (
              catalogItems.map((item) => (
                <div key={item.id} className="rounded-xl border bg-background p-4 shadow-sm">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      {visibleColumns.has("test_name") ? <p className="break-words font-semibold text-foreground">{item.test_name}</p> : null}
                      {visibleColumns.has("test_code") ? <p className="mt-1 text-xs text-muted-foreground">{item.test_code || "No code"}</p> : null}
                    </div>
                    {visibleColumns.has("is_available") ? <Badge variant={item.is_available ? "default" : "secondary"}>
                      {item.is_available ? "Active" : "Inactive"}
                    </Badge> : null}
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                    {visibleColumns.has("price") ? <div>
                      <p className="text-xs text-muted-foreground">Test Price</p>
                      <p className="mt-1 font-medium">₹{Number(item.price || 0).toFixed(2)}</p>
                    </div> : null}
                    {visibleColumns.has("discount_price") ? <div>
                      <p className="text-xs text-muted-foreground">Discount Price</p>
                      <p className="mt-1 font-medium">₹{Number(item.discount_price || 0).toFixed(2)}</p>
                    </div> : null}
                  </div>
                  {visibleColumns.has("home_collection_available") ? <div className="mt-3 flex flex-wrap items-center gap-2">
                    <Badge variant={item.home_collection_available ? "default" : "outline"}>
                      Home collection: {item.home_collection_available ? "Yes" : "No"}
                    </Badge>
                  </div> : null}
                  {visibleColumns.has("description") ? <p className="mt-3 break-words text-sm leading-6 text-muted-foreground">{item.description || "-"}</p> : null}
                  {visibleColumns.has("actions") && canEdit ? (
                    <Button variant="outline" size="sm" className="mt-4 w-full" onClick={() => onEditItem(item)}>
                      <Edit className="mr-2 h-4 w-4" /> Edit test
                    </Button>
                  ) : null}
                </div>
              ))
            ) : (
              <div className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
                No clinic lab mappings found yet. Use “Add From Master” to map tests.
              </div>
            )}
          </div>

          <div className="hidden overflow-x-auto rounded-lg border md:block">
            <Table className="min-w-[960px]">
              <TableHeader>
                <TableRow className="bg-muted/50">
                  {visibleColumns.has("test_name") ? <TableHead>Test Name</TableHead> : null}
                  {visibleColumns.has("test_code") ? <TableHead>Code</TableHead> : null}
                  {visibleColumns.has("price") ? <TableHead>Test Price</TableHead> : null}
                  {visibleColumns.has("discount_price") ? <TableHead>Discount price</TableHead> : null}
                  {visibleColumns.has("home_collection_available") ? <TableHead>Home Collection</TableHead> : null}
                  {visibleColumns.has("is_available") ? <TableHead>Availability</TableHead> : null}
                  {visibleColumns.has("description") ? <TableHead>Description</TableHead> : null}
                  {visibleColumns.has("actions") ? <TableHead className="text-right">Actions</TableHead> : null}
                </TableRow>
              </TableHeader>
              <TableBody>
                {catalogItems.length > 0 ? (
                  catalogItems.map((item) => (
                    <TableRow key={item.id}>
                      {visibleColumns.has("test_name") ? (
                        <TableCell className="font-medium">{item.test_name}</TableCell>
                      ) : null}
                      {visibleColumns.has("test_code") ? (
                        <TableCell>{item.test_code || "-"}</TableCell>
                      ) : null}
                      {visibleColumns.has("price") ? (
                        <TableCell>₹{Number(item.price || 0).toFixed(2)}</TableCell>
                      ) : null}
                      {visibleColumns.has("discount_price") ? (
                        <TableCell>₹{Number(item.discount_price || 0).toFixed(2)}</TableCell>
                      ) : null}
                      {visibleColumns.has("home_collection_available") ? (
                        <TableCell>
                          <Badge variant={item.home_collection_available ? "default" : "outline"}>
                            {item.home_collection_available ? "Available" : "No"}
                          </Badge>
                        </TableCell>
                      ) : null}
                      {visibleColumns.has("is_available") ? (
                        <TableCell>
                          <Badge variant={item.is_available ? "default" : "secondary"}>
                            {item.is_available ? "Active" : "Inactive"}
                          </Badge>
                        </TableCell>
                      ) : null}
                      {visibleColumns.has("description") ? (
                        <TableCell className="min-w-[280px] max-w-[420px] whitespace-normal break-words">
                          {item.description || "-"}
                        </TableCell>
                      ) : null}
                      {visibleColumns.has("actions") ? (
                        <TableCell className="text-right">
                          {canEdit ? (
                            <Button variant="ghost" size="sm" onClick={() => onEditItem(item)}>
                              <Edit className="mr-2 h-4 w-4" />
                              Edit
                            </Button>
                          ) : (
                            "-"
                          )}
                        </TableCell>
                      ) : null}
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={visibleColumns.size || 1} className="py-8 text-center text-muted-foreground">
                      No clinic lab mappings found yet. Use “Add From Master” to map tests.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>

          <LabInventoryPagination
            pagination={catalogPagination}
            onLimitChange={onLimitChange}
            onPageChange={onPageChange}
          />
        </CardContent>
      </Card>

      <Dialog
        open={masterDialogOpen}
        onOpenChange={(open) => {
          if (!open && masterMappingDialogOpen) return;
          onMasterDialogChange(open);
        }}
      >
        <DialogContent
          className="flex max-h-[96dvh] !w-[calc(100vw-3rem)] max-w-6xl flex-col gap-0 overflow-hidden rounded-2xl border-0 p-0 shadow-2xl sm:max-h-[92dvh]"
          onInteractOutside={(event) => {
            if (masterMappingDialogOpen) event.preventDefault();
          }}
          onEscapeKeyDown={(event) => {
            if (masterMappingDialogOpen) event.preventDefault();
          }}
        >
          <DialogHeader className="shrink-0 border-b bg-gradient-to-r from-teal-50 via-white to-cyan-50 px-4 py-4 pr-11 sm:px-7 sm:py-5 sm:pr-12">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-600 text-white shadow-sm shadow-teal-200 sm:h-11 sm:w-11">
                  <TestTube2 className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <DialogTitle className="text-lg text-slate-900 sm:text-2xl">Add clinic lab tests</DialogTitle>
                  <DialogDescription className="mt-1 text-sm text-slate-600">
                    Map a master test to {selectedClinicName}, or create a clinic-only custom test.
                  </DialogDescription>
                </div>
              </div>
              {canAdd ? (
                <Button
                  type="button"
                  variant="outline"
                  className="w-full shrink-0 border-teal-200 bg-white text-teal-700 hover:bg-teal-50 sm:w-auto"
                  onClick={() => {
                    onMasterDialogChange(false);
                    onOpenAdd(masterSearch);
                  }}
                >
                  <Plus className="mr-2 h-4 w-4" /> Create custom test
                </Button>
              ) : null}
            </div>
          </DialogHeader>

          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto bg-slate-50/70 p-3 sm:p-6">
            <section className="rounded-xl border bg-white p-3 shadow-sm sm:rounded-2xl sm:p-4">
            <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_190px_auto]">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  placeholder="Search by test name, code or description"
                  value={masterSearch}
                  onChange={(event) => onMasterSearchChange(event.target.value)}
                  className="h-11 pl-10 pr-10"
                />
                {masterSearch ? (
                  <button type="button" aria-label="Clear master test search" onClick={() => onMasterSearchChange("")} className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700">
                    <X className="h-4 w-4" />
                  </button>
                ) : null}
              </div>
              <Select value={masterMappedFilter} onValueChange={(value: "all" | "mapped" | "unmapped") => onMasterFilterChange(value)}>
                <SelectTrigger className="h-11 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All master tests</SelectItem>
                  <SelectItem value="unmapped">Ready to map</SelectItem>
                  <SelectItem value="mapped">Already mapped</SelectItem>
                </SelectContent>
              </Select>
              <RefreshButton onRefresh={onRefreshMaster} loading={masterLoading} className="h-11" />
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-sm">
              <p className="text-slate-600"><span className="font-semibold text-slate-900">{masterPagination.totalItems}</span> tests found</p>
              <div className="flex flex-wrap gap-2">
                <Badge variant="outline" className="bg-white">{masterTests.filter((item) => !item.is_mapped_for_clinic).length} ready to map</Badge>
                <Badge className="bg-teal-100 text-teal-800 hover:bg-teal-100">{masterTests.filter((item) => item.is_mapped_for_clinic).length} mapped</Badge>
              </div>
            </div>
            </section>

            <div className="space-y-3 md:hidden">
              {masterTests.length > 0 ? (
                masterTests.map((item) => (
                  <div key={item.id} className={cn("rounded-xl border bg-white p-4 shadow-sm", item.is_mapped_for_clinic && "border-teal-200 bg-teal-50/30")}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="break-words font-semibold text-slate-900">{item.test_name}</p>
                        <p className="mt-1 text-xs text-slate-500">{item.test_code || "No code"}</p>
                      </div>
                      <Badge variant={item.status ? "default" : "secondary"}>
                        {item.status ? "Active" : "Inactive"}
                      </Badge>
                    </div>
                    {item.description ? (
                      <p className="mt-3 break-words text-sm leading-5 text-slate-600">{item.description}</p>
                    ) : null}
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Badge variant={item.is_mapped_for_clinic ? "default" : "outline"}>
                        {item.is_mapped_for_clinic ? "Mapped" : "Ready to map"}
                      </Badge>
                      {item.clinic_price != null ? (
                        <Badge variant="secondary">₹{Number(item.clinic_price).toFixed(2)}</Badge>
                      ) : null}
                    </div>
                    <Button
                      type="button"
                      variant={item.is_mapped_for_clinic ? "outline" : "default"}
                      className="mt-4 w-full"
                      onClick={() => onMasterSelect(item)}
                    >
                      {item.is_mapped_for_clinic ? "Edit mapping" : "Map test"}
                    </Button>
                  </div>
                ))
              ) : (
                <div className="rounded-xl border border-dashed bg-white p-6 text-center">
                  <p className="font-semibold text-slate-900">No matching master test found</p>
                  <p className="mt-2 text-sm text-slate-600">Try another search or create a clinic-only custom test.</p>
                </div>
              )}
            </div>

            <div className="hidden overflow-x-auto rounded-2xl border bg-white shadow-sm md:block">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50 hover:bg-slate-50">
                    <TableHead>Master test</TableHead>
                    <TableHead>Code</TableHead>
                    <TableHead>Master status</TableHead>
                    <TableHead>Clinic status</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {masterTests.length > 0 ? (
                    masterTests.map((item) => (
                      <TableRow key={item.id} className={item.is_mapped_for_clinic ? "bg-teal-50/30" : undefined}>
                        <TableCell>
                          <div className="space-y-1">
                            <p className="font-semibold text-slate-900">{item.test_name}</p>
                            <p className="max-w-[420px] truncate text-xs text-muted-foreground">
                              {item.description || "No description"}
                            </p>
                          </div>
                        </TableCell>
                        <TableCell>{item.test_code || "-"}</TableCell>
                        <TableCell>
                          <Badge variant={item.status ? "default" : "secondary"}>
                            {item.status ? "Active" : "Inactive"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-2">
                            <Badge variant={item.is_mapped_for_clinic ? "default" : "outline"}>
                              {item.is_mapped_for_clinic ? "Mapped" : "Ready to map"}
                            </Badge>
                            {item.clinic_price != null ? (
                              <Badge variant="secondary">
                                ₹{Number(item.clinic_price).toFixed(2)}
                              </Badge>
                            ) : null}
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button type="button" variant={item.is_mapped_for_clinic ? "outline" : "default"} size="sm" onClick={() => onMasterSelect(item)}>
                            {item.is_mapped_for_clinic ? "Edit mapping" : "Map test"}
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={5} className="py-12 text-center">
                        <div className="mx-auto flex max-w-md flex-col items-center">
                          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-teal-600"><TestTube2 className="h-7 w-7" /></div>
                          <h3 className="mt-4 text-lg font-semibold text-slate-900">No matching master test found</h3>
                          <p className="mt-2 text-sm text-slate-600">Create it as a clinic-only custom test without changing the master catalog.</p>
                          {canAdd ? (
                            <Button type="button" className="mt-5 bg-teal-600 hover:bg-teal-700" onClick={() => { onMasterDialogChange(false); onOpenAdd(masterSearch); }}>
                              <Plus className="mr-2 h-4 w-4" /> Create {masterSearch.trim() ? `“${masterSearch.trim()}”` : "custom test"}
                            </Button>
                          ) : null}
                        </div>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>

            <LabInventoryPagination
              pagination={masterPagination}
              onLimitChange={onMasterLimitChange}
              onPageChange={onMasterPageChange}
            />
          </div>

          <DialogFooter className="shrink-0 border-t bg-white px-3 py-3 sm:px-7 sm:py-4">
            <Button type="button" className="w-full sm:w-auto" variant="outline" onClick={() => onMasterDialogChange(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={masterMappingDialogOpen} onOpenChange={onMasterMappingDialogChange}>
        <DialogContent className="z-[70] flex max-h-[96dvh] !w-[calc(100vw-3rem)] max-w-xl flex-col gap-0 overflow-hidden rounded-2xl border-0 p-0 shadow-2xl sm:max-h-[90dvh]">
          <DialogHeader className="shrink-0 border-b bg-gradient-to-r from-teal-50 via-white to-cyan-50 px-4 py-4 pr-11 sm:px-6 sm:py-5 sm:pr-12">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-600 text-white"><TestTube2 className="h-5 w-5" /></div>
              <div className="min-w-0">
                <DialogTitle className="text-xl text-slate-900">
                  {selectedMasterTest?.is_mapped_for_clinic ? "Update clinic mapping" : "Map master test"}
                </DialogTitle>
                <DialogDescription className="mt-1 text-sm text-slate-600">
                  Set price and availability for {selectedClinicName}.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          {selectedMasterTest ? (
            <div className="min-h-0 flex-1 touch-pan-y space-y-5 overflow-y-auto overscroll-y-contain bg-slate-50/70 p-4 [-webkit-overflow-scrolling:touch] sm:p-6">
              <div className="rounded-2xl border border-teal-200 bg-white p-4 shadow-sm">
                <div className="space-y-1">
                  <p className="font-medium">{selectedMasterTest.test_name}</p>
                  <p className="text-sm text-muted-foreground">
                    {selectedMasterTest.test_code || "No code"} • {selectedMasterTest.description || "No description"}
                  </p>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Badge variant={selectedMasterTest.is_mapped_for_clinic ? "default" : "outline"}>
                    {selectedMasterTest.is_mapped_for_clinic ? "Already mapped" : "New mapping"}
                  </Badge>
                  {selectedMasterTest.clinic_price != null ? (
                    <Badge variant="secondary">
                      Existing ₹{Number(selectedMasterTest.clinic_price).toFixed(2)}
                    </Badge>
                  ) : null}
                </div>
              </div>

              <div className="grid gap-4 min-[480px]:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="master-mapping-clinic-price">
                    Test Price <span className="text-destructive" aria-hidden="true">*</span>
                  </Label>
                  <Input
                    id="master-mapping-clinic-price"
                    type="number"
                    min="0"
                    step="0.01"
                    value={selectedMasterMappingForm.price}
                    onChange={(event) => handleMasterMappingFieldChange("price", event.target.value)}
                    placeholder="0.00"
                    aria-invalid={Boolean(masterMappingErrors.price)}
                    aria-describedby={masterMappingErrors.price ? "master-mapping-clinic-price-error" : undefined}
                    className={cn("h-11", masterMappingErrors.price && "border-destructive focus-visible:ring-destructive/20")}
                  />
                  {masterMappingErrors.price ? (
                    <p id="master-mapping-clinic-price-error" className="text-sm font-medium text-destructive">
                      {masterMappingErrors.price}
                    </p>
                  ) : null}
                </div>
                <div className="space-y-2">
                  <Label>Discount Price</Label>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    value={selectedMasterMappingForm.discount_price}
                    onChange={(event) => onMasterFormChange("discount_price", event.target.value)}
                    placeholder="0.00"
                    className="h-11"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Home Collection</Label>
                  <Select
                    value={selectedMasterMappingForm.home_collection_available}
                    onValueChange={(value) => onMasterFormChange("home_collection_available", value)}
                  >
                    <SelectTrigger className="h-11">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="z-[90]">
                      <SelectItem value="1">Available</SelectItem>
                      <SelectItem value="0">Not available</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Clinic Availability</Label>
                  <Select
                    value={selectedMasterMappingForm.is_available}
                    onValueChange={(value) => onMasterFormChange("is_available", value)}
                  >
                    <SelectTrigger className="h-11">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="z-[90]">
                      <SelectItem value="1">Available</SelectItem>
                      <SelectItem value="0">Unavailable</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
          ) : null}

          <DialogFooter className="grid shrink-0 grid-cols-2 gap-2 border-t bg-white px-3 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:flex sm:px-6 sm:py-4">
            <Button type="button" className="w-full sm:w-auto" variant="outline" onClick={() => onMasterMappingDialogChange(false)}>
              Cancel
            </Button>
            <Button type="button" className="w-full bg-teal-600 hover:bg-teal-700 sm:w-auto" onClick={handleSaveMasterMapping} disabled={loading || !selectedMasterTest}>
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : selectedMasterTest?.is_mapped_for_clinic ? (
                "Update Mapping"
              ) : (
                "Save Mapping"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={inventoryDialogOpen} onOpenChange={onInventoryDialogChange}>
        <DialogContent className="flex max-h-[94dvh] !w-[calc(100vw-3rem)] max-w-2xl flex-col gap-0 overflow-hidden rounded-2xl p-0 sm:max-h-[90dvh]">
          <DialogHeader className="shrink-0 border-b bg-gradient-to-r from-teal-50 via-white to-cyan-50 px-4 py-4 pr-11 sm:px-6 sm:py-5 sm:pr-12">
            <DialogTitle>
              {inventoryMode === "edit" ? "Edit Clinic Lab Test" : "Create Custom Lab Test"}
            </DialogTitle>
            <DialogDescription>
              Use this only when a test is not available in the master catalog.
            </DialogDescription>
          </DialogHeader>

          <div className="grid min-h-0 flex-1 gap-4 overflow-y-auto px-4 py-4 sm:px-6 md:grid-cols-2">
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="custom-lab-test-name">
                Test Name <span className="text-destructive" aria-hidden="true">*</span>
              </Label>
              <Input
                id="custom-lab-test-name"
                value={inventoryForm.test_name}
                onChange={(event) => handleInventoryFieldChange("test_name", event.target.value)}
                placeholder="e.g. Complete Blood Count"
                aria-invalid={Boolean(inventoryErrors.test_name)}
                aria-describedby={inventoryErrors.test_name ? "custom-lab-test-name-error" : undefined}
                className={inventoryErrors.test_name ? "border-destructive focus-visible:ring-destructive/20" : undefined}
              />
              {inventoryErrors.test_name ? (
                <p id="custom-lab-test-name-error" className="text-sm font-medium text-destructive">
                  {inventoryErrors.test_name}
                </p>
              ) : null}
            </div>
            <div className="space-y-2">
              <Label>Code</Label>
              <Input
                value={inventoryForm.test_code}
                onChange={(event) => onFieldChange("test_code", event.target.value)}
                placeholder="e.g. CBC001"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="custom-lab-test-price">
               Test Price <span className="text-destructive" aria-hidden="true">*</span>
              </Label>
              <Input
                id="custom-lab-test-price"
                type="number"
                min="0"
                step="0.01"
                value={inventoryForm.price}
                onChange={(event) => handleInventoryFieldChange("price", event.target.value)}
                placeholder="0.00"
                aria-invalid={Boolean(inventoryErrors.price)}
                aria-describedby={inventoryErrors.price ? "custom-lab-test-price-error" : undefined}
                className={inventoryErrors.price ? "border-destructive focus-visible:ring-destructive/20" : undefined}
              />
              {inventoryErrors.price ? (
                <p id="custom-lab-test-price-error" className="text-sm font-medium text-destructive">
                  {inventoryErrors.price}
                </p>
              ) : null}
            </div>
            <div className="space-y-2">
              <Label>Discount Price</Label>
              <Input
                type="number"
                min="0"
                step="0.01"
                value={inventoryForm.discount_price}
                onChange={(event) => onFieldChange("discount_price", event.target.value)}
                placeholder="0.00"
              />
            </div>
            <div className="space-y-2">
              <Label>Home Collection</Label>
              <Select
                value={inventoryForm.home_collection_available}
                onValueChange={(value) => onFieldChange("home_collection_available", value)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">Yes</SelectItem>
                  <SelectItem value="0">No</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Available</Label>
              <Select
                value={inventoryForm.is_available}
                onValueChange={(value) => onFieldChange("is_available", value)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">Available</SelectItem>
                  <SelectItem value="0">Unavailable</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Master Status</Label>
              <Select
                value={inventoryForm.status}
                onValueChange={(value) => onFieldChange("status", value)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">Active</SelectItem>
                  <SelectItem value="0">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label>Description</Label>
              <Textarea
                value={inventoryForm.description}
                onChange={(event) => onFieldChange("description", event.target.value)}
                placeholder="Short description for the test"
              />
            </div>
          </div>

          <DialogFooter className="grid shrink-0 grid-cols-2 gap-2 border-t bg-white px-3 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:flex sm:px-6 sm:py-4">
            <Button className="h-11 w-full sm:w-auto" variant="outline" onClick={() => onInventoryDialogChange(false)}>
              Cancel
            </Button>
            <Button className="h-11 w-full sm:w-auto" onClick={handleSaveInventory} disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : inventoryMode === "edit" ? (
                "Update Item"
              ) : (
                "Save Custom Test"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={importDialogOpen} onOpenChange={onImportDialogChange}>
        <DialogContent className="max-h-[90dvh] !w-[calc(100vw-3rem)] max-w-2xl overflow-y-auto rounded-2xl p-4 sm:p-6">
          <DialogHeader>
            <DialogTitle>Import Clinic Lab Inventory</DialogTitle>
            <DialogDescription>
              Upload an Excel file to bulk-create clinic mappings and custom tests.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-4 rounded-xl border bg-muted/20 p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="font-medium text-foreground">Upload file</p>
                  <p className="text-xs text-muted-foreground">
                    One sheet, header row required.
                  </p>
                </div>
                <Button
                  className="w-full gap-2 sm:w-auto"
                  onClick={onUpload}
                  disabled={loading || !selectedExcelFile}
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Uploading...
                    </>
                  ) : (
                    <>
                      <Upload className="h-4 w-4" />
                      Import File
                    </>
                  )}
                </Button>
              </div>

              <div className="space-y-2">
                <Label>Excel file</Label>
                <input
                  ref={excelInputRef}
                  type="file"
                  className="hidden"
                  accept=".xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
                  onChange={onFileChange}
                  disabled={loading}
                />
                <Button
                  type="button"
                  variant="outline"
                  className="w-full justify-start gap-2"
                  onClick={() => excelInputRef.current?.click()}
                  disabled={loading}
                >
                  <FileSpreadsheet className="h-4 w-4" />
                  {selectedExcelFile ? "Change file" : "Choose file"}
                </Button>
              </div>

              <div className="rounded-md border bg-muted/20 px-3 py-2 text-[11px] text-muted-foreground">
                <div className="flex items-center justify-between gap-2">
                  <span>.xlsx / .xls, max {MAX_EXCEL_FILE_SIZE_MB} MB</span>
                  <span className="truncate font-medium text-foreground">
                    {selectedExcelFile?.name || "No file selected"}
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-3 rounded-xl border bg-background p-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-foreground">Required Format</p>
                  <p className="text-xs text-muted-foreground">
                    Keep the same header names in row 1.
                  </p>
                </div>
                <Badge variant="outline">{importColumns.length} columns</Badge>
              </div>

              <div className="flex flex-wrap gap-2">
                {importColumns.map((column) => (
                  <Badge key={column} variant="secondary" className="rounded-md px-2 py-0.5 text-[11px] font-medium">
                    {column}
                  </Badge>
                ))}
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => onImportDialogChange(false)}>
              Cancel
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
