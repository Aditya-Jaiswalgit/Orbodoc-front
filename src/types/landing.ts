export type SubscriptionFeature = {
  object_name?: string;
  is_enabled?: number;
};

export type SubscriptionPlanApi = {
  id: number;
  plan_name: string;
  plan_type: "single" | "multi";
  target_entity?: "clinic" | "hospital";
  max_clinics?: number | null;
  max_staff?: number | null;
  max_patients?: number | null;
  max_beds?: number | null;
  price_monthly: number;
  price_yearly: number;
  features?: SubscriptionFeature[];
};

export type SubscriptionPlansResponse = {
  status: boolean;
  result: SubscriptionPlanApi[];
  msg?: string;
};

export type ActivatedSubscription = {
  subscription_id: number;
  plan_name: string;
  plan_type: "single" | "multi";
  billing_cycle: "monthly" | "yearly";
  amount_paid: number;
  started_at: string;
  ends_at: string;
};

export type PricingCard = {
  planId: number;
  name: string;
  targetEntity?: "clinic" | "hospital";
  maxBeds?: number | null;
  monthlyPrice: string;
  yearlyPrice: string;
  monthlyPeriod: string;
  yearlyPeriod: string;
  summary: string;
  featured: boolean;
  features: readonly string[];
  isPaid: boolean;
};
