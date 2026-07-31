import { useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import { IndianRupee, Loader2, PhoneCall, Video, Wallet } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ListPagination } from "@/components/ui/list-pagination";
import { useClientPagination } from "@/hooks/useClientPagination";
import { API_ROOT } from "@/config/api";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { startPatientWalletRecharge } from "@/lib/patientWalletRecharge";
import type { Appointment } from "@/features/receptionist/book-appointment/types";

type PaymentSession = {
  appointment_id: string | number;
  billing_model?: string;
  payment_method?: string;
  quoted_amount?: number;
  reserved_amount?: number;
  status?: string;
  final_amount?: number;
  refunded_amount?: number;
};

type PaymentQuote = {
  billing_model: "fixed_fee" | "per_minute";
  doctor_type: "clinic_doctor" | "independent_doctor";
  consultation_fee: number;
  rate_per_minute: number;
  reserve_minutes: number;
  reserve_amount: number;
  quoted_amount: number;
  grace_seconds: number;
};

const normalizeRows = <T,>(value: unknown): T[] => {
  if (Array.isArray((value as { data?: unknown })?.data)) return (value as { data: T[] }).data;
  if (Array.isArray(value)) return value as T[];
  return [];
};

const formatMoney = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number.isFinite(value) ? value : 0);

const formatDateTime = (appointment: Appointment) => {
  const dateText = appointment.appointment_date
    ? format(new Date(appointment.appointment_date), "dd MMM yyyy")
    : "-";
  return `${dateText} • ${appointment.appointment_time || "-"}`;
};

const isActiveVideoStatus = (status?: string | null) => {
  const normalized = String(status || "").trim().toLowerCase();
  return [
    "approved",
    "scheduled",
    "confirmed",
    "pending",
    "in_progress",
    "in-progress",
    "ongoing",
  ].includes(normalized);
};

