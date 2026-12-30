import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Briefcase,
  Building2,
  Clock3,
  Database,
  Globe2,
  Layers,
  Loader2,
  Pencil,
  Plus,
  Search,
  ShieldOff,
  Stethoscope,
  Tag,
  Trash2,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useAuth } from "@/contexts/AuthContext";
import { ListPagination } from "@/components/ui/list-pagination";
import { DEFAULT_PAGE_SIZE } from "@/config/pagination";
import { useObjectPermission } from "@/features/permissions/useObjectPermission";
import {
  masterDataService,
  type MasterDataItem,
  type MasterEntitySlug,
} from "@/services/api/masterDataService";

const TABS: Array<{ slug: MasterEntitySlug; label: string; singular: string; icon: typeof Layers }> = [
  { slug: "departments", label: "Departments", singular: "Department", icon: Layers },
  { slug: "specializations", label: "Specializations", singular: "Specialization", icon: Stethoscope },
  { slug: "designations", label: "Designations", singular: "Designation", icon: Briefcase },
  { slug: "services", label: "Services & Charges", singular: "Service", icon: Wallet },
  { slug: "billing-categories", label: "Billing Categories", singular: "Billing Category", icon: Tag },
  { slug: "consultation-types", label: "Consultation Types", singular: "Consultation Type", icon: Clock3 },
  { slug: "facility-categories", label: "Facility Categories", singular: "Facility Category", icon: Building2 },
];

