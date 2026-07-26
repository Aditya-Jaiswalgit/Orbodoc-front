export const isMultiPlanValue = (plan: any): boolean => {
  const planType = String(plan?.plan_type ?? plan?.planType ?? "")
    .trim()
    .toLowerCase();
  const maxClinics = Number(plan?.max_clinics ?? plan?.maxClinics ?? 0);
  return planType === "multi" || maxClinics > 1;
};
