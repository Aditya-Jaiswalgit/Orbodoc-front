export type BillingCycle = "monthly" | "yearly";

export type SaasSubscription = {
  id?: number;
  subscription_id?: number;
  owner_user_id?: number;
  plan_id?: number;
  plan_name?: string;
  plan_type?: "single" | "multi";
  clinic_id?: number;
  billing_cycle?: BillingCycle;
  amount_paid?: number;
  started_at?: string;
  ends_at?: string;
  status?: string;
};

export type ApiEnvelope<T> = {
  status?: boolean;
  msg?: string;
  message?: string;
  result?: T;
  data?: T;
};
