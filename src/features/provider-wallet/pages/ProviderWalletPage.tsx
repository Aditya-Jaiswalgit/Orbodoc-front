import { useEffect, useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Landmark,
  RefreshCcw,
  WalletCards,
} from "lucide-react";
import { RefreshButton } from "@/components/common/RefreshButton";
import { PageLoadingState } from "@/components/loading/BrandedLoaders";
import { StatCard } from "@/components/dashboard/StatCard";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAuth } from "@/contexts/AuthContext";
import { useSearchParams } from "react-router-dom";
import {
  createProviderPayoutRequest,
  fetchProviderPayoutRequests,
  fetchProviderWalletSummary,
  fetchProviderWalletTransactions,
  type ProviderPayoutRequest,
  type ProviderWalletSummary,
  type ProviderWalletTransaction,
} from "../services/providerWalletApi";

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value || 0));

const formatDateTime = (value: string) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
};

const humanizeText = (value: string) =>
  String(value || "")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (match) => match.toUpperCase());

type PayoutMethod = "bank_transfer" | "upi";

const initialPayoutForm = {
  requested_amount: "",
  payout_method: "bank_transfer" as PayoutMethod,
  account_holder_name: "",
  bank_account_number: "",
  ifsc_code: "",
  upi_id: "",
};

