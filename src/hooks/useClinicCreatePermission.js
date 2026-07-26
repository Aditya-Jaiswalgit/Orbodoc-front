import { useObjectPermission } from "@/features/permissions/useObjectPermission";
import { useAuth } from "@/contexts/AuthContext";

export function useClinicCreatePermission() {
  const perm = useObjectPermission("clinics");
  const { isMultiPlan, plan, user } = useAuth();

  const role = String(user?.role ?? user?.roleName ?? user?.role_name ?? "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
  const maxClinics = Number(plan?.max_clinics ?? plan?.maxClinics ?? 0);
  const hasMultiClinicLimit = maxClinics > 1;
  const isSuperAdmin = role === "super_admin";
  const canUseMultiClinic = isMultiPlan || hasMultiClinicLimit || isSuperAdmin;

  return {
    canCreate: perm.canAdd && canUseMultiClinic,
    showUpgradeHint: perm.canAdd && !canUseMultiClinic,
    planName: plan?.plan_name,
    maxClinics,
  };
}