export default function PatientVideoServicesPage() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { token, user } = useAuth();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [sessionsByAppointment, setSessionsByAppointment] = useState<Record<string, PaymentSession>>({});
  const [walletBalance, setWalletBalance] = useState(0);
  const [loading, setLoading] = useState(true);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [quoteOpen, setQuoteOpen] = useState(false);
  const [rechargeOpen, setRechargeOpen] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);
  const [selectedQuote, setSelectedQuote] = useState<PaymentQuote | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<"wallet" | "upi" | "card" | "net_banking">("wallet");
  const [paymentGatewayRef, setPaymentGatewayRef] = useState("");
  const [rechargeAmount, setRechargeAmount] = useState("500");
  const [saving, setSaving] = useState(false);

  const videoAppointments = useMemo(
    () =>
      appointments
        .filter((item) => String(item.consultation_mode || "").toLowerCase() === "video")
        .sort((a, b) =>
          new Date(`${b.appointment_date}T${b.appointment_time || "00:00:00"}`).getTime() -
          new Date(`${a.appointment_date}T${a.appointment_time || "00:00:00"}`).getTime(),
        ),
    [appointments],
  );

  const activeAppointments = useMemo(
    () => videoAppointments.filter((item) => isActiveVideoStatus(item.status)),
    [videoAppointments],
  );

  const historyAppointments = useMemo(
    () =>
      videoAppointments.filter((item) =>
        ["completed", "complete"].includes(String(item.status || "").toLowerCase()),
      ),
    [videoAppointments],
  );
  const activePagination = useClientPagination(activeAppointments);
  const historyPagination = useClientPagination(historyAppointments);

  const fetchWallet = async () => {
    const response = await fetch(`${API_ROOT}/wallet/balance`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || !result?.success) {
      throw new Error(result?.message || "Failed to load wallet");
    }
    setWalletBalance(Number(result?.data?.balance || 0));
  };

  const fetchAppointments = async () => {
    const params = new URLSearchParams({ page: "1", limit: "200" });
    const response = await fetch(`${API_ROOT}/appointments?${params.toString()}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || !result?.success) {
      throw new Error(result?.message || "Failed to load appointments");
    }
    const rows = normalizeRows<Appointment>(result?.data);
    setAppointments(rows);
    return rows;
  };

  const fetchSessions = async (rows: Appointment[]) => {
    const appointmentIds = rows
      .filter((item) => String(item.consultation_mode || "").toLowerCase() === "video")
      .map((item) => String(item.id))
      .join(",");

    if (!appointmentIds) {
      setSessionsByAppointment({});
      return;
    }

    const response = await fetch(
      `${API_ROOT}/video-payments?appointment_ids=${encodeURIComponent(appointmentIds)}`,
      { headers: { Authorization: `Bearer ${token}` } },
    );
    const result = await response.json().catch(() => ({}));
    if (!response.ok || !result?.success) {
      throw new Error(result?.message || "Failed to load payment sessions");
    }
    const rowsData = normalizeRows<PaymentSession>(result?.data);
    const nextMap = rowsData.reduce<Record<string, PaymentSession>>((acc, item) => {
      acc[String(item.appointment_id)] = item;
      return acc;
    }, {});
    setSessionsByAppointment(nextMap);
  };

  const refreshAll = async () => {
    setLoading(true);
    try {
      const rows = await fetchAppointments();
      await Promise.all([fetchWallet(), fetchSessions(rows)]);
    } catch (error) {
      toast({
        title: "Unable to load video services",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!token) return;
    void refreshAll();
  }, [token]);

  const openQuote = async (appointment: Appointment, method: "wallet" | "upi" | "card" | "net_banking") => {
    try {
      setActionLoadingId(String(appointment.id));
      const response = await fetch(
        `${API_ROOT}/video-payments/quote?appointment_id=${encodeURIComponent(String(appointment.id))}`,
        { headers: { Authorization: `Bearer ${token}` } },
      );
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result?.success) {
        throw new Error(result?.message || "Failed to load payment quote");
      }
      setSelectedAppointment(appointment);
      setSelectedQuote(result.data?.quote || null);
      setPaymentMethod(method);
      setPaymentGatewayRef("");
      setQuoteOpen(true);
    } catch (error) {
      toast({
        title: "Unable to open payment",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setActionLoadingId(null);
    }
  };

  const confirmPayment = async () => {
    if (!selectedAppointment || !selectedQuote) return;
    try {
      setSaving(true);
      const response = await fetch(`${API_ROOT}/video-payments/confirm`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          appointment_id: selectedAppointment.id,
          payment_method: paymentMethod,
          payment_gateway_ref: paymentMethod === "upi" ? paymentGatewayRef : undefined,
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result?.success) {
        throw new Error(result?.message || "Payment confirmation failed");
      }
      toast({
        title: "Payment confirmed",
        description: "Consultation payment completed. You can join the call now.",
      });
      setQuoteOpen(false);
      await refreshAll();
    } catch (error) {
      toast({
        title: "Payment failed",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const rechargeWallet = async () => {
    const amount = Number(rechargeAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      toast({
        title: "Invalid amount",
        description: "Please enter a valid recharge amount.",
        variant: "destructive",
      });
      return;
    }

    if (!token) {
      toast({
        title: "Login required",
        description: "Please login again to recharge your wallet.",
        variant: "destructive",
      });
      return;
    }

    try {
      setSaving(true);
      await startPatientWalletRecharge({
        amount,
        token,
        patientName: user?.full_name,
        patientEmail: user?.email,
        patientPhone: user?.phone,
        onSuccess: async ({ balance }) => {
          setWalletBalance(balance);
          setRechargeOpen(false);
          toast({
            title: "Wallet recharged",
            description: "Wallet balance updated successfully.",
          });
          await refreshAll();
        },
      });
    } catch (error) {
      toast({
        title: "Recharge failed",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const startCall = async (appointment: Appointment) => {
    try {
      setActionLoadingId(String(appointment.id));
      const videoRoomId = String(appointment.video_room_id || "").trim();
      navigate(
        `/appointments/video-call/${appointment.id}${
          videoRoomId ? `?roomId=${encodeURIComponent(videoRoomId)}` : ""
        }`,
      );
    } catch (error) {
      toast({
        title: "Call could not start",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setActionLoadingId(null);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Video className="h-5 w-5 text-primary" />
              Patient Video Services
            </CardTitle>
            <CardDescription>Manage your video consultation payments and calls.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-3">
            <div className="rounded-xl border p-4">
              <p className="text-sm text-muted-foreground">Wallet Balance</p>
              <p className="mt-2 flex items-center text-2xl font-semibold">
                <Wallet className="mr-2 h-5 w-5 text-primary" />
                {formatMoney(walletBalance)}
              </p>
            </div>
            <div className="rounded-xl border p-4">
              <p className="text-sm text-muted-foreground">Active Video Appointments</p>
              <p className="mt-2 text-2xl font-semibold">{activeAppointments.length}</p>
            </div>
            <div className="rounded-xl border p-4">
              <p className="text-sm text-muted-foreground">Completed Calls</p>
              <p className="mt-2 text-2xl font-semibold">{historyAppointments.length}</p>
            </div>
          </CardContent>
        </Card>

        <Tabs defaultValue="calls" className="space-y-4">
          <TabsList>
            <TabsTrigger value="calls">Video Calls</TabsTrigger>
            <TabsTrigger value="history">History</TabsTrigger>
            <TabsTrigger value="wallet">Wallet</TabsTrigger>
          </TabsList>

          <TabsContent value="calls" className="space-y-4">
            {loading ? (
              <div className="flex items-center gap-2 rounded-xl border border-dashed p-6 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading video appointments...
              </div>
            ) : activeAppointments.length === 0 ? (
              <div className="rounded-xl border border-dashed p-6 text-sm text-muted-foreground">
                No active video appointments found.
              </div>
            ) : (
              <Card>
                <CardContent className="p-0">
                  <div className="overflow-x-auto rounded-2xl border border-border">
                    <table className="min-w-full border-separate border-spacing-0">
                      <thead className="bg-muted/40 text-left text-sm font-medium text-muted-foreground">
                        <tr>
                          <th className="whitespace-nowrap px-4 py-3">Doctor</th>
                          <th className="whitespace-nowrap px-4 py-3">Status</th>
                          <th className="whitespace-nowrap px-4 py-3">Payment</th>
                          <th className="whitespace-nowrap px-4 py-3">Date & Time</th>
                          <th className="whitespace-nowrap px-4 py-3">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {activePagination.paginatedItems.map((appointment) => {
                          const session = sessionsByAppointment[String(appointment.id)];
                          const isPaymentReady = ["confirmed", "in_call", "completed"].includes(
                            String(session?.status || "").toLowerCase(),
                          );

                          return (
                            <tr key={appointment.id} className="border-t border-border bg-background">
                              <td className="px-4 py-4 align-top">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-semibold text-foreground">
                                    {appointment.doctor_name || "Doctor"}
                                  </span>
                                  <Badge variant="outline">#{appointment.id}</Badge>
                                </div>
                                <p className="mt-1 text-sm text-muted-foreground">
                                  {appointment.clinic_name || "Clinic"}
                                </p>
                                <p className="mt-1 text-sm text-muted-foreground">
                                  {appointment.reason || "Video consultation"}
                                </p>
                              </td>
                              <td className="px-4 py-4 align-top">
                                <Badge>{appointment.status || "approved"}</Badge>
                              </td>
                              <td className="px-4 py-4 align-top text-sm text-muted-foreground">
                                {isPaymentReady ? "Ready" : "Pending"}
                              </td>
                              <td className="px-4 py-4 align-top text-sm text-muted-foreground">
                                {formatDateTime(appointment)}
                              </td>
                              <td className="px-4 py-4 align-top">
                                <Button
                                  onClick={() => void startCall(appointment)}
                                  disabled={actionLoadingId === String(appointment.id)}
                                >
                                  {actionLoadingId === String(appointment.id) ? (
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                  ) : (
                                    <PhoneCall className="mr-2 h-4 w-4" />
                                  )}
                                  Join Call
                                </Button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  <ListPagination
                    currentPage={activePagination.currentPage}
                    itemLabel="appointments"
                    onPageChange={activePagination.setCurrentPage}
                    onPageSizeChange={activePagination.setPageSize}
                    pageSize={activePagination.pageSize}
                    totalItems={activeAppointments.length}
                  />
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="history" className="space-y-4">
            <Card>
              <CardContent className="p-0">
                <div className="overflow-x-auto rounded-2xl border border-border">
                  <table className="min-w-full border-separate border-spacing-0">
                    <thead className="bg-muted/40 text-left text-sm font-medium text-muted-foreground">
                      <tr>
                        <th className="whitespace-nowrap px-4 py-3">Doctor</th>
                        <th className="whitespace-nowrap px-4 py-3">Clinic</th>
                        <th className="whitespace-nowrap px-4 py-3">Date & Time</th>
                        <th className="whitespace-nowrap px-4 py-3">Final Payment</th>
                      </tr>
                    </thead>
                    <tbody>
                      {historyPagination.paginatedItems.map((appointment) => {
                        const session = sessionsByAppointment[String(appointment.id)];
                        return (
                          <tr key={appointment.id} className="border-t border-border bg-background">
                            <td className="px-4 py-4 align-top">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-semibold text-foreground">
                                  {appointment.doctor_name || "Doctor"}
                                </span>
                                <Badge variant="outline">#{appointment.id}</Badge>
                                <Badge>{appointment.status || "completed"}</Badge>
                              </div>
                            </td>
                            <td className="px-4 py-4 align-top text-sm text-muted-foreground">
                              {appointment.clinic_name || "Clinic"}
                            </td>
                            <td className="px-4 py-4 align-top text-sm text-muted-foreground">
                              {formatDateTime(appointment)}
                            </td>
                            <td className="px-4 py-4 align-top text-sm text-muted-foreground">
                              {formatMoney(Number(session?.final_amount || 0))}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <ListPagination
                  currentPage={historyPagination.currentPage}
                  itemLabel="calls"
                  onPageChange={historyPagination.setCurrentPage}
                  onPageSizeChange={historyPagination.setPageSize}
                  pageSize={historyPagination.pageSize}
                  totalItems={historyAppointments.length}
                />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="wallet">
            <Card>
              <CardHeader>
                <CardTitle>Wallet</CardTitle>
                <CardDescription>Top up your wallet to pay consultation fees.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-lg font-semibold">Available Balance: {formatMoney(walletBalance)}</p>
                <Button onClick={() => setRechargeOpen(true)}>
                  <IndianRupee className="mr-2 h-4 w-4" />
                  Recharge via UPI
                </Button>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        <Dialog open={quoteOpen} onOpenChange={setQuoteOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Confirm Video Payment</DialogTitle>
              <DialogDescription>
                This consultation uses a fixed fee. The fee is deducted when the call starts.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="rounded-xl border p-4 text-sm">
                <div className="flex justify-between"><span>Billing Model</span><span>{selectedQuote?.billing_model}</span></div>
                <div className="mt-2 flex justify-between"><span>Quoted Amount</span><span>{formatMoney(Number(selectedQuote?.quoted_amount || 0))}</span></div>
                <div className="mt-2 flex justify-between"><span>Wallet Balance</span><span>{formatMoney(walletBalance)}</span></div>
              </div>
              <div className="space-y-2">
                <Label>Payment Method</Label>
                <div className="flex gap-2">
                  <Button type="button" variant={paymentMethod === "wallet" ? "default" : "outline"} onClick={() => setPaymentMethod("wallet")}>Wallet</Button>
                  <Button
                    type="button"
                    variant={paymentMethod === "upi" ? "default" : "outline"}
                    onClick={() => setPaymentMethod("upi")}
                  >
                    UPI
                  </Button>
                  <Button
                    type="button"
                    variant={paymentMethod === "card" ? "default" : "outline"}
                    onClick={() => setPaymentMethod("card")}
                  >
                    Card
                  </Button>
                  <Button
                    type="button"
                    variant={paymentMethod === "net_banking" ? "default" : "outline"}
                    onClick={() => setPaymentMethod("net_banking")}
                  >
                    Net Banking
                  </Button>
                </div>
              </div>
              {paymentMethod !== "wallet" ? (
                <div className="space-y-2">
                  <Label htmlFor="payment_gateway_ref">
                    {paymentMethod === "upi"
                      ? "UPI Reference"
                      : paymentMethod === "card"
                        ? "Card Payment Reference"
                        : "Net Banking Reference"}
                  </Label>
                  <Input
                    id="payment_gateway_ref"
                    value={paymentGatewayRef}
                    onChange={(event) => setPaymentGatewayRef(event.target.value)}
                    placeholder="Enter payment transaction/reference id"
                  />
                </div>
              ) : null}
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setQuoteOpen(false)}>Cancel</Button>
                <Button onClick={() => void confirmPayment()} disabled={saving}>
                  {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                  Confirm Payment
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        <Dialog open={rechargeOpen} onOpenChange={setRechargeOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Recharge Wallet</DialogTitle>
              <DialogDescription>Pay securely with Razorpay using UPI, card, or net banking.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="recharge_amount">Amount</Label>
                <Input id="recharge_amount" type="number" min="1" value={rechargeAmount} onChange={(event) => setRechargeAmount(event.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Secure online payment</Label>
                <p className="rounded-xl border bg-muted/40 px-3 py-3 text-sm text-muted-foreground">
                  Checkout me payment complete hote hi wallet automatically update ho jayega.
                </p>
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setRechargeOpen(false)}>Cancel</Button>
                <Button onClick={() => void rechargeWallet()} disabled={saving}>
                  {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                  Recharge
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
