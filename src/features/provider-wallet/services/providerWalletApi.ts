import api from "@/utils/api";

const WALLET_SUMMARY_CACHE_TTL_MS = 15_000;

let cachedWalletSummary: ProviderWalletSummary | null = null;
let cachedWalletToken = "";
let walletSummaryCachedAt = 0;
let walletSummaryRequest: Promise<ProviderWalletSummary> | null = null;

const getWalletCacheToken = () =>
  sessionStorage.getItem("token") ||
  sessionStorage.getItem("accessToken") ||
  "";

export interface ProviderWalletSummary {
  id: number;
  owner_type: "independent_doctor" | "clinic_admin";
  owner_id: number;
  currency: string;
  available_balance: number;
  pending_balance: number;
  total_credited: number;
  total_debited: number;
  status: "active" | "suspended";
  created_at: string;
  updated_at: string;
}

export interface ProviderWalletTransaction {
  id: number;
  wallet_id: number;
  transaction_type: string;
  amount: number;
  reference_type: string;
  reference_id: number | null;
  direction: "in" | "out";
  status: "pending" | "completed" | "failed" | "cancelled";
  description: string | null;
  balance_before: number;
  balance_after: number;
  created_by: number | null;
  created_at: string;
}

interface TransactionsResponse {
  total: number;
  page: number;
  limit: number;
  data: ProviderWalletTransaction[];
}

export interface ProviderPayoutRequest {
  id: number;
  wallet_id: number;
  owner_type: "independent_doctor" | "clinic_admin";
  owner_id: number;
  requested_amount: number;
  fee_amount: number;
  net_amount: number;
  payout_method: "bank_transfer" | "upi";
  account_holder_name: string | null;
  bank_account_number: string | null;
  ifsc_code: string | null;
  upi_id: string | null;
  request_status:
    | "pending"
    | "approved"
    | "processing"
    | "paid"
    | "failed"
    | "cancelled";
  requested_at: string;
  approved_at: string | null;
  processed_at: string | null;
  failure_reason: string | null;
  payment_reference: string | null;
  created_by: number | null;
}

interface PayoutRequestsResponse {
  total: number;
  page: number;
  limit: number;
  data: ProviderPayoutRequest[];
}

const normalizeWallet = (wallet: any): ProviderWalletSummary => ({
  id: Number(wallet?.id || 0),
  owner_type: wallet?.owner_type || "clinic_admin",
  owner_id: Number(wallet?.owner_id || 0),
  currency: String(wallet?.currency || "INR"),
  available_balance: Number(wallet?.available_balance || 0),
  pending_balance: Number(wallet?.pending_balance || 0),
  total_credited: Number(wallet?.total_credited || 0),
  total_debited: Number(wallet?.total_debited || 0),
  status: wallet?.status || "active",
  created_at: String(wallet?.created_at || ""),
  updated_at: String(wallet?.updated_at || ""),
});

const normalizeTransaction = (transaction: any): ProviderWalletTransaction => ({
  id: Number(transaction?.id || 0),
  wallet_id: Number(transaction?.wallet_id || 0),
  transaction_type: String(transaction?.transaction_type || "adjustment"),
  amount: Number(transaction?.amount || 0),
  reference_type: String(transaction?.reference_type || ""),
  reference_id:
    transaction?.reference_id == null ? null : Number(transaction.reference_id),
  direction: transaction?.direction || "in",
  status: transaction?.status || "completed",
  description:
    transaction?.description == null ? null : String(transaction.description),
  balance_before: Number(transaction?.balance_before || 0),
  balance_after: Number(transaction?.balance_after || 0),
  created_by:
    transaction?.created_by == null ? null : Number(transaction.created_by),
  created_at: String(transaction?.created_at || ""),
});

