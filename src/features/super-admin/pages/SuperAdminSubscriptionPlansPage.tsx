import { FormEvent, useEffect, useMemo, useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ListPagination } from "@/components/ui/list-pagination";
import { useClientPagination } from "@/hooks/useClientPagination";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  createSubscriptionPlan,
  deleteSubscriptionPlan,
  fetchMultiTypeSubscriptionPlans,
  fetchSingleTypeSubscriptionPlans,
  fetchSubscriptionPlanById,
  fetchSubscriptionPlans,
  type PlanType,
  type SubscriptionPlan,
  type SubscriptionPlanPayload,
  updateSubscriptionPlan,
} from "@/features/super-admin/services/subscriptionPlansApi";
import { createPlanFeature, updatePlanFeature } from "@/features/super-admin/services/planFeaturesApi";
import { fetchSystemObjects, type SystemObject } from "@/features/admin/services/roleManagementApi";

const emptyForm: SubscriptionPlanPayload = {
  plan_name: "",
  plan_type: "single",
  max_clinics: 1,
  max_staff: null,
  max_patients: null,
  price_monthly: 0,
  price_yearly: 0,
};

function toNullableNumber(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }
  const num = Number(trimmed);
  return Number.isFinite(num) ? num : null;
}

function toInputValue(value: number | null | undefined): string {
  return value === null || value === undefined ? "" : String(value);
}

function isDuplicatePlanFeatureError(error: unknown) {
  const message = error instanceof Error ? error.message : String(error || "");
  return message.toLowerCase().includes("duplicate entry") || message.includes("uq_plan_sysobj");
}

