import { ReactNode, createContext, useContext, useEffect, useRef, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Sidebar } from "./Sidebar";
import { ArrowLeft, CalendarDays, Check, ChevronDown, CreditCard, Crown, IndianRupee, KeyRound, Landmark, Loader2, LogOut, Menu, Plus, ShieldCheck, Smartphone, Sparkles, UserRound, Video, WalletCards } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import NotificationDialog from "../dashboard/NotificationDialog";
import { API_ROOT } from "@/config/api";
import { SidebarProvider } from "@/context/SidebarContext";
import { useSidebarToggle } from "@/hooks/useSidebarToggle";
import { normalizeAppRole } from "@/constants/roles";
import { startPatientWalletRecharge, type WalletRechargePaymentMethod } from "@/lib/patientWalletRecharge";
import { fetchProviderWalletSummary } from "@/features/provider-wallet/services/providerWalletApi";
import { fetchMyClinics } from "@/services/api/clinics/myClinics";

interface DashboardLayoutProps {
  children: ReactNode;
}

type ClinicPlanDetails = {
  id?: string | number;
  name?: string;
  plan_id?: string | number | null;
  plan_name?: string | null;
  plan_type?: string | null;
  billing_cycle?: string | null;
  plan_started_at?: string | null;
  plan_ends_at?: string | null;
  plan_status?: string | null;
  plan_price?: string | number | null;
};

type PatientWalletPayoutMethod = "bank_transfer" | "upi";

type PatientWalletPayoutRequest = {
  id: number;
  requested_amount: number;
  payout_method: PatientWalletPayoutMethod;
  request_status: string;
  bank_account_number?: string | null;
  upi_id?: string | null;
  requested_at: string;
};

function PlanDetailItem({ label, value }: { label: string; value?: ReactNode }) {
  return (
    <div className="animate-in fade-in slide-in-from-bottom-2 space-y-1 duration-500">
      <p className="text-xs font-bold tracking-wide text-foreground/80">{label}</p>
      <div className="text-sm font-normal text-muted-foreground sm:text-[15px]">
        {value === null || value === undefined || value === "" ? "—" : value}
      </div>
    </div>
  );
}

const DashboardShellContext = createContext(false);



// Helper function to get auth token
const getAuthToken = () =>
  sessionStorage.getItem("token") ||
  sessionStorage.getItem("accessToken") ||
  sessionStorage.getItem("authToken");

const formatWalletBalance = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number.isFinite(value) ? value : 0);

const walletPaymentMethods: Array<{
  value: WalletRechargePaymentMethod;
  label: string;
  description: string;
  icon: typeof Smartphone;
}> = [
  { value: "upi", label: "UPI", description: "Any UPI app", icon: Smartphone },
  { value: "card", label: "Card", description: "Credit or debit", icon: CreditCard },
  { value: "netbanking", label: "Net banking", description: "All major banks", icon: Landmark },
  { value: "wallet", label: "Mobile wallet", description: "Supported wallets", icon: WalletCards },
];

export function DashboardLayout({ children }: DashboardLayoutProps) {
  const insideDashboardShell = useContext(DashboardShellContext);

  // Route pages historically include their own DashboardLayout. When rendered
  // inside the persistent route shell, only render their page content.
  if (insideDashboardShell) {
    return <>{children}</>;
  }

  return (
    <DashboardShellContext.Provider value>
      <SidebarProvider>
        <DashboardLayoutContent>{children}</DashboardLayoutContent>
      </SidebarProvider>
    </DashboardShellContext.Provider>
  );
}