const normalizePayoutRequest = (request: any): ProviderPayoutRequest => ({
  id: Number(request?.id || 0),
  wallet_id: Number(request?.wallet_id || 0),
  owner_type: request?.owner_type || "clinic_admin",
  owner_id: Number(request?.owner_id || 0),
  requested_amount: Number(request?.requested_amount || 0),
  fee_amount: Number(request?.fee_amount || 0),
  net_amount: Number(request?.net_amount || 0),
  payout_method: request?.payout_method || "bank_transfer",
  account_holder_name:
    request?.account_holder_name == null ? null : String(request.account_holder_name),
  bank_account_number:
    request?.bank_account_number == null ? null : String(request.bank_account_number),
  ifsc_code: request?.ifsc_code == null ? null : String(request.ifsc_code),
  upi_id: request?.upi_id == null ? null : String(request.upi_id),
  request_status: request?.request_status || "pending",
  requested_at: String(request?.requested_at || ""),
  approved_at: request?.approved_at == null ? null : String(request.approved_at),
  processed_at: request?.processed_at == null ? null : String(request.processed_at),
  failure_reason:
    request?.failure_reason == null ? null : String(request.failure_reason),
  payment_reference:
    request?.payment_reference == null ? null : String(request.payment_reference),
  created_by: request?.created_by == null ? null : Number(request.created_by),
});

export const fetchProviderWalletSummary = async (
  options: { force?: boolean; clinicId?: string | number } = {},
) => {
  const token = `${getWalletCacheToken()}:${String(options.clinicId || "")}`;
  const cacheIsFresh =
    cachedWalletSummary !== null &&
    cachedWalletToken === token &&
    Date.now() - walletSummaryCachedAt < WALLET_SUMMARY_CACHE_TTL_MS;

  if (!options.force && cacheIsFresh) return cachedWalletSummary;
  if (walletSummaryRequest && cachedWalletToken === token) {
    return walletSummaryRequest;
  }

  cachedWalletToken = token;
  walletSummaryRequest = api
    .get("/provider-wallets/me", {
      params: options.clinicId ? { clinic_id: options.clinicId } : undefined,
    })
    .then((response) => {
      const wallet = normalizeWallet(response.data?.data?.wallet);
      cachedWalletSummary = wallet;
      walletSummaryCachedAt = Date.now();
      return wallet;
    })
    .finally(() => {
      walletSummaryRequest = null;
    });

  return walletSummaryRequest;
};

export const fetchProviderWalletTransactions = async (
  page = 1,
  limit = 20,
  clinicId?: string | number,
): Promise<{ wallet: ProviderWalletSummary; transactions: TransactionsResponse }> => {
  const response = await api.get("/provider-wallets/transactions", {
    params: { page, limit, ...(clinicId ? { clinic_id: clinicId } : {}) },
  });

  const payload = response.data?.data || {};
  const transactions = payload.transactions || {};

  return {
    wallet: normalizeWallet(payload.wallet),
    transactions: {
      total: Number(transactions.total || 0),
      page: Number(transactions.page || page),
      limit: Number(transactions.limit || limit),
      data: Array.isArray(transactions.data)
        ? transactions.data.map(normalizeTransaction)
        : [],
    },
  };
};

export const fetchProviderPayoutRequests = async (
  page = 1,
  limit = 20,
  clinicId?: string | number,
): Promise<{ wallet: ProviderWalletSummary; payoutRequests: PayoutRequestsResponse }> => {
  const response = await api.get("/provider-wallets/payout-requests", {
    params: { page, limit, ...(clinicId ? { clinic_id: clinicId } : {}) },
  });

  const payload = response.data?.data || {};
  const payoutRequests = payload.payoutRequests || {};

  return {
    wallet: normalizeWallet(payload.wallet),
    payoutRequests: {
      total: Number(payoutRequests.total || 0),
      page: Number(payoutRequests.page || page),
      limit: Number(payoutRequests.limit || limit),
      data: Array.isArray(payoutRequests.data)
        ? payoutRequests.data.map(normalizePayoutRequest)
        : [],
    },
  };
};

export const createProviderPayoutRequest = async (payload: {
  clinic_id?: string | number;
  requested_amount: number;
  payout_method: "bank_transfer" | "upi";
  account_holder_name?: string;
  bank_account_number?: string;
  ifsc_code?: string;
  upi_id?: string;
}) => {
  const response = await api.post("/provider-wallets/payout-requests", payload);
  const wallet = normalizeWallet(response.data?.data?.wallet);
  cachedWalletToken = `${getWalletCacheToken()}:${String(payload.clinic_id || "")}`;
  cachedWalletSummary = wallet;
  walletSummaryCachedAt = Date.now();
  return {
    wallet,
    payoutRequest: normalizePayoutRequest(response.data?.data?.payoutRequest),
  };
};