export function ProviderWalletPage() {
  const { user, activeClinicId } = useAuth();
  const [searchParams] = useSearchParams();
  const walletClinicId = String(
    searchParams.get("clinic_id") ||
      activeClinicId ||
      (user as { activeClinicId?: string | number; clinicId?: string | number } | null)
        ?.activeClinicId ||
      (user as { activeClinicId?: string | number; clinicId?: string | number } | null)
        ?.clinicId ||
      "",
  ).trim();
  const [wallet, setWallet] = useState<ProviderWalletSummary | null>(null);
  const [transactions, setTransactions] = useState<ProviderWalletTransaction[]>([]);
  const [payoutRequests, setPayoutRequests] = useState<ProviderPayoutRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [submittingPayout, setSubmittingPayout] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [payoutDialogOpen, setPayoutDialogOpen] = useState(false);
  const [payoutError, setPayoutError] = useState<string | null>(null);
  const [payoutForm, setPayoutForm] = useState(initialPayoutForm);

  const isIndependentDoctor =
    String((user as { doctor_type?: string } | null)?.doctor_type || "")
      .trim()
      .toLowerCase() === "independent_doctor";

  const ownerLabel = isIndependentDoctor
    ? "Independent Doctor Wallet"
    : "Clinic Admin Wallet";

  const loadWallet = async (mode: "initial" | "refresh" = "initial") => {
    if (mode === "refresh") {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      setError(null);
      const [summary, history, payouts] = await Promise.all([
        fetchProviderWalletSummary({ clinicId: walletClinicId }),
        fetchProviderWalletTransactions(1, 20, walletClinicId),
        fetchProviderPayoutRequests(1, 10, walletClinicId),
      ]);
      setWallet(summary);
      window.dispatchEvent(
        new CustomEvent("orbodoc:provider-wallet-updated", {
          detail: { available_balance: summary.available_balance },
        }),
      );
      setTransactions(history.transactions.data);
      setPayoutRequests(payouts.payoutRequests.data);
    } catch (loadError: any) {
      console.error("Error loading provider wallet:", loadError);
      setError(
        loadError?.response?.data?.message ||
          "Unable to load wallet details right now.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    void loadWallet();
  }, []);

  const handlePayoutSubmit = async () => {
    const requestedAmount = Number(payoutForm.requested_amount || 0);
    if (!Number.isFinite(requestedAmount) || requestedAmount <= 0) {
      setPayoutError("Enter a valid withdrawal amount.");
      return;
    }

    if (requestedAmount > Number(wallet?.available_balance || 0)) {
      setPayoutError("Requested amount is higher than available balance.");
      return;
    }

    if (
      payoutForm.payout_method === "bank_transfer" &&
      (!payoutForm.account_holder_name.trim() ||
        !payoutForm.bank_account_number.trim() ||
        !payoutForm.ifsc_code.trim())
    ) {
      setPayoutError("Account holder name, account number, and IFSC are required.");
      return;
    }

    if (payoutForm.payout_method === "upi" && !payoutForm.upi_id.trim()) {
      setPayoutError("UPI ID is required.");
      return;
    }

    try {
      setSubmittingPayout(true);
      setPayoutError(null);
      const result = await createProviderPayoutRequest({
        clinic_id: walletClinicId || undefined,
        requested_amount: requestedAmount,
        payout_method: payoutForm.payout_method,
        account_holder_name: payoutForm.account_holder_name.trim(),
        bank_account_number: payoutForm.bank_account_number.trim(),
        ifsc_code: payoutForm.ifsc_code.trim().toUpperCase(),
        upi_id: payoutForm.upi_id.trim(),
      });
      setWallet(result.wallet);
      setPayoutDialogOpen(false);
      setPayoutForm(initialPayoutForm);
      await loadWallet("refresh");
    } catch (submitError: any) {
      console.error("Error creating payout request:", submitError);
      setPayoutError(
        submitError?.response?.data?.message ||
          "Unable to submit payout request.",
      );
    } finally {
      setSubmittingPayout(false);
    }
  };

  if (loading && !wallet) {
    return <PageLoadingState label="Loading wallet details..." />;
  }

  return (
    <div className="space-y-6">
      <div className="card-elevated overflow-hidden p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <span className="inline-flex items-center rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
              Earnings Wallet
            </span>
            <div>
              <h1 className="text-2xl font-semibold text-foreground">{ownerLabel}</h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Track settled consultation earnings, request bank transfers, and monitor payout status.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-2xl border border-primary/15 bg-primary/5 px-4 py-3">
              <p className="text-xs font-medium uppercase tracking-[0.24em] text-muted-foreground">
                Available Balance
              </p>
              <p className="mt-1 text-3xl font-bold text-foreground">
                {formatCurrency(wallet?.available_balance || 0)}
              </p>
            </div>
            <Button
              type="button"
              className="h-11"
              onClick={() => {
                setPayoutError(null);
                setPayoutDialogOpen(true);
              }}
              disabled={Number(wallet?.available_balance || 0) <= 0}
            >
              Request Transfer
            </Button>
            <RefreshButton
              onRefresh={() => loadWallet("refresh")}
              loading={refreshing}
              label="Refresh wallet"
              className="h-11 border-slate-300 bg-white"
            />
          </div>
        </div>
      </div>

      {error ? (
        <div className="rounded-xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      ) : null}

      <div className="dashboard-kpi-grid grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Available"
          value={formatCurrency(wallet?.available_balance || 0)}
          icon={<WalletCards className="h-6 w-6" />}
          iconClassName="bg-primary/10 text-primary"
        />
        <StatCard
          title="Pending Transfer"
          value={formatCurrency(wallet?.pending_balance || 0)}
          icon={<RefreshCcw className="h-6 w-6" />}
          iconClassName="bg-warning/10 text-warning"
        />
        <StatCard
          title="Total Credited"
          value={formatCurrency(wallet?.total_credited || 0)}
          icon={<ArrowDownLeft className="h-6 w-6" />}
          iconClassName="bg-emerald-500/10 text-emerald-600"
        />
        <StatCard
          title="Total Debited"
          value={formatCurrency(wallet?.total_debited || 0)}
          icon={<Landmark className="h-6 w-6" />}
          iconClassName="bg-cyan-500/10 text-cyan-700"
        />
      </div>

      <div className="card-elevated p-6">
        <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-foreground">Payout Requests</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Every transfer request moves funds from available balance into pending balance until processed.
            </p>
          </div>
          <span className="rounded-full bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground">
            {payoutRequests.length} recent requests
          </span>
        </div>

        <Table permissionIgnore>
          <TableHeader>
            <TableRow>
              <TableHead>Method</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Destination</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead>Requested</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {payoutRequests.length > 0 ? (
              payoutRequests.map((request) => (
                <TableRow key={request.id}>
                  <TableCell className="font-medium text-foreground">
                    {humanizeText(request.payout_method)}
                  </TableCell>
                  <TableCell>
                    <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground">
                      {humanizeText(request.request_status)}
                    </span>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {request.payout_method === "upi"
                      ? request.upi_id || "-"
                      : request.bank_account_number
                        ? `A/C ${request.bank_account_number}`
                        : "-"}
                  </TableCell>
                  <TableCell className="text-right font-semibold text-foreground">
                    {formatCurrency(request.net_amount)}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {formatDateTime(request.requested_at)}
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={5} className="py-10 text-center text-muted-foreground">
                  No payout requests found yet.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <div className="card-elevated p-6">
        <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-foreground">Recent Wallet Transactions</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Credits arrive from settled video consultation bills. Withdrawal requests appear here immediately.
            </p>
          </div>
          <span className="rounded-full bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground">
            {transactions.length} recent entries
          </span>
        </div>

        <Table permissionIgnore>
          <TableHeader>
            <TableRow>
              <TableHead>Type</TableHead>
              <TableHead>Reference</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead className="text-right">Balance After</TableHead>
              <TableHead>Created</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {transactions.length > 0 ? (
              transactions.map((transaction) => {
                const isCredit = transaction.direction === "in";
                return (
                  <TableRow key={transaction.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <span
                          className={`flex h-8 w-8 items-center justify-center rounded-full ${
                            isCredit
                              ? "bg-emerald-500/10 text-emerald-600"
                              : "bg-amber-500/10 text-amber-600"
                          }`}
                        >
                          {isCredit ? (
                            <ArrowDownLeft className="h-4 w-4" />
                          ) : (
                            <ArrowUpRight className="h-4 w-4" />
                          )}
                        </span>
                        <div>
                          <p className="font-medium text-foreground">
                            {humanizeText(transaction.transaction_type)}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {transaction.description || "Wallet entry"}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm text-foreground">
                        <p>{humanizeText(transaction.reference_type)}</p>
                        <p className="text-xs text-muted-foreground">
                          {transaction.reference_id ? `#${transaction.reference_id}` : "-"}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground">
                        {humanizeText(transaction.status)}
                      </span>
                    </TableCell>
                    <TableCell
                      className={`text-right font-semibold ${
                        isCredit ? "text-emerald-600" : "text-amber-600"
                      }`}
                    >
                      {isCredit ? "+" : "-"}
                      {formatCurrency(transaction.amount)}
                    </TableCell>
                    <TableCell className="text-right font-medium text-foreground">
                      {formatCurrency(transaction.balance_after)}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {formatDateTime(transaction.created_at)}
                    </TableCell>
                  </TableRow>
                );
              })
            ) : (
              <TableRow>
                <TableCell colSpan={6} className="py-10 text-center text-muted-foreground">
                  No wallet transactions found yet.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={payoutDialogOpen} onOpenChange={setPayoutDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Request Wallet Transfer</DialogTitle>
            <DialogDescription>
              Submit a payout request to move money from your wallet to a bank account or UPI ID.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-1">
              <Label>Amount</Label>
              <Input
                type="number"
                min="1"
                step="0.01"
                value={payoutForm.requested_amount}
                onChange={(event) =>
                  setPayoutForm((previous) => ({
                    ...previous,
                    requested_amount: event.target.value,
                  }))
                }
                placeholder="Enter amount"
              />
              <p className="text-xs text-muted-foreground">
                Available: {formatCurrency(wallet?.available_balance || 0)}
              </p>
            </div>

            <div className="space-y-1">
              <Label>Payout Method</Label>
              <div className="grid grid-cols-2 gap-3">
                {(["bank_transfer", "upi"] as PayoutMethod[]).map((method) => (
                  <Button
                    key={method}
                    type="button"
                    variant={
                      payoutForm.payout_method === method ? "default" : "outline"
                    }
                    onClick={() =>
                      setPayoutForm((previous) => ({
                        ...previous,
                        payout_method: method,
                      }))
                    }
                  >
                    {humanizeText(method)}
                  </Button>
                ))}
              </div>
            </div>

            {payoutForm.payout_method === "bank_transfer" ? (
              <div className="grid grid-cols-1 gap-3">
                <div className="space-y-1">
                  <Label>Account Holder Name</Label>
                  <Input
                    value={payoutForm.account_holder_name}
                    onChange={(event) =>
                      setPayoutForm((previous) => ({
                        ...previous,
                        account_holder_name: event.target.value,
                      }))
                    }
                    placeholder="Account holder name"
                  />
                </div>
                <div className="space-y-1">
                  <Label>Bank Account Number</Label>
                  <Input
                    value={payoutForm.bank_account_number}
                    onChange={(event) =>
                      setPayoutForm((previous) => ({
                        ...previous,
                        bank_account_number: event.target.value,
                      }))
                    }
                    placeholder="Bank account number"
                  />
                </div>
                <div className="space-y-1">
                  <Label>IFSC Code</Label>
                  <Input
                    value={payoutForm.ifsc_code}
                    onChange={(event) =>
                      setPayoutForm((previous) => ({
                        ...previous,
                        ifsc_code: event.target.value.toUpperCase(),
                      }))
                    }
                    placeholder="IFSC code"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-1">
                <Label>UPI ID</Label>
                <Input
                  value={payoutForm.upi_id}
                  onChange={(event) =>
                    setPayoutForm((previous) => ({
                      ...previous,
                      upi_id: event.target.value,
                    }))
                  }
                  placeholder="name@bank"
                />
              </div>
            )}

            {payoutError ? (
              <div className="rounded-lg border border-destructive/20 bg-destructive/5 px-3 py-2 text-sm text-destructive">
                {payoutError}
              </div>
            ) : null}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setPayoutDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handlePayoutSubmit}
              disabled={submittingPayout}
            >
              {submittingPayout ? "Submitting..." : "Submit Request"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
