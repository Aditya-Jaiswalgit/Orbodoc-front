import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { subscriptionService, toListResponse, toSingleResponse } from "@/services/api/subscriptions/subscriptionService";
import type { BillingCycle, SaasSubscription } from "@/types/subscriptions";

function getUserIdFromSession() {
  const rawUser = sessionStorage.getItem("user");
  if (!rawUser) return "";
  try {
    const user = JSON.parse(rawUser) as { user_id?: string | number; id?: string | number };
    return String(user.user_id ?? user.id ?? "");
  } catch {
    return "";
  }
}

export function useSubscriptionsPage() {
  const [subscriptions, setSubscriptions] = useState<SaasSubscription[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [selectedById, setSelectedById] = useState<SaasSubscription | null>(null);
  const [activeSubscriptions, setActiveSubscriptions] = useState<SaasSubscription[]>([]);
  const [clinicSubscriptions, setClinicSubscriptions] = useState<SaasSubscription[]>([]);
  const [idInput, setIdInput] = useState("");
  const [clinicIdInput, setClinicIdInput] = useState("");
  const [addForm, setAddForm] = useState({ owner_user_id: getUserIdFromSession(), plan_id: "", billing_cycle: "monthly" as BillingCycle });
  const [updateForm, setUpdateForm] = useState({ id: "", owner_user_id: "", plan_id: "", billing_cycle: "monthly" as BillingCycle });

  const loadAllSubscriptions = async () => {
    setLoading(true);
    try {
      const payload = await subscriptionService.list();
      setSubscriptions(toListResponse(payload));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to load subscriptions");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAllSubscriptions();
  }, []);

  const runAction = async (action: () => Promise<void>) => {
    setActionLoading(true);
    try {
      await action();
    } finally {
      setActionLoading(false);
    }
  };

  const prettyList = useMemo(() => JSON.stringify(subscriptions, null, 2), [subscriptions]);
  const prettyById = useMemo(() => JSON.stringify(selectedById, null, 2), [selectedById]);
  const prettyActive = useMemo(() => JSON.stringify(activeSubscriptions, null, 2), [activeSubscriptions]);
  const prettyClinic = useMemo(() => JSON.stringify(clinicSubscriptions, null, 2), [clinicSubscriptions]);

  return {
    subscriptions,
    loading,
    actionLoading,
    selectedById,
    activeSubscriptions,
    clinicSubscriptions,
    idInput,
    clinicIdInput,
    addForm,
    updateForm,
    setIdInput,
    setClinicIdInput,
    setAddForm,
    setUpdateForm,
    prettyList,
    prettyById,
    prettyActive,
    prettyClinic,
    loadAllSubscriptions,
    handleAdd: () => runAction(async () => {
      if (!addForm.owner_user_id || !addForm.plan_id) return toast.error("owner_user_id and plan_id are required");
      const result = await subscriptionService.add({ owner_user_id: Number(addForm.owner_user_id), plan_id: Number(addForm.plan_id), billing_cycle: addForm.billing_cycle });
      toast.success(`${result.plan_name || "Plan"} activated successfully`);
      await loadAllSubscriptions();
    }),
    handleGetById: () => runAction(async () => {
      if (!idInput) return toast.error("Subscription id is required");
      const payload = await subscriptionService.getById(idInput);
      setSelectedById(toSingleResponse(payload));
      toast.success("Fetched subscription by id");
    }).catch?.(() => undefined),
    handleUpdate: () => runAction(async () => {
      if (!updateForm.id || !updateForm.owner_user_id || !updateForm.plan_id) return toast.error("id, owner_user_id and plan_id are required");
      await subscriptionService.update(updateForm.id, { owner_user_id: Number(updateForm.owner_user_id), plan_id: Number(updateForm.plan_id), billing_cycle: updateForm.billing_cycle });
      toast.success("Subscription updated successfully");
      await loadAllSubscriptions();
    }),
    handleDelete: (id?: number | string) => runAction(async () => {
      if (!id) return toast.error("Subscription id not found");
      await subscriptionService.remove(String(id));
      toast.success("Subscription deleted successfully");
      await loadAllSubscriptions();
    }),
    handleGetActive: () => runAction(async () => {
      const payload = await subscriptionService.active();
      setActiveSubscriptions(toListResponse(payload));
      toast.success("Fetched active subscriptions");
    }),
    handleGetByClinic: () => runAction(async () => {
      if (!clinicIdInput) return toast.error("Clinic id is required");
      const payload = await subscriptionService.byClinic(clinicIdInput);
      setClinicSubscriptions(toListResponse(payload));
      toast.success("Fetched clinic subscriptions");
    }),
  };
}