function DashboardLayoutContent({ children }: DashboardLayoutProps) {
  const { isAuthenticated, logout, user, role, activeClinicId, activeClinic } = useAuth();
  const isClinicAdmin = normalizeAppRole(role) === "clinic_admin";
  const isLabTechnician = normalizeAppRole(role) === "lab_technician";
  const isPatient = normalizeAppRole(role) === "patient";
  const isDoctor = normalizeAppRole(role) === "doctor";
  const isIndependentDoctor =
    isDoctor &&
    String((user as { doctor_type?: string } | null)?.doctor_type || "")
      .trim()
      .toLowerCase() === "independent_doctor";
  const isProviderWalletUser = isClinicAdmin || isIndependentDoctor;

  const { isSidebarOpen, toggleSidebar } = useSidebarToggle();
  const [profilePhotoUrl, setProfilePhotoUrl] = useState<string>("");
  const [profileFullName, setProfileFullName] = useState<string>("");
  const [canManageVideoCalling, setCanManageVideoCalling] = useState(false);
  const [isVideoCallingEnabled, setIsVideoCallingEnabled] = useState(false);
  const [isUpdatingVideoCalling, setIsUpdatingVideoCalling] = useState(false);
  const [isLoadingPhoto, setIsLoadingPhoto] = useState(true);
  const [photoError, setPhotoError] = useState(false);
  const [isPlanDialogOpen, setIsPlanDialogOpen] = useState(false);
  const [isPlanLoading, setIsPlanLoading] = useState(false);
  const [planDetails, setPlanDetails] = useState<ClinicPlanDetails | null>(null);
  const [planError, setPlanError] = useState("");
  const [walletBalance, setWalletBalance] = useState(0);
  const [isWalletLoading, setIsWalletLoading] = useState(false);
  const [providerWalletBalance, setProviderWalletBalance] = useState<number | null>(null);
  const [isProviderWalletLoading, setIsProviderWalletLoading] = useState(false);
  const [isWalletDialogOpen, setIsWalletDialogOpen] = useState(false);
  const [walletDialogMode, setWalletDialogMode] =
    useState<"recharge" | "transfer">("recharge");
  const [walletRechargeAmount, setWalletRechargeAmount] = useState("500");
  const [walletAmountTouched, setWalletAmountTouched] = useState(false);
  const [walletPaymentMethod, setWalletPaymentMethod] =
    useState<WalletRechargePaymentMethod>("upi");
  const [isWalletRecharging, setIsWalletRecharging] = useState(false);
  const [walletTransferAmount, setWalletTransferAmount] = useState("");
  const [walletTransferMethod, setWalletTransferMethod] =
    useState<PatientWalletPayoutMethod>("bank_transfer");
  const [walletTransferAccountName, setWalletTransferAccountName] =
    useState("");
  const [walletTransferAccountNumber, setWalletTransferAccountNumber] =
    useState("");
  const [walletTransferIfsc, setWalletTransferIfsc] = useState("");
  const [walletTransferUpiId, setWalletTransferUpiId] = useState("");
  const [walletTransferError, setWalletTransferError] = useState("");
  const [isWalletTransferSubmitting, setIsWalletTransferSubmitting] =
    useState(false);
  const [walletPayoutRequests, setWalletPayoutRequests] = useState<
    PatientWalletPayoutRequest[]
  >([]);
  const objectUrlRef = useRef<string>("");
  const navigate = useNavigate();
  const location = useLocation();
  const navigationState = location.state as {
    fromDashboard?: boolean;
    fromClinicManagement?: boolean;
    clinicManagementFromDashboard?: boolean;
  } | null;
  const showBackToClinicManagement =
    location.pathname !== "/clinics" &&
    Boolean(navigationState?.fromClinicManagement);
  const showBackToDashboard =
    location.pathname !== "/dashboard" &&
    !showBackToClinicManagement &&
    Boolean(navigationState?.fromDashboard);

  useEffect(() => {
    if (isAuthenticated) {
      void fetchProfilePhoto();
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated || !isPatient) {
      setWalletBalance(0);
      setWalletPayoutRequests([]);
      return;
    }

    let cancelled = false;
    const loadWalletBalance = async () => {
      setIsWalletLoading(true);
      try {
        const token = getAuthToken();
        const [balanceResponse, payoutResponse] = await Promise.all([
          fetch(`${API_ROOT}/wallet/balance`, {
            headers: token ? { Authorization: `Bearer ${token}` } : {},
          }),
          fetch(`${API_ROOT}/wallet/payout-requests?page=1&limit=5`, {
            headers: token ? { Authorization: `Bearer ${token}` } : {},
          }),
        ]);
        const balanceResult = await balanceResponse.json().catch(() => ({}));
        const payoutResult = await payoutResponse.json().catch(() => ({}));
        if (!balanceResponse.ok) {
          throw new Error(
            balanceResult?.message || "Unable to load wallet balance",
          );
        }
        if (!cancelled) {
          setWalletBalance(Number(balanceResult?.data?.balance || 0));
          setWalletPayoutRequests(
            Array.isArray(payoutResult?.data?.data)
              ? payoutResult.data.data.map((item: any) => ({
                  id: Number(item?.id || 0),
                  requested_amount: Number(item?.requested_amount || 0),
                  payout_method: item?.payout_method || "bank_transfer",
                  request_status: String(item?.request_status || "pending"),
                  bank_account_number: item?.bank_account_number || null,
                  upi_id: item?.upi_id || null,
                  requested_at: String(item?.requested_at || ""),
                }))
              : [],
          );
        }
      } catch (error) {
        if (!cancelled) {
          console.warn("Unable to load patient wallet balance.", error);
        }
      } finally {
        if (!cancelled) setIsWalletLoading(false);
      }
    };

    void loadWalletBalance();
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, isPatient, user?.id]);

  useEffect(() => {
    if (!isAuthenticated || !isProviderWalletUser) {
      setProviderWalletBalance(null);
      return;
    }

    let cancelled = false;
    const loadProviderWallet = async () => {
      setIsProviderWalletLoading(true);
      try {
        const summary = await fetchProviderWalletSummary();
        if (!cancelled) {
          setProviderWalletBalance(summary.available_balance);
        }
      } catch (error) {
        if (!cancelled) {
          console.warn("Unable to load provider wallet summary.", error);
        }
      } finally {
        if (!cancelled) setIsProviderWalletLoading(false);
      }
    };

    void loadProviderWallet();

    const handleProviderWalletUpdated = (event: Event) => {
      const detail = (
        event as CustomEvent<{ available_balance?: number }>
      ).detail;
      if (typeof detail?.available_balance === "number") {
        setProviderWalletBalance(detail.available_balance);
      } else {
        void loadProviderWallet();
      }
    };

    window.addEventListener(
      "orbodoc:provider-wallet-updated",
      handleProviderWalletUpdated,
    );
    return () => {
      cancelled = true;
      window.removeEventListener(
        "orbodoc:provider-wallet-updated",
        handleProviderWalletUpdated,
      );
    };
  }, [isAuthenticated, isProviderWalletUser, user?.id, location.pathname]);

  useEffect(() => {
    const handleProfileUpdated = (event: Event) => {
      const detail = (
        event as CustomEvent<{ isVideoCallingEnabled?: boolean }>
      ).detail;
      if (typeof detail?.isVideoCallingEnabled === "boolean") {
        setIsVideoCallingEnabled(detail.isVideoCallingEnabled);
        return;
      }
      setIsLoadingPhoto(true);
      void fetchProfilePhoto();
    };
    window.addEventListener("orbodoc:profile-updated", handleProfileUpdated);
    return () => window.removeEventListener("orbodoc:profile-updated", handleProfileUpdated);
  }, [user]);

  useEffect(() => {
    if (!isAuthenticated || !isClinicAdmin) {
      setPlanDetails(null);
      setPlanError("");
      return;
    }

    let cancelled = false;
    const loadPlanDetails = async () => {
      setIsPlanLoading(true);
      setPlanError("");
      try {
        const clinics = (await fetchMyClinics()) as ClinicPlanDetails[];
        const selectedClinicId = String(
          activeClinicId ?? activeClinic?.id ?? user?.clinic_id ?? user?.clinicId ?? "",
        );
        const selectedClinic =
          clinics.find((clinic: ClinicPlanDetails) => String(clinic.id) === selectedClinicId) ??
          clinics[0] ??
          null;

        if (!cancelled) setPlanDetails(selectedClinic);
      } catch (error) {
        if (!cancelled) {
          setPlanDetails(null);
          setPlanError(error instanceof Error ? error.message : "Unable to load plan details");
        }
      } finally {
        if (!cancelled) setIsPlanLoading(false);
      }
    };

    void loadPlanDetails();
    return () => {
      cancelled = true;
    };
  }, [activeClinic?.id, activeClinicId, isAuthenticated, isClinicAdmin, user?.clinicId, user?.clinic_id]);

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = "";
      }
    };
  }, []);

  const fetchProfilePhoto = async () => {
    const token = getAuthToken();
    setProfileFullName(user?.full_name || "");

    if (!token) {
      setIsLoadingPhoto(false);
      return;
    }

    try {
      const response = await fetch(`${API_ROOT}/auth/profile`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      if (result.success && result.data.user) {
        const profileUser = result.data.user;
        setProfileFullName(profileUser.full_name || "");
        setCanManageVideoCalling(
          String(profileUser.role_name || "").trim().toLowerCase() === "doctor" ||
            Number(profileUser.is_doctor || 0) === 1,
        );
        setIsVideoCallingEnabled(
          Number(profileUser.is_video_enabled || 0) === 1,
        );
        const photoUrl = profileUser.profile_photo_url;
        if (photoUrl && !["null", "undefined"].includes(String(photoUrl).trim().toLowerCase())) {
          await loadProfilePhoto(photoUrl, token);
        } else {
          setPhotoError(true);
          setIsLoadingPhoto(false);
        }
      } else {
        setPhotoError(true);
        setIsLoadingPhoto(false);
      }
    } catch (error) {
      console.error("Error fetching profile:", error);
      setPhotoError(true);
      setIsLoadingPhoto(false);
    }
  };

  const handleVideoCallingChange = async (enabled: boolean) => {
    if (isUpdatingVideoCalling) return;

    const authToken = getAuthToken();
    if (!authToken) {
      toast({
        title: "Unable to update video calling",
        description: "Your session is unavailable. Please login again.",
        variant: "destructive",
      });
      return;
    }

    setIsUpdatingVideoCalling(true);
    try {
      const response = await fetch(`${API_ROOT}/auth/profile`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${authToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ is_video_enabled: enabled ? 1 : 0 }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result?.success) {
        throw new Error(
          result?.message || "Failed to update video calling availability",
        );
      }

      setIsVideoCallingEnabled(enabled);
      window.dispatchEvent(
        new CustomEvent("orbodoc:profile-updated", {
          detail: { isVideoCallingEnabled: enabled },
        }),
      );
      toast({
        title: enabled ? "Video calling enabled" : "Video calling disabled",
        description: enabled
          ? "Patients can now book video consultations with you."
          : "Video consultation booking is now unavailable.",
      });
    } catch (error) {
      toast({
        title: "Unable to update video calling",
        description:
          error instanceof Error
            ? error.message
            : "Failed to update video calling availability",
        variant: "destructive",
      });
    } finally {
      setIsUpdatingVideoCalling(false);
    }
  };

  const loadProfilePhoto = async (photoPath: string, token: string) => {
    try {
      setPhotoError(false);

      // Check if it's a full URL or data URL
      if (
        /^https?:\/\//i.test(photoPath) ||
        /^(data:image\/|blob:)/i.test(photoPath)
      ) {
        setProfilePhotoUrl(photoPath);
        setIsLoadingPhoto(false);
        return;
      }

      // Fetch the photo from backend
      const response = await fetch(`${API_ROOT}/staff/view-photo`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ profile_photo_url: photoPath }),
      });

      if (!response.ok) {
        setProfilePhotoUrl("");
        setPhotoError(true);
        setIsLoadingPhoto(false);
        return;
      }

      const photoBlob = await response.blob();
      if (!photoBlob.size) {
        setProfilePhotoUrl("");
        setPhotoError(true);
        setIsLoadingPhoto(false);
        return;
      }

      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
      }

      const objectUrl = URL.createObjectURL(photoBlob);
      objectUrlRef.current = objectUrl;
      setProfilePhotoUrl(objectUrl);
      setIsLoadingPhoto(false);
    } catch (error) {
      console.warn("Profile photo unavailable, using initials fallback.", error);
      setProfilePhotoUrl("");
      setPhotoError(true);
      setIsLoadingPhoto(false);
    }
  };

  const handleWalletRecharge = async () => {
    const amount = Number(walletRechargeAmount);
    setWalletAmountTouched(true);
    if (!Number.isFinite(amount) || amount <= 0) {
      toast({
        title: "Enter a valid amount",
        description: "Recharge amount must be greater than zero.",
        variant: "destructive",
      });
      return;
    }

    const token = getAuthToken();
    if (!token) {
      toast({
        title: "Login required",
        description: "Please login again to recharge your wallet.",
        variant: "destructive",
      });
      return;
    }

    setIsWalletRecharging(true);
    setIsWalletDialogOpen(false);
    try {
      await startPatientWalletRecharge({
        amount,
        paymentMethod: walletPaymentMethod,
        token,
        patientName: user?.full_name,
        patientEmail: (user as { email?: string | null } | null)?.email,
        patientPhone:
          (user as { phone?: string | null; mobile?: string | null } | null)
            ?.phone ||
          (user as { phone?: string | null; mobile?: string | null } | null)
            ?.mobile,
        onSuccess: async ({ balance }) => {
          setWalletBalance(balance);
          setWalletAmountTouched(false);
          setIsWalletDialogOpen(false);
          toast({
            title: "Wallet recharged",
            description: `${formatWalletBalance(amount)} added successfully.`,
          });
        },
      });
    } catch (error) {
      setIsWalletDialogOpen(true);
      toast({
        title: "Recharge failed",
        description:
          error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsWalletRecharging(false);
    }
  };

  const resetWalletTransferForm = () => {
    setWalletTransferAmount("");
    setWalletTransferMethod("bank_transfer");
    setWalletTransferAccountName("");
    setWalletTransferAccountNumber("");
    setWalletTransferIfsc("");
    setWalletTransferUpiId("");
    setWalletTransferError("");
  };

  const handleWalletTransferRequest = async () => {
    const amount = Number(walletTransferAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setWalletTransferError("Enter a valid transfer amount.");
      return;
    }
    if (amount > walletBalance) {
      setWalletTransferError("Transfer amount is greater than wallet balance.");
      return;
    }
    if (
      walletTransferMethod === "bank_transfer" &&
      (!walletTransferAccountName.trim() ||
        !walletTransferAccountNumber.trim() ||
        !walletTransferIfsc.trim())
    ) {
      setWalletTransferError(
        "Account holder name, bank account number, and IFSC are required.",
      );
      return;
    }
    if (walletTransferMethod === "upi" && !walletTransferUpiId.trim()) {
      setWalletTransferError("UPI ID is required.");
      return;
    }

    const token = getAuthToken();
    if (!token) {
      setWalletTransferError("Please login again to continue.");
      return;
    }

    setIsWalletTransferSubmitting(true);
    setWalletTransferError("");
    try {
      const response = await fetch(`${API_ROOT}/wallet/payout-requests`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          amount,
          payout_method: walletTransferMethod,
          account_holder_name: walletTransferAccountName.trim(),
          bank_account_number: walletTransferAccountNumber.trim(),
          ifsc_code: walletTransferIfsc.trim().toUpperCase(),
          upi_id: walletTransferUpiId.trim(),
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result?.success) {
        throw new Error(result?.message || "Failed to create transfer request");
      }

      setWalletBalance(Number(result?.data?.balance || 0));
      resetWalletTransferForm();
      setWalletDialogMode("transfer");
      toast({
        title: "Transfer request submitted",
        description:
          "Your wallet transfer request has been created successfully.",
      });

      const payoutResponse = await fetch(
        `${API_ROOT}/wallet/payout-requests?page=1&limit=5`,
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      const payoutResult = await payoutResponse.json().catch(() => ({}));
      if (payoutResponse.ok && Array.isArray(payoutResult?.data?.data)) {
        setWalletPayoutRequests(
          payoutResult.data.data.map((item: any) => ({
            id: Number(item?.id || 0),
            requested_amount: Number(item?.requested_amount || 0),
            payout_method: item?.payout_method || "bank_transfer",
            request_status: String(item?.request_status || "pending"),
            bank_account_number: item?.bank_account_number || null,
            upi_id: item?.upi_id || null,
            requested_at: String(item?.requested_at || ""),
          })),
        );
      }
    } catch (error) {
      setWalletTransferError(
        error instanceof Error
          ? error.message
          : "Failed to create transfer request",
      );
    } finally {
      setIsWalletTransferSubmitting(false);
    }
  };

  const getInitials = (name: string) => {
    if (!name) return "U";
    return name
      .split(" ")
      .map((part) => part[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const walletAmountError = !walletRechargeAmount.trim()
    ? "Recharge amount is required."
    : !Number.isFinite(Number(walletRechargeAmount)) ||
        Number(walletRechargeAmount) <= 0
      ? "Enter an amount greater than zero."
      : "";
  if (!isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="h-screen overflow-hidden bg-background supports-[height:100dvh]:h-dvh">
      <Sidebar />

      <div
        className={`min-w-0 flex h-screen min-h-0 w-full max-w-full flex-col overflow-hidden transition-[margin,width] duration-200 ease-out supports-[height:100dvh]:h-dvh ${
          isSidebarOpen
            ? "lg:ml-[280px] lg:w-[calc(100%_-_280px)]"
            : "lg:ml-[88px] lg:w-[calc(100%_-_88px)]"
        }`}
      >
        {/* Top Header */}
        <header
          className={`fixed right-0 top-0 z-40 border-b border-border bg-background/90 backdrop-blur-md transition-[left] duration-200 ease-out ${
            isSidebarOpen ? "left-0 lg:left-[280px]" : "left-0 lg:left-[88px]"
          }`}
        >
          <div className="flex items-center justify-between px-4 lg:px-6 py-3 lg:py-4">
            {/* Mobile Menu Button */}
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleSidebar}
              aria-label={isSidebarOpen ? "Close sidebar" : "Open sidebar"}
              aria-controls="app-sidebar-drawer"
              aria-expanded={isSidebarOpen}
              className="lg:hidden"
            >
              <Menu className="w-5 h-5" />
            </Button>

            <div className="lg:hidden" />

            <div className="flex items-center gap-2 lg:gap-3 ml-auto">
              {isClinicAdmin && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsPlanDialogOpen(true)}
                  className="h-10 gap-2 rounded-full border-amber-200 bg-gradient-to-r from-amber-50 to-orange-50 px-3 text-amber-800 shadow-sm transition-all hover:-translate-y-0.5 hover:border-amber-300 hover:shadow-md dark:border-amber-900/60 dark:from-amber-950/30 dark:to-orange-950/30 dark:text-amber-300"
                  aria-label="View subscription plan"
                >
                  {isPlanLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Crown className="h-4 w-4" />
                  )}
                  <span className="hidden max-w-28 truncate text-xs font-bold sm:inline">
                    {planDetails?.plan_name || "My Plan"}
                  </span>
                </Button>
              )}

              {isPatient && (
                <Button
                  type="button"
                  permissionIgnore
                  variant="outline"
                  onClick={() => setIsWalletDialogOpen(true)}
                  className="group relative h-11 overflow-hidden rounded-full border-emerald-200/80 bg-gradient-to-r from-emerald-50 via-teal-50 to-cyan-50 px-2.5 text-emerald-900 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-lg hover:shadow-emerald-500/15 dark:border-emerald-800/70 dark:from-emerald-950/50 dark:via-teal-950/40 dark:to-cyan-950/40 dark:text-emerald-100 sm:px-3.5"
                  aria-label="Recharge patient wallet"
                >
                  <span
                    aria-hidden="true"
                    className="absolute -right-5 -top-8 h-16 w-16 rounded-full bg-emerald-300/25 blur-xl transition-transform duration-500 group-hover:scale-150"
                  />
                  <span className="relative flex items-center gap-2">
                    <span className="relative flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-500/25">
                      <WalletCards className="h-4 w-4 transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110" />
                      <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full border-2 border-white bg-amber-400 text-amber-950 shadow-sm dark:border-slate-950">
                        <Plus className="h-2.5 w-2.5 stroke-[3]" />
                      </span>
                      <span className="absolute inset-0 -z-10 animate-ping rounded-full bg-emerald-400/25 [animation-duration:2.4s]" />
                    </span>
                    <span className="hidden text-left sm:block">
                      <span className="block text-[10px] font-semibold uppercase tracking-wide text-emerald-700/80 dark:text-emerald-300/80">
                        Wallet
                      </span>
                      <span className="block text-xs font-bold leading-tight">
                        {isWalletLoading
                          ? "Loading..."
                          : formatWalletBalance(walletBalance)}
                      </span>
                    </span>
                  </span>
                </Button>
              )}

              {isProviderWalletUser && (
                <Button
                  type="button"
                  permissionIgnore
                  variant="outline"
                  onClick={() => navigate("/wallet")}
                  className={`group relative h-11 overflow-hidden rounded-full border-emerald-200/80 bg-gradient-to-r from-emerald-50 via-teal-50 to-cyan-50 px-2.5 text-emerald-900 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-lg hover:shadow-emerald-500/15 dark:border-emerald-800/70 dark:from-emerald-950/50 dark:via-teal-950/40 dark:to-cyan-950/40 dark:text-emerald-100 sm:px-3.5 ${
                    location.pathname === "/wallet"
                      ? "border-emerald-500/80 ring-2 ring-emerald-500/20"
                      : ""
                  }`}
                  aria-label="View wallet"
                >
                  <span
                    aria-hidden="true"
                    className="absolute -right-5 -top-8 h-16 w-16 rounded-full bg-emerald-300/25 blur-xl transition-transform duration-500 group-hover:scale-150"
                  />
                  <span className="relative flex items-center gap-2">
                    <span className="relative flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-500/25">
                      <WalletCards className="h-4 w-4 transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110" />
                    </span>
                    <span className="hidden text-left sm:block">
                      <span className="block text-[10px] font-semibold uppercase tracking-wide text-emerald-700/80 dark:text-emerald-300/80">
                        Wallet
                      </span>
                      <span className="block text-xs font-bold leading-tight">
                        {isProviderWalletLoading
                          ? "Loading..."
                          : formatWalletBalance(providerWalletBalance ?? 0)}
                      </span>
                    </span>
                  </span>
                </Button>
              )}

              <NotificationDialog />

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="group ml-1 flex max-w-[280px] items-center gap-2 rounded-full border border-border/80 bg-background py-1.5 pl-1.5 pr-3 text-left shadow-sm outline-none transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/25 hover:shadow-md focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 data-[state=open]:border-primary/30 data-[state=open]:shadow-md"
                    aria-label="Open profile menu"
                  >
                    <div className="gradient-primary flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full shadow-sm ring-2 ring-transparent transition-all duration-200 group-hover:ring-primary/20">
                      {isLoadingPhoto ? (
                        <Loader2 className="h-4 w-4 animate-spin text-primary-foreground" />
                      ) : profilePhotoUrl && !photoError ? (
                        <img
                          src={profilePhotoUrl}
                          alt={profileFullName || "Profile"}
                          className="h-full w-full object-cover"
                          onError={() => setPhotoError(true)}
                        />
                      ) : (
                        <span className="text-sm font-semibold text-primary-foreground">
                          {getInitials(profileFullName || user.full_name || "")}
                        </span>
                      )}
                    </div>
                    <div className="hidden min-w-0 flex-1 pr-1 min-[480px]:block">
                      <p className="truncate text-sm font-semibold leading-tight text-foreground">
                        {profileFullName || user.full_name || "User"}
                      </p>
                      <p className="mt-0.5 text-[11px] leading-none text-muted-foreground">
                        Profile settings
                      </p>
                    </div>
                    <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 group-data-[state=open]:rotate-180 group-data-[state=open]:text-primary" />
                  </button>
                </DropdownMenuTrigger>

                <DropdownMenuContent
                  align="end"
                  sideOffset={10}
                  collisionPadding={16}
                  className="profile-menu-content w-[calc(100vw-2rem)] max-w-64 rounded-xl border-border/80 p-2 shadow-xl"
                >
                  <DropdownMenuLabel className="px-2 py-2.5 font-normal">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {profileFullName || user.full_name || "User"}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">Profile settings</p>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {canManageVideoCalling ? (
                    <>
                      <div className="grid grid-cols-[1rem_minmax(0,1fr)_auto] items-center gap-3 rounded-lg px-3 py-2.5">
                        <Video className={`h-4 w-4 ${isVideoCallingEnabled ? "text-teal-600" : "text-muted-foreground"}`} />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium">Video Calling</p>
                          <p className="text-xs text-muted-foreground">
                            {isVideoCallingEnabled ? "Enabled" : "Disabled"}
                          </p>
                        </div>
                        {isUpdatingVideoCalling ? (
                          <Loader2 className="h-4 w-4 animate-spin text-primary" />
                        ) : (
                          <Switch
                            checked={isVideoCallingEnabled}
                            onCheckedChange={handleVideoCallingChange}
                            disabled={isUpdatingVideoCalling}
                            aria-label="Toggle video calling availability"
                          />
                        )}
                      </div>
                      <DropdownMenuSeparator />
                    </>
                  ) : null}
                  <DropdownMenuItem
                    permissionIgnore
                    onSelect={() => navigate(isLabTechnician ? "/lab/management" : "/profile")}
                    className="profile-menu-item profile-menu-item--1 gap-3 rounded-lg px-3 py-2.5 font-medium"
                  >
                    <UserRound className="h-4 w-4 text-primary" />
                    {isLabTechnician ? "Edit Lab Profile" : "My Profile"}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    permissionIgnore
                    onSelect={() => navigate("/profile/password")}
                    className="profile-menu-item profile-menu-item--2 gap-3 rounded-lg px-3 py-2.5 font-medium"
                  >
                    <KeyRound className="h-4 w-4 text-amber-600" />
                    Change Password
                  </DropdownMenuItem>
                  {isClinicAdmin && (
                    <DropdownMenuItem
                      permissionIgnore
                      onSelect={() => setIsPlanDialogOpen(true)}
                      className="profile-menu-item profile-menu-item--3 gap-3 rounded-lg px-3 py-2.5 font-medium"
                    >
                      <Crown className="h-4 w-4 text-amber-600" />
                      My Plan
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    permissionIgnore
                    onSelect={() => {
                      logout();
                      navigate("/", { replace: true });
                    }}
                    className="profile-menu-item profile-menu-item--4 gap-3 rounded-lg px-3 py-2.5 font-medium text-destructive focus:bg-destructive/10 focus:text-destructive"
                  >
                    <LogOut className="h-4 w-4" />
                    Logout
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </header>

        {isPatient && (
          <Dialog
            open={isWalletDialogOpen}
            onOpenChange={(open) => {
              if (!isWalletRecharging) {
                setIsWalletDialogOpen(open);
                if (!open) {
                  setWalletAmountTouched(false);
                }
              }
            }}
          >
            <DialogContent className="max-h-[calc(100dvh-2rem)] max-w-lg gap-0 overflow-y-auto border border-border p-0 shadow-2xl [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <DialogHeader className="border-b bg-background px-4 pb-4 pt-5 text-left sm:px-6 sm:pb-5 sm:pt-6">
                <div className="mb-4 flex items-center justify-between gap-4">
                  <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-teal-50 text-teal-700 ring-1 ring-teal-100 dark:bg-teal-950/40 dark:text-teal-300 dark:ring-teal-900">
                    <WalletCards className="h-5 w-5" />
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-medium text-muted-foreground">Available balance</p>
                    <p className="text-xl font-bold text-foreground">{formatWalletBalance(walletBalance)}</p>
                  </div>
                </div>
                <DialogTitle className="text-xl font-bold">Recharge wallet</DialogTitle>
                <DialogDescription className="mt-1">
                  Choose an amount and your preferred payment method.
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-5 bg-background p-4 sm:p-6">
                <div className="grid grid-cols-2 gap-2 rounded-xl bg-muted/50 p-1">
                  <Button
                    type="button"
                    permissionIgnore
                    variant={walletDialogMode === "recharge" ? "default" : "ghost"}
                    onClick={() => setWalletDialogMode("recharge")}
                  >
                    Recharge
                  </Button>
                  <Button
                    type="button"
                    permissionIgnore
                    variant={walletDialogMode === "transfer" ? "default" : "ghost"}
                    onClick={() => setWalletDialogMode("transfer")}
                  >
                    Transfer
                  </Button>
                </div>

                {walletDialogMode === "recharge" ? (
                  <form
                    noValidate
                    className="space-y-5"
                    onSubmit={(event) => {
                      event.preventDefault();
                      void handleWalletRecharge();
                    }}
                  >
                    <div className="space-y-2">
                      <Label htmlFor="header_wallet_amount">
                        Recharge amount{" "}
                        <span className="text-destructive" aria-hidden="true">
                          *
                        </span>
                      </Label>
                      <div className="relative">
                        <IndianRupee className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                          id="header_wallet_amount"
                          type="number"
                          min="1"
                          step="1"
                          value={walletRechargeAmount}
                          onChange={(event) => {
                            const nextValue = event.target.value;
                            if (nextValue === "") {
                              setWalletRechargeAmount("");
                              return;
                            }
                            if (/^\d+$/.test(nextValue) && Number(nextValue) > 0) {
                              setWalletRechargeAmount(
                                nextValue.replace(/^0+/, "") || "",
                              );
                            }
                          }}
                          onKeyDown={(event) => {
                            if (["-", "+", "e", "E", ".", ","].includes(event.key)) {
                              event.preventDefault();
                            }
                          }}
                          onWheel={(event) => event.currentTarget.blur()}
                          onBlur={() => setWalletAmountTouched(true)}
                          aria-invalid={
                            walletAmountTouched && Boolean(walletAmountError)
                          }
                          aria-describedby={
                            walletAmountTouched && walletAmountError
                              ? "header_wallet_amount_error"
                              : undefined
                          }
                          required
                          className={`h-12 pl-8 text-lg font-semibold ${
                            walletAmountTouched && walletAmountError
                              ? "border-destructive focus-visible:ring-destructive"
                              : ""
                          }`}
                          placeholder="Enter amount"
                          autoFocus
                        />
                      </div>
                      {walletAmountTouched && walletAmountError ? (
                        <p
                          id="header_wallet_amount_error"
                          role="alert"
                          className="text-xs font-medium text-destructive"
                        >
                          {walletAmountError}
                        </p>
                      ) : null}
                      <div className="grid grid-cols-2 gap-2 min-[400px]:grid-cols-4">
                        {[500, 1000, 2000, 5000].map((amount) => (
                          <Button
                            key={amount}
                            type="button"
                            permissionIgnore
                            variant={
                              Number(walletRechargeAmount) === amount
                                ? "default"
                                : "outline"
                            }
                            className="h-9 px-2 text-xs"
                            onClick={() => {
                              setWalletRechargeAmount(String(amount));
                              setWalletAmountTouched(true);
                            }}
                          >
                            Rs {amount.toLocaleString("en-IN")}
                          </Button>
                        ))}
                      </div>
                    </div>

                    <fieldset className="space-y-2.5">
                      <legend className="text-sm font-medium text-foreground">
                        Payment method
                      </legend>
                      <div className="grid grid-cols-1 gap-2.5 min-[400px]:grid-cols-2">
                        {walletPaymentMethods.map(
                          ({ value, label, description, icon: Icon }) => {
                            const selected = walletPaymentMethod === value;
                            return (
                              <button
                                key={value}
                                type="button"
                                aria-pressed={selected}
                                onClick={() => setWalletPaymentMethod(value)}
                                className={`relative flex min-h-[74px] items-center gap-3 rounded-lg border p-3 text-left transition-colors ${
                                  selected
                                    ? "border-teal-600 bg-teal-50 text-teal-950 ring-1 ring-teal-600 dark:bg-teal-950/35 dark:text-teal-50"
                                    : "border-border bg-background text-foreground hover:border-teal-300 hover:bg-muted/40"
                                }`}
                              >
                                <span
                                  className={`grid h-9 w-9 shrink-0 place-items-center rounded-md ${
                                    selected
                                      ? "bg-teal-600 text-white"
                                      : "bg-muted text-muted-foreground"
                                  }`}
                                >
                                  <Icon className="h-4 w-4" />
                                </span>
                                <span className="min-w-0">
                                  <span className="block text-sm font-semibold">
                                    {label}
                                  </span>
                                  <span className="block text-xs text-muted-foreground">
                                    {description}
                                  </span>
                                </span>
                                {selected ? (
                                  <span className="absolute right-2 top-2 grid h-5 w-5 place-items-center rounded-full bg-teal-600 text-white">
                                    <Check className="h-3 w-3" />
                                  </span>
                                ) : null}
                              </button>
                            );
                          },
                        )}
                      </div>
                      <div className="flex items-start gap-2 rounded-lg bg-muted/50 px-3 py-2.5 text-xs leading-5 text-muted-foreground">
                        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
                        <p>
                          Razorpay securely processes the payment. Your wallet updates automatically after verification.
                        </p>
                      </div>
                    </fieldset>

                    <DialogFooter className="sticky bottom-0 -mx-4 border-t bg-background px-4 pb-1 pt-4 sm:-mx-6 sm:px-6 sm:justify-between">
                      <Button
                        type="button"
                        permissionIgnore
                        variant="outline"
                        disabled={isWalletRecharging}
                        onClick={() => {
                          setWalletAmountTouched(false);
                          setIsWalletDialogOpen(false);
                        }}
                      >
                        Cancel
                      </Button>
                      <Button
                        type="submit"
                        permissionIgnore
                        disabled={isWalletRecharging}
                        className="min-w-36 bg-teal-700 text-white hover:bg-teal-800"
                      >
                        {isWalletRecharging ? (
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        ) : (
                          <Plus className="mr-2 h-4 w-4" />
                        )}
                        {isWalletRecharging ? "Recharging..." : "Add Money"}
                      </Button>
                    </DialogFooter>
                  </form>
                ) : (
                  <div className="space-y-5">
                    <div className="space-y-2">
                      <Label htmlFor="wallet_transfer_amount">Transfer amount</Label>
                      <Input
                        id="wallet_transfer_amount"
                        type="number"
                        min="1"
                        step="1"
                        value={walletTransferAmount}
                        onChange={(event) => setWalletTransferAmount(event.target.value)}
                        placeholder="Enter transfer amount"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Transfer method</Label>
                      <div className="grid grid-cols-2 gap-2">
                        <Button
                          type="button"
                          permissionIgnore
                          variant={
                            walletTransferMethod === "bank_transfer"
                              ? "default"
                              : "outline"
                          }
                          onClick={() => setWalletTransferMethod("bank_transfer")}
                        >
                          Bank Transfer
                        </Button>
                        <Button
                          type="button"
                          permissionIgnore
                          variant={
                            walletTransferMethod === "upi"
                              ? "default"
                              : "outline"
                          }
                          onClick={() => setWalletTransferMethod("upi")}
                        >
                          UPI
                        </Button>
                      </div>
                    </div>

                    {walletTransferMethod === "bank_transfer" ? (
                      <div className="space-y-3">
                        <div className="space-y-1">
                          <Label htmlFor="wallet_transfer_account_name">
                            Account holder name
                          </Label>
                          <Input
                            id="wallet_transfer_account_name"
                            value={walletTransferAccountName}
                            onChange={(event) =>
                              setWalletTransferAccountName(event.target.value)
                            }
                            placeholder="Account holder name"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label htmlFor="wallet_transfer_account_number">
                            Bank account number
                          </Label>
                          <Input
                            id="wallet_transfer_account_number"
                            value={walletTransferAccountNumber}
                            onChange={(event) =>
                              setWalletTransferAccountNumber(event.target.value)
                            }
                            placeholder="Bank account number"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label htmlFor="wallet_transfer_ifsc">IFSC code</Label>
                          <Input
                            id="wallet_transfer_ifsc"
                            value={walletTransferIfsc}
                            onChange={(event) =>
                              setWalletTransferIfsc(
                                event.target.value.toUpperCase(),
                              )
                            }
                            placeholder="IFSC code"
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-1">
                        <Label htmlFor="wallet_transfer_upi">UPI ID</Label>
                        <Input
                          id="wallet_transfer_upi"
                          value={walletTransferUpiId}
                          onChange={(event) =>
                            setWalletTransferUpiId(event.target.value)
                          }
                          placeholder="name@bank"
                        />
                      </div>
                    )}

                    {walletTransferError ? (
                      <div className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
                        {walletTransferError}
                      </div>
                    ) : null}

                    <div className="space-y-2 rounded-xl border border-border/60 bg-muted/30 p-3">
                      <p className="text-sm font-semibold text-foreground">
                        Recent transfer requests
                      </p>
                      {walletPayoutRequests.length > 0 ? (
                        <div className="space-y-2">
                          {walletPayoutRequests.map((request) => (
                            <div
                              key={request.id}
                              className="flex items-center justify-between rounded-lg border border-border/60 bg-background px-3 py-2"
                            >
                              <div>
                                <p className="text-sm font-medium text-foreground">
                                  {formatWalletBalance(request.requested_amount)} via{" "}
                                  {request.payout_method === "upi"
                                    ? "UPI"
                                    : "Bank"}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  {request.payout_method === "upi"
                                    ? request.upi_id || "-"
                                    : request.bank_account_number
                                      ? `A/C ${request.bank_account_number}`
                                      : "-"}
                                </p>
                              </div>
                              <div className="text-right">
                                <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                                  {request.request_status}
                                </p>
                                <p className="text-[11px] text-muted-foreground">
                                  {request.requested_at
                                    ? new Intl.DateTimeFormat("en-IN", {
                                        dateStyle: "medium",
                                        timeStyle: "short",
                                      }).format(new Date(request.requested_at))
                                    : "-"}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-muted-foreground">
                          No transfer requests yet.
                        </p>
                      )}
                    </div>

                    <DialogFooter className="sticky bottom-0 -mx-4 border-t bg-background px-4 pb-1 pt-4 sm:-mx-6 sm:px-6 sm:justify-between">
                      <Button
                        type="button"
                        permissionIgnore
                        variant="outline"
                        disabled={isWalletTransferSubmitting}
                        onClick={() => {
                          resetWalletTransferForm();
                          setIsWalletDialogOpen(false);
                        }}
                      >
                        Cancel
                      </Button>
                      <Button
                        type="button"
                        permissionIgnore
                        disabled={isWalletTransferSubmitting}
                        className="min-w-36 bg-teal-700 text-white hover:bg-teal-800"
                        onClick={() => void handleWalletTransferRequest()}
                      >
                        {isWalletTransferSubmitting ? (
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        ) : (
                          <Landmark className="mr-2 h-4 w-4" />
                        )}
                        {isWalletTransferSubmitting
                          ? "Requesting..."
                          : "Request Transfer"}
                      </Button>
                    </DialogFooter>
                  </div>
                )}
              </div>
            </DialogContent>
          </Dialog>
        )}

        {isClinicAdmin && (
          <Dialog open={isPlanDialogOpen} onOpenChange={setIsPlanDialogOpen}>
            <DialogContent className="max-h-[calc(100dvh-2rem)] max-w-xl gap-0 overflow-y-auto p-0 shadow-2xl [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <DialogHeader className="bg-gradient-to-br from-amber-100 via-orange-50 to-background px-5 pb-6 pt-6 text-left dark:from-amber-950/40 dark:via-orange-950/20 sm:px-6">
                <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-500 text-white shadow-lg shadow-amber-500/25">
                  <Crown className="h-5 w-5" />
                </div>
                <DialogTitle className="text-2xl font-bold">My Subscription Plan</DialogTitle>
                <DialogDescription>
                  {planDetails?.name
                    ? `${planDetails.name} plan and billing information.`
                    : "Your clinic plan and billing information."}
                </DialogDescription>
              </DialogHeader>

              <div className="p-5 sm:p-6">
                {isPlanLoading ? (
                  <div className="flex min-h-48 flex-col items-center justify-center gap-3 text-muted-foreground">
                    <Loader2 className="h-7 w-7 animate-spin text-amber-600" />
                    <p className="text-sm">Loading plan details...</p>
                  </div>
                ) : planError ? (
                  <div className="rounded-2xl bg-destructive/10 p-5 text-sm text-destructive">
                    {planError}
                  </div>
                ) : planDetails ? (
                  <div className="space-y-5">
                    <div className="animate-in fade-in zoom-in-95 flex items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-amber-50 to-orange-50 p-4 duration-500 dark:from-amber-950/30 dark:to-orange-950/20">
                      <div className="min-w-0">
                        <p className="truncate text-xl font-bold text-foreground">
                          {planDetails.plan_name || "Plan not assigned"}
                        </p>
                        <p className="mt-1 text-sm font-normal text-muted-foreground">
                          {planDetails.plan_type
                            ? `${planDetails.plan_type.charAt(0).toUpperCase()}${planDetails.plan_type.slice(1)} clinic plan`
                            : "Clinic subscription"}
                        </p>
                      </div>
                      {planDetails.plan_status && (
                        <Badge className="shrink-0 rounded-full bg-emerald-100 px-3 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-900/40 dark:text-emerald-300">
                          {planDetails.plan_status}
                        </Badge>
                      )}
                    </div>

                    <div className="grid grid-cols-1 gap-x-8 gap-y-6 rounded-2xl bg-muted/35 p-4 sm:grid-cols-2 sm:p-5">
                      <PlanDetailItem
                        label="Billing Cycle"
                        value={
                          planDetails.billing_cycle
                            ? `${planDetails.billing_cycle.charAt(0).toUpperCase()}${planDetails.billing_cycle.slice(1)}`
                            : null
                        }
                      />
                      <PlanDetailItem
                        label="Plan Start Date"
                        value={
                          planDetails.plan_started_at
                            ? new Date(planDetails.plan_started_at).toLocaleDateString("en-IN", {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                              })
                            : null
                        }
                      />
                      <PlanDetailItem
                        label="Plan End Date"
                        value={
                          planDetails.plan_ends_at
                            ? new Date(planDetails.plan_ends_at).toLocaleDateString("en-IN", {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                              })
                            : null
                        }
                      />
                      <PlanDetailItem
                        label="Plan Price"
                        value={
                          planDetails.plan_price !== null &&
                          planDetails.plan_price !== undefined
                            ? `₹${Number(planDetails.plan_price).toLocaleString("en-IN")}`
                            : null
                        }
                      />
                      <PlanDetailItem
                        label="Renewal"
                        value={
                          planDetails.billing_cycle === "yearly"
                            ? "Yearly"
                            : planDetails.billing_cycle === "monthly"
                              ? "Monthly"
                              : null
                        }
                      />
                    </div>

                    <div className="flex items-center gap-2 rounded-xl bg-primary/[0.06] px-4 py-3 text-sm font-normal text-muted-foreground">
                      <CalendarDays className="h-4 w-4 shrink-0 text-primary" />
                      Plan dates are based on the active clinic subscription.
                    </div>
                  </div>
                ) : (
                  <div className="rounded-2xl bg-muted/40 p-5 text-sm text-muted-foreground">
                    No subscription plan is assigned to this clinic.
                  </div>
                )}
              </div>
            </DialogContent>
          </Dialog>
        )}

        <div className="h-[67px] shrink-0 lg:h-[81px]" aria-hidden="true" />

        {/* Main Content */}
        <main className="dashboard-main-container min-h-0 w-full max-w-full flex-1 overflow-x-hidden overflow-y-auto overscroll-contain p-3 [container-type:inline-size] [scrollbar-gutter:stable] sm:p-4 lg:p-6">
          {showBackToClinicManagement ? (
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                navigate("/clinics", {
                  state: navigationState?.clinicManagementFromDashboard
                    ? { fromDashboard: true }
                    : undefined,
                })
              }
              className="dashboard-back-button mb-4 gap-2 rounded-full bg-background/90 shadow-sm backdrop-blur transition-all hover:-translate-x-1 hover:border-primary/30 hover:bg-primary/5 hover:text-primary hover:shadow-md"
            >
              <ArrowLeft className="dashboard-back-icon h-4 w-4" />
              Back to Clinic Management
            </Button>
          ) : showBackToDashboard ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate("/dashboard")}
              className="dashboard-back-button mb-4 gap-2 rounded-full bg-background/90 shadow-sm backdrop-blur transition-all hover:-translate-x-1 hover:border-primary/30 hover:bg-primary/5 hover:text-primary hover:shadow-md"
            >
              <ArrowLeft className="dashboard-back-icon h-4 w-4" />
              Back to Dashboard
            </Button>
          ) : null}
          <div className="min-w-0 max-w-full">{children}</div>
        </main>
      </div>
    </div>
  );
}