export default function SuperAdminSubscriptionPlansPage() {
  const { role } = useAuth();
  const normalizedRole = String(role || "").trim().toLowerCase().replace(/[\s-]+/g, "_");
  const isSuperAdmin = normalizedRole === "super_admin";

  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [singlePlans, setSinglePlans] = useState<SubscriptionPlan[]>([]);
  const [multiPlans, setMultiPlans] = useState<SubscriptionPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editPlanId, setEditPlanId] = useState<number | null>(null);
  const [form, setForm] = useState<SubscriptionPlanPayload>(emptyForm);
  const [filterType, setFilterType] = useState<"all" | "single" | "multi">("all");
  const [viewPlan, setViewPlan] = useState<SubscriptionPlan | null>(null);
  const [viewPlanDialogOpen, setViewPlanDialogOpen] = useState(false);
  const [systemObjects, setSystemObjects] = useState<SystemObject[]>([]);
  const [addFeatureObjectId, setAddFeatureObjectId] = useState<number>(0);
  const [addFeatureEnabled, setAddFeatureEnabled] = useState<0 | 1>(1);
  const [addingFeature, setAddingFeature] = useState(false);
  const [updatingFeatureId, setUpdatingFeatureId] = useState<number | null>(null);

  const loadAllData = async () => {
    setLoading(true);
    try {
      const [allResponse, singleResponse, multiResponse, objectsResponse] = await Promise.all([
        fetchSubscriptionPlans(),
        fetchSingleTypeSubscriptionPlans(),
        fetchMultiTypeSubscriptionPlans(),
        fetchSystemObjects().catch(() => []),
      ]);
      const allPlans = allResponse.result || [];
      setPlans(allPlans);
      setSinglePlans(singleResponse.result || []);
      setMultiPlans(multiResponse.result || []);
      setSystemObjects(objectsResponse || []);
      setViewPlan((current) => {
        if (!current) return current;
        return allPlans.find((item) => item.id === current.id) || current;
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to load subscription plans");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAllData();
  }, []);

  const openCreateDialog = () => {
    setEditPlanId(null);
    setForm(emptyForm);
    setDialogOpen(true);
  };

  const openEditDialog = async (id: number) => {
    setSaving(true);
    try {
      const response = await fetchSubscriptionPlanById(id);
      const row = response.result;
      setEditPlanId(id);
      setForm({
        plan_name: String(row?.plan_name || ""),
        plan_type: row?.plan_type === "multi" ? "multi" : "single",
        max_clinics: row?.max_clinics ?? null,
        max_staff: row?.max_staff ?? null,
        max_patients: row?.max_patients ?? null,
        price_monthly: Number(row?.price_monthly || 0),
        price_yearly: Number(row?.price_yearly || 0),
      });
      setDialogOpen(true);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to fetch plan");
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();

    const payload: SubscriptionPlanPayload = {
      ...form,
      plan_name: form.plan_name.trim(),
      price_monthly: Number(form.price_monthly || 0),
      price_yearly: Number(form.price_yearly || 0),
    };

    if (!payload.plan_name) {
      toast.error("Plan name is required");
      return;
    }

    setSaving(true);
    try {
      if (editPlanId) {
        await updateSubscriptionPlan(editPlanId, payload);
        toast.success("Plan updated");
      } else {
        await createSubscriptionPlan(payload);
        toast.success("Plan created");
      }
      setDialogOpen(false);
      setEditPlanId(null);
      setForm(emptyForm);
      await loadAllData();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to save plan");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    setDeletingId(id);
    try {
      await deleteSubscriptionPlan(id);
      toast.success("Plan deleted");
      await loadAllData();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to delete plan");
    } finally {
      setDeletingId(null);
    }
  };

  const handleViewPlan = (plan: SubscriptionPlan) => {
    setViewPlan(plan);
    setAddFeatureObjectId(0);
    setAddFeatureEnabled(1);
    setViewPlanDialogOpen(true);
  };

  const handleAddFeature = async () => {
    if (!viewPlan?.id) {
      toast.error("Plan not selected");
      return;
    }
    if (!addFeatureObjectId) {
      toast.error("Please select feature object");
      return;
    }

    const alreadyExists = (viewPlan.features || []).some(
      (item) => Number(item.sys_obj_id) === Number(addFeatureObjectId),
    );
    if (alreadyExists) {
      toast.error("This feature is already mapped to the selected plan.");
      return;
    }

    setAddingFeature(true);
    try {
      await createPlanFeature({
        plan_id: Number(viewPlan.id),
        sys_obj_id: Number(addFeatureObjectId),
        is_enabled: Number(addFeatureEnabled),
      });
      toast.success("Feature added");
      setAddFeatureObjectId(0);
      setAddFeatureEnabled(1);
      await loadAllData();
    } catch (error) {
      if (isDuplicatePlanFeatureError(error)) {
        toast.error("Feature already exists for this plan. Please choose another object.");
      } else {
        toast.error(error instanceof Error ? error.message : "Failed to add feature");
      }
    } finally {
      setAddingFeature(false);
    }
  };

  const handleUpdateFeature = async (feature: NonNullable<SubscriptionPlan["features"]>[number]) => {
    if (!viewPlan?.id || !feature?.feature_id || !feature?.sys_obj_id) {
      toast.error("Invalid feature row");
      return;
    }
    setUpdatingFeatureId(Number(feature.feature_id));
    try {
      const nextEnabled = Number(feature.is_enabled) ? 0 : 1;
      await updatePlanFeature(feature.feature_id, {
        plan_id: Number(viewPlan.id),
        sys_obj_id: Number(feature.sys_obj_id),
        is_enabled: nextEnabled,
      });
      toast.success("Feature updated");
      await loadAllData();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to update feature");
    } finally {
      setUpdatingFeatureId(null);
    }
  };

  const rowsByFilter = useMemo(
    () => ({
      all: plans,
      single: singlePlans,
      multi: multiPlans,
    }),
    [plans, singlePlans, multiPlans],
  );
  const filteredPlanRows = rowsByFilter[filterType];
  const planPagination = useClientPagination(filteredPlanRows);

  if (!isSuperAdmin) {
    return (
      <DashboardLayout>
        <Card>
          <CardHeader>
            <CardTitle>Access Restricted</CardTitle>
            <CardDescription>Only Super Admin can manage subscription plans.</CardDescription>
          </CardHeader>
        </Card>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <Card>
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-2xl sm:text-3xl">Subscription Plans</CardTitle>
              <CardDescription>
                Super Admin can create, read, update and delete all subscription plans.
              </CardDescription>
            </div>
            <Button onClick={openCreateDialog}>
              <Plus className="mr-2 h-4 w-4" />
              Create Plan
            </Button>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center py-10 text-muted-foreground">
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Loading plans...
              </div>
            ) : (
              <div className="space-y-4">
                <div className="w-full max-w-[220px]">
                  <Label htmlFor="plan_filter">Filter Plans</Label>
                  <select
                    id="plan_filter"
                    className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    value={filterType}
                    onChange={(e) =>
                      setFilterType(
                        (e.target.value === "single" || e.target.value === "multi" ? e.target.value : "all") as
                          | "all"
                          | "single"
                          | "multi",
                      )
                    }
                  >
                    <option value="all">All ({plans.length})</option>
                    <option value="single">Single ({singlePlans.length})</option>
                    <option value="multi">Multi ({multiPlans.length})</option>
                  </select>
                </div>

                <div className="rounded-lg border overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>ID</TableHead>
                        <TableHead>Plan Name</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Clinics</TableHead>
                        <TableHead>Staff</TableHead>
                        <TableHead>Patients</TableHead>
                        <TableHead>Monthly</TableHead>
                        <TableHead>Yearly</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {planPagination.paginatedItems.map((plan) => (
                        <TableRow key={plan.id}>
                          <TableCell>{plan.id}</TableCell>
                          <TableCell className="font-medium">{plan.plan_name}</TableCell>
                          <TableCell>
                            <Badge variant={plan.plan_type === "multi" ? "default" : "secondary"}>
                              {plan.plan_type}
                            </Badge>
                          </TableCell>
                          <TableCell>{plan.max_clinics ?? "-"}</TableCell>
                          <TableCell>{plan.max_staff ?? "-"}</TableCell>
                          <TableCell>{plan.max_patients ?? "-"}</TableCell>
                          <TableCell>{plan.price_monthly}</TableCell>
                          <TableCell>{plan.price_yearly}</TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleViewPlan(plan)}
                              >
                                View Features
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => void openEditDialog(plan.id)}
                                disabled={saving}
                              >
                                <Pencil className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => void handleDelete(plan.id)}
                                disabled={deletingId === plan.id}
                              >
                                {deletingId === plan.id ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <Trash2 className="h-4 w-4 text-rose-600" />
                                )}
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                      {rowsByFilter[filterType].length === 0 && (
                        <TableRow>
                          <TableCell colSpan={9} className="h-24 text-center text-muted-foreground">
                            No plans found.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                  <ListPagination
                    currentPage={planPagination.currentPage}
                    itemLabel="plans"
                    onPageChange={planPagination.setCurrentPage}
                    onPageSizeChange={planPagination.setPageSize}
                    pageSize={planPagination.pageSize}
                    totalItems={filteredPlanRows.length}
                  />
                </div>
              </div>
            )}
          </CardContent>
        </Card>

      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-[560px]">
          <DialogHeader>
            <DialogTitle>{editPlanId ? "Update Plan" : "Create Plan"}</DialogTitle>
            <DialogDescription>
              Fill subscription plan details. These values are sent to your existing subscription plan APIs.
            </DialogDescription>
          </DialogHeader>

          <form className="grid gap-3 sm:grid-cols-2" onSubmit={handleSubmit} noValidate>
            <div className="sm:col-span-2">
              <Label htmlFor="plan_name">Plan Name</Label>
              <Input
                id="plan_name"
                value={form.plan_name}
                onChange={(e) => setForm((prev) => ({ ...prev, plan_name: e.target.value }))}
                placeholder="Basic / Professional / Enterprise"
              />
            </div>

            <div>
              <Label htmlFor="plan_type">Plan Type</Label>
              <select
                id="plan_type"
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={form.plan_type}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    plan_type: (e.target.value === "multi" ? "multi" : "single") as PlanType,
                  }))
                }
              >
                <option value="single">single</option>
                <option value="multi">multi</option>
              </select>
            </div>

            <div>
              <Label htmlFor="max_clinics">Max Clinics</Label>
              <Input
                id="max_clinics"
                type="number"
                value={toInputValue(form.max_clinics)}
                onChange={(e) => setForm((prev) => ({ ...prev, max_clinics: toNullableNumber(e.target.value) }))}
                placeholder="1"
              />
            </div>

            <div>
              <Label htmlFor="max_staff">Max Staff</Label>
              <Input
                id="max_staff"
                type="number"
                value={toInputValue(form.max_staff)}
                onChange={(e) => setForm((prev) => ({ ...prev, max_staff: toNullableNumber(e.target.value) }))}
                placeholder="50"
              />
            </div>

            <div>
              <Label htmlFor="max_patients">Max Patients</Label>
              <Input
                id="max_patients"
                type="number"
                value={toInputValue(form.max_patients)}
                onChange={(e) => setForm((prev) => ({ ...prev, max_patients: toNullableNumber(e.target.value) }))}
                placeholder="1000"
              />
            </div>

            <div>
              <Label htmlFor="price_monthly">Price Monthly</Label>
              <Input
                id="price_monthly"
                type="number"
                value={toInputValue(form.price_monthly)}
                onChange={(e) => setForm((prev) => ({ ...prev, price_monthly: Number(e.target.value || 0) }))}
                placeholder="999"
              />
            </div>

            <div>
              <Label htmlFor="price_yearly">Price Yearly</Label>
              <Input
                id="price_yearly"
                type="number"
                value={toInputValue(form.price_yearly)}
                onChange={(e) => setForm((prev) => ({ ...prev, price_yearly: Number(e.target.value || 0) }))}
                placeholder="9999"
              />
            </div>

            <DialogFooter className="sm:col-span-2">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {editPlanId ? "Update" : "Create"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={viewPlanDialogOpen} onOpenChange={setViewPlanDialogOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-[720px]">
          <DialogHeader>
            <DialogTitle>
              {viewPlan?.plan_name || "Plan"} Features
            </DialogTitle>
            <DialogDescription>
              Plan details and mapped feature access from `subscriptionPlans` response.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="grid gap-2 sm:grid-cols-2">
              <div className="rounded-md border p-3 text-sm">
                <p><span className="font-medium">Plan ID:</span> {viewPlan?.id ?? "-"}</p>
                <p><span className="font-medium">Type:</span> {viewPlan?.plan_type ?? "-"}</p>
                <p><span className="font-medium">Max Clinics:</span> {viewPlan?.max_clinics ?? "-"}</p>
                <p><span className="font-medium">Max Staff:</span> {viewPlan?.max_staff ?? "-"}</p>
              </div>
              <div className="rounded-md border p-3 text-sm">
                <p><span className="font-medium">Max Patients:</span> {viewPlan?.max_patients ?? "-"}</p>
                <p><span className="font-medium">Monthly:</span> {viewPlan?.price_monthly ?? "-"}</p>
                <p><span className="font-medium">Yearly:</span> {viewPlan?.price_yearly ?? "-"}</p>
                <p><span className="font-medium">Feature Count:</span> {viewPlan?.features?.length ?? 0}</p>
              </div>
            </div>

            <div className="rounded-md border p-3">
              <p className="mb-3 text-sm font-medium">Add Feature</p>
              <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_160px_auto]">
                <select
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  value={String(addFeatureObjectId)}
                  onChange={(e) => setAddFeatureObjectId(Number(e.target.value || 0))}
                >
                  <option value="0">Select object</option>
                  {systemObjects.map((item) => (
                    <option key={item.sys_obj_id} value={item.sys_obj_id}>
                      {item.object_name} (#{item.sys_obj_id})
                    </option>
                  ))}
                </select>
                <select
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  value={String(addFeatureEnabled)}
                  onChange={(e) => setAddFeatureEnabled(Number(e.target.value) ? 1 : 0)}
                >
                  <option value="1">enabled</option>
                  <option value="0">disabled</option>
                </select>
                <Button type="button" onClick={() => void handleAddFeature()} disabled={addingFeature}>
                  {addingFeature ? <Loader2 className="h-4 w-4 animate-spin" /> : "Add Feature"}
                </Button>
              </div>
            </div>

            <div className="rounded-lg border overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Feature ID</TableHead>
                    <TableHead>System Object ID</TableHead>
                    <TableHead>Object Name</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(viewPlan?.features || []).map((feature) => (
                    <TableRow key={`${feature.feature_id}-${feature.sys_obj_id}`}>
                      <TableCell>{feature.feature_id ?? "-"}</TableCell>
                      <TableCell>{feature.sys_obj_id ?? "-"}</TableCell>
                      <TableCell>{feature.object_name ?? "-"}</TableCell>
                      <TableCell>
                        <Badge variant={Number(feature.is_enabled) ? "default" : "secondary"}>
                          {Number(feature.is_enabled) ? "enabled" : "disabled"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => void handleUpdateFeature(feature)}
                          disabled={updatingFeatureId === Number(feature.feature_id)}
                        >
                          {updatingFeatureId === Number(feature.feature_id) ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            "Update"
                          )}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                  {(viewPlan?.features || []).length === 0 && (
                    <TableRow>
                      <TableCell colSpan={5} className="h-20 text-center text-muted-foreground">
                        No features mapped for this plan.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
        </DialogContent>
      </Dialog>

    </DashboardLayout>
  );
}