export default function MasterDataPage() {
  const { role, activeClinicId } = useAuth();
  const normalizedRole = String(role || "").trim().toLowerCase().replace(/[\s-]+/g, "_");
  const isSuperAdmin = normalizedRole === "super_admin";
  const perm = useObjectPermission("master_data");
  const canViewMasterData = isSuperAdmin || perm.canView;

  const visibleTabs = useMemo(
    () => (isSuperAdmin ? TABS : TABS.filter((t) => t.slug !== "facility-categories")),
    [isSuperAdmin],
  );

  const [activeTab, setActiveTab] = useState<MasterEntitySlug>("departments");
  const [search, setSearch] = useState("");
  const [categoryEntityFilter, setCategoryEntityFilter] = useState<"all" | "hospital" | "clinic">("all");
  const [items, setItems] = useState<MasterDataItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);

  const pagedItems = useMemo(
    () => items.slice((page - 1) * pageSize, page * pageSize),
    [items, page, pageSize],
  );

  const [departments, setDepartments] = useState<MasterDataItem[]>([]);
  const [billingCats, setBillingCats] = useState<MasterDataItem[]>([]);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<MasterDataItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: "",
    code: "",
    service_code: "",
    dept_type: "clinical",
    department_id: "",
    billing_category_id: "",
    default_price: "0",
    tax_percent: "0",
    default_duration_min: "15",
    fee_type: "percent",
    fee_value: "100",
    validity_days: "",
    entity_type: "hospital",
    description: "",
  });

  const currentTabMeta = useMemo(
    () => visibleTabs.find((t) => t.slug === activeTab) || visibleTabs[0],
    [activeTab, visibleTabs],
  );

  useEffect(() => {
    if (!isSuperAdmin && activeTab === "facility-categories") {
      setActiveTab("departments");
    }
  }, [activeTab, isSuperAdmin]);

  const loadList = useCallback(async () => {
    if (!canViewMasterData) {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const data = await masterDataService.list(activeTab, {
        clinicId: isSuperAdmin ? null : activeClinicId,
        search,
        entityType: activeTab === "facility-categories" ? categoryEntityFilter : undefined,
      });
      setItems(data);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load master data");
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [activeClinicId, activeTab, canViewMasterData, categoryEntityFilter, isSuperAdmin, search]);

  useEffect(() => {
    void loadList();
  }, [loadList]);

  useEffect(() => {
    if (!canViewMasterData) return;
    const loadRefs = async () => {
      try {
        const [depts, bcats] = await Promise.all([
          masterDataService.list("departments", { clinicId: isSuperAdmin ? null : activeClinicId }),
          masterDataService.list("billing-categories", { clinicId: isSuperAdmin ? null : activeClinicId }),
        ]);
        setDepartments(depts);
        setBillingCats(bcats);
      } catch {
        // non-blocking
      }
    };
    void loadRefs();
  }, [activeClinicId, canViewMasterData, isSuperAdmin]);

  const canManageRow = (row: MasterDataItem) => {
    if (isSuperAdmin) return true;
    if (activeTab === "facility-categories") return false;
    if (row.is_shared_from_parent) return false;
    return !row.is_global && row.clinic_id !== null && perm.canEdit;
  };

  const canOverrideConsultationRule = (row: MasterDataItem) =>
    !isSuperAdmin &&
    activeTab === "consultation-types" &&
    (Boolean(row.is_global) || row.clinic_id === null || Boolean(row.is_shared_from_parent)) &&
    (perm.canEdit || perm.canAdd);

  const canAddCurrentTab =
    isSuperAdmin || (activeTab !== "facility-categories" && perm.canAdd);

  const openCreate = () => {
    setEditing(null);
    setForm({
      name: "",
      code: "",
      service_code: "",
      dept_type: "clinical",
      department_id: "",
      billing_category_id: "",
      default_price: "0",
      tax_percent: "0",
      default_duration_min: "15",
      fee_type: "percent",
      fee_value: "100",
      validity_days: "",
      entity_type: "hospital",
      description: "",
    });
    setDialogOpen(true);
  };

  const openEdit = (row: MasterDataItem) => {
    setEditing(row);
    setForm({
      name: row.name || "",
      code: row.code || "",
      service_code: row.service_code || "",
      dept_type: row.dept_type || "clinical",
      department_id: row.department_id ? String(row.department_id) : "",
      billing_category_id: row.billing_category_id ? String(row.billing_category_id) : "",
      default_price: row.default_price !== undefined ? String(row.default_price) : "0",
      tax_percent: row.tax_percent !== undefined ? String(row.tax_percent) : "0",
      default_duration_min: row.default_duration_min !== undefined ? String(row.default_duration_min) : "15",
      fee_type: row.fee_type || "percent",
      fee_value: row.fee_value !== undefined ? String(row.fee_value) : "100",
      validity_days: row.validity_days !== null && row.validity_days !== undefined ? String(row.validity_days) : "",
      entity_type: row.entity_type || "hospital",
      description: row.description || "",
    });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!form.name.trim()) {
      toast.error("Name is required");
      return;
    }
    try {
      setSaving(true);
      const payload: Record<string, unknown> = {
        name: form.name.trim(),
        description: form.description.trim() || null,
      };
      if (!isSuperAdmin && activeClinicId) {
        payload.clinic_id = activeClinicId;
      }
      if (activeTab === "departments") {
        payload.code = form.code.trim() || null;
        payload.dept_type = form.dept_type;
      } else if (activeTab === "specializations") {
        payload.department_id = form.department_id ? Number(form.department_id) : null;
      } else if (activeTab === "billing-categories") {
        payload.code = form.code.trim() || null;
      } else if (activeTab === "services") {
        payload.service_code = form.service_code.trim() || null;
        payload.billing_category_id = form.billing_category_id ? Number(form.billing_category_id) : null;
        payload.department_id = form.department_id ? Number(form.department_id) : null;
        payload.default_price = Number(form.default_price || 0);
        payload.tax_percent = Number(form.tax_percent || 0);
      } else if (activeTab === "consultation-types") {
        payload.code = form.code.trim() || null;
        payload.default_duration_min = Math.max(5, Number(form.default_duration_min || 15));
        payload.fee_type = form.fee_type === "fixed" ? "fixed" : "percent";
        payload.fee_value = Math.max(0, Number(form.fee_value || 0));
        payload.validity_days = form.validity_days.trim() === "" ? null : Math.max(0, Number(form.validity_days));
      } else if (activeTab === "facility-categories") {
        payload.entity_type = form.entity_type;
      }

      const isTenantOverrideOfGlobal =
        activeTab === "consultation-types" &&
        !isSuperAdmin &&
        editing &&
        (Boolean(editing.is_global) || editing.clinic_id === null || Boolean(editing.is_shared_from_parent));

      if (editing && !isTenantOverrideOfGlobal) {
        await masterDataService.update(activeTab, editing.id, payload);
        toast.success(`${currentTabMeta.singular} updated`);
      } else {
        await masterDataService.create(activeTab, payload);
        toast.success(
          isTenantOverrideOfGlobal
            ? `${currentTabMeta.singular} customized for your facility`
            : `${currentTabMeta.singular} added`,
        );
      }
      setDialogOpen(false);
      void loadList();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async (row: MasterDataItem) => {
    try {
      await masterDataService.deactivate(activeTab, row.id);
      toast.success(`${currentTabMeta.singular} removed`);
      void loadList();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to remove");
    }
  };

  if (!canViewMasterData) {
    return (
      <DashboardLayout>
        <div className="flex min-h-[60vh] items-center justify-center p-6">
          <Card className="w-full max-w-md border-slate-200 text-center">
            <CardContent className="space-y-3 py-10">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
                <ShieldOff className="h-6 w-6" />
              </div>
              <h2 className="text-lg font-semibold text-slate-900">Master Data Disabled</h2>
              <p className="text-sm text-muted-foreground">
                This module is turned off for your facility plan or role permissions.
              </p>
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="min-w-0 space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
              <Database className="h-6 w-6 text-teal-600" />
              Master Data
            </h1>
            <p className="text-sm text-muted-foreground">
              {isSuperAdmin
                ? "Manage global platform defaults & facility categories shared across clinics and hospitals."
                : "View global defaults & branch-shared records, and manage custom records for your facility."}
            </p>
          </div>
          {canAddCurrentTab ? (
            <Button
              type="button"
              permissionIgnore
              onClick={openCreate}
              className="gap-1.5 rounded-xl bg-teal-600 text-white hover:bg-teal-700"
            >
              <Plus className="h-4 w-4" />
              Add {currentTabMeta.singular}
            </Button>
          ) : null}
        </div>

        <Tabs
          value={activeTab}
          onValueChange={(val) => {
            setActiveTab(val as MasterEntitySlug);
            setSearch("");
            setPage(1);
          }}
        >
          <TabsList className="flex h-auto flex-wrap justify-start gap-1 bg-slate-100 p-1">
            {visibleTabs.map((t) => {
              const Icon = t.icon;
              return (
                <TabsTrigger key={t.slug} value={t.slug} className="gap-1.5 text-xs sm:text-sm">
                  <Icon className="h-3.5 w-3.5" />
                  {t.label}
                </TabsTrigger>
              );
            })}
          </TabsList>
        </Tabs>

        <Card>
          <CardHeader className="flex flex-col gap-3 pb-3 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle className="flex flex-wrap items-center gap-2 text-base">
              {currentTabMeta.label}
              <Badge variant="secondary">{items.length}</Badge>
              {isSuperAdmin && activeTab === "facility-categories" ? (
                <div className="ml-1 inline-flex items-center gap-1 rounded-lg bg-slate-100 p-0.5 text-xs font-medium">
                  {(["all", "hospital", "clinic"] as const).map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setCategoryEntityFilter(opt)}
                      className={`rounded-md px-2.5 py-1 capitalize transition-colors ${
                        categoryEntityFilter === opt
                          ? "bg-white text-teal-700 shadow-sm"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              ) : null}
            </CardTitle>
            <div className="relative w-full sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder={`Search ${currentTabMeta.label.toLowerCase()}...`}
                className="pl-9"
              />
            </div>
          </CardHeader>
          <CardContent className="p-0 sm:p-6 sm:pt-0">
            {loading ? (
              <div className="flex items-center justify-center py-12 text-sm text-muted-foreground">
                <Loader2 className="mr-2 h-4 w-4 animate-spin text-teal-600" />
                Loading {currentTabMeta.label.toLowerCase()}...
              </div>
            ) : items.length === 0 ? (
              <div className="py-12 text-center text-sm text-muted-foreground">
                No {currentTabMeta.label.toLowerCase()} found.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-lg border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      {activeTab === "departments" ? (
                        <>
                          <TableHead>Code</TableHead>
                          <TableHead>Type</TableHead>
                        </>
                      ) : null}
                      {activeTab === "billing-categories" ? <TableHead>Code</TableHead> : null}
                      {activeTab === "specializations" ? <TableHead>Department</TableHead> : null}
                      {activeTab === "services" ? (
                        <>
                          <TableHead>Code</TableHead>
                          <TableHead>Category</TableHead>
                          <TableHead>Price</TableHead>
                          <TableHead>Tax %</TableHead>
                        </>
                      ) : null}
                      {activeTab === "consultation-types" ? (
                        <>
                          <TableHead>Code</TableHead>
                          <TableHead>Duration</TableHead>
                          <TableHead>Fee Rule</TableHead>
                          <TableHead>Validity</TableHead>
                        </>
                      ) : null}
                      {activeTab === "facility-categories" ? <TableHead>Entity</TableHead> : null}
                      <TableHead>Scope</TableHead>
                      <TableHead className="w-[100px] text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pagedItems.map((row) => {
                      const editable = canManageRow(row);
                      const isGlobal = activeTab === "facility-categories" || row.is_global || row.clinic_id === null;
                      return (
                        <TableRow key={row.id}>
                          <TableCell className="font-medium">{row.name}</TableCell>
                          {activeTab === "departments" ? (
                            <>
                              <TableCell className="text-muted-foreground">{row.code || "-"}</TableCell>
                              <TableCell className="capitalize">{row.dept_type || "clinical"}</TableCell>
                            </>
                          ) : null}
                          {activeTab === "billing-categories" ? (
                            <TableCell className="text-muted-foreground">{row.code || "-"}</TableCell>
                          ) : null}
                          {activeTab === "specializations" ? (
                            <TableCell className="text-muted-foreground">{row.department_name || "-"}</TableCell>
                          ) : null}
                          {activeTab === "services" ? (
                            <>
                              <TableCell className="text-muted-foreground">{row.service_code || "-"}</TableCell>
                              <TableCell>{row.billing_category_name || "-"}</TableCell>
                              <TableCell>₹{Number(row.default_price || 0).toLocaleString("en-IN")}</TableCell>
                              <TableCell>{Number(row.tax_percent || 0)}%</TableCell>
                            </>
                          ) : null}
                          {activeTab === "consultation-types" ? (
                            <>
                              <TableCell className="text-muted-foreground">{row.code || "-"}</TableCell>
                              <TableCell>{Number(row.default_duration_min || 15)} min</TableCell>
                              <TableCell>
                                {row.fee_type === "fixed"
                                  ? `₹${Number(row.fee_value || 0).toLocaleString("en-IN")} fixed`
                                  : `${Number(row.fee_value || 0)}% of base`}
                              </TableCell>
                              <TableCell>
                                {row.validity_days !== null && row.validity_days !== undefined
                                  ? `${row.validity_days} days`
                                  : "-"}
                              </TableCell>
                            </>
                          ) : null}
                          {activeTab === "facility-categories" ? (
                            <TableCell className="capitalize">{row.entity_type || "hospital"}</TableCell>
                          ) : null}
                          <TableCell>
                            {isGlobal ? (
                              <Badge variant="outline" className="gap-1 border-sky-200 bg-sky-50 text-[10px] text-sky-700">
                                <Globe2 className="h-3 w-3" />
                                Global
                              </Badge>
                            ) : row.is_shared_from_parent ? (
                              <Badge variant="outline" className="gap-1 border-violet-200 bg-violet-50 text-[10px] text-violet-700">
                                <Building2 className="h-3 w-3" />
                                Shared (HQ)
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="border-teal-200 bg-teal-50 text-[10px] text-teal-700">
                                Custom
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            {editable ? (
                              <div className="inline-flex items-center gap-1">
                                <Button
                                  type="button"
                                  permissionIgnore
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8"
                                  title="Edit"
                                  onClick={() => openEdit(row)}
                                >
                                  <Pencil className="h-4 w-4 text-slate-600" />
                                </Button>
                                <Button
                                  type="button"
                                  permissionIgnore
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8 text-red-500 hover:bg-red-50 hover:text-red-700"
                                  title={activeTab === "consultation-types" ? "Reset / Remove custom rule" : "Remove"}
                                  onClick={() => void handleDeactivate(row)}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            ) : canOverrideConsultationRule(row) ? (
                              <Button
                                type="button"
                                permissionIgnore
                                variant="ghost"
                                size="sm"
                                className="h-8 gap-1 text-xs text-teal-700 hover:bg-teal-50 hover:text-teal-800"
                                onClick={() => openEdit(row)}
                              >
                                <Pencil className="h-3.5 w-3.5" />
                                Customize
                              </Button>
                            ) : (
                              <span className="text-xs text-muted-foreground">Read-only</span>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
                <ListPagination
                  currentPage={page}
                  pageSize={pageSize}
                  totalItems={items.length}
                  itemLabel={currentTabMeta.label.toLowerCase()}
                  onPageChange={setPage}
                  onPageSizeChange={(sz) => {
                    setPageSize(sz);
                    setPage(1);
                  }}
                />
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editing ? `Edit ${currentTabMeta.singular}` : `Add ${currentTabMeta.singular}`}
            </DialogTitle>
            <DialogDescription>
              {isSuperAdmin
                ? "This record will be available globally to all clinics & hospitals."
                : "This custom record will only apply to your facility."}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-1">
            <div className="space-y-1.5">
              <Label>Name *</Label>
              <Input
                value={form.name}
                onChange={(e) => setForm((s) => ({ ...s, name: e.target.value }))}
                placeholder={`Enter ${currentTabMeta.singular.toLowerCase()} name`}
              />
            </div>

            {activeTab === "departments" ? (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Code</Label>
                  <Input
                    value={form.code}
                    onChange={(e) => setForm((s) => ({ ...s, code: e.target.value }))}
                    placeholder="e.g. CARD"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Type</Label>
                  <Select value={form.dept_type} onValueChange={(v) => setForm((s) => ({ ...s, dept_type: v }))}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="clinical">Clinical</SelectItem>
                      <SelectItem value="diagnostic">Diagnostic</SelectItem>
                      <SelectItem value="support">Support</SelectItem>
                      <SelectItem value="administrative">Administrative</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            ) : null}

            {activeTab === "billing-categories" ? (
              <div className="space-y-1.5">
                <Label>Code</Label>
                <Input
                  value={form.code}
                  onChange={(e) => setForm((s) => ({ ...s, code: e.target.value }))}
                  placeholder="e.g. CONS"
                />
              </div>
            ) : null}

            {activeTab === "specializations" ? (
              <div className="space-y-1.5">
                <Label>Department (Optional)</Label>
                <Select
                  value={form.department_id || "none"}
                  onValueChange={(v) => setForm((s) => ({ ...s, department_id: v === "none" ? "" : v }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select department" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    {departments.map((d) => (
                      <SelectItem key={d.id} value={String(d.id)}>
                        {d.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : null}

            {activeTab === "services" ? (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>Service Code</Label>
                    <Input
                      value={form.service_code}
                      onChange={(e) => setForm((s) => ({ ...s, service_code: e.target.value }))}
                      placeholder="e.g. SRV-001"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Billing Category</Label>
                    <Select
                      value={form.billing_category_id || "none"}
                      onValueChange={(v) => setForm((s) => ({ ...s, billing_category_id: v === "none" ? "" : v }))}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">None</SelectItem>
                        {billingCats.map((c) => (
                          <SelectItem key={c.id} value={String(c.id)}>
                            {c.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>Default Price (₹)</Label>
                    <Input
                      type="number"
                      min="0"
                      value={form.default_price}
                      onChange={(e) => setForm((s) => ({ ...s, default_price: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Tax %</Label>
                    <Input
                      type="number"
                      min="0"
                      value={form.tax_percent}
                      onChange={(e) => setForm((s) => ({ ...s, tax_percent: e.target.value }))}
                    />
                  </div>
                </div>
              </>
            ) : null}

            {activeTab === "consultation-types" ? (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>Code</Label>
                    <Input
                      value={form.code}
                      onChange={(e) => setForm((s) => ({ ...s, code: e.target.value }))}
                      placeholder="e.g. FUP"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Duration (min)</Label>
                    <Input
                      type="number"
                      min="5"
                      value={form.default_duration_min}
                      onChange={(e) => setForm((s) => ({ ...s, default_duration_min: e.target.value }))}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-1.5">
                    <Label>Fee Type</Label>
                    <Select value={form.fee_type} onValueChange={(v) => setForm((s) => ({ ...s, fee_type: v }))}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="percent">% of Base</SelectItem>
                        <SelectItem value="fixed">Fixed (₹)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>{form.fee_type === "fixed" ? "Amount (₹)" : "Percent (%)"}</Label>
                    <Input
                      type="number"
                      min="0"
                      value={form.fee_value}
                      onChange={(e) => setForm((s) => ({ ...s, fee_value: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Valid Days</Label>
                    <Input
                      type="number"
                      min="0"
                      value={form.validity_days}
                      onChange={(e) => setForm((s) => ({ ...s, validity_days: e.target.value }))}
                      placeholder="Optional"
                    />
                  </div>
                </div>
              </>
            ) : null}

            {activeTab === "facility-categories" ? (
              <div className="space-y-1.5">
                <Label>Entity Type</Label>
                <Select value={form.entity_type} onValueChange={(v) => setForm((s) => ({ ...s, entity_type: v }))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="hospital">Hospital</SelectItem>
                    <SelectItem value="clinic">Clinic</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            ) : null}

            {activeTab !== "facility-categories" ? (
              <div className="space-y-1.5">
                <Label>Description (Optional)</Label>
                <Input
                  value={form.description}
                  onChange={(e) => setForm((s) => ({ ...s, description: e.target.value }))}
                  placeholder="Optional notes"
                />
              </div>
            ) : null}
          </div>

          <DialogFooter>
            <Button type="button" permissionIgnore variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              permissionIgnore
              disabled={saving}
              onClick={() => void handleSave()}
              className="bg-teal-600 text-white hover:bg-teal-700"
            >
              {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              {editing ? "Update" : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
