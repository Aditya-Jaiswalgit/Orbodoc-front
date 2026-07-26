import { ReactNode, createContext, useContext, useEffect, useRef, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Sidebar } from "./Sidebar";
import { ArrowLeft, CalendarDays, ChevronDown, Crown, KeyRound, Loader2, LogOut, Menu, Plus, Sparkles, UserRound, Video, WalletCards } from "lucide-react";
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
  const [isWalletDialogOpen, setIsWalletDialogOpen] = useState(false);
  const [walletRechargeAmount, setWalletRechargeAmount] = useState("500");
  const [walletPaymentReference, setWalletPaymentReference] = useState("");
  const [walletAmountTouched, setWalletAmountTouched] = useState(false);
  const [walletReferenceTouched, setWalletReferenceTouched] = useState(false);
  const [isWalletRecharging, setIsWalletRecharging] = useState(false);
  const objectUrlRef = useRef<string>("");
  const navigate = useNavigate();
  const location = useLocation();
  const showBackToDashboard =
    location.pathname !== "/dashboard" &&
    Boolean(
      (location.state as { fromDashboard?: boolean } | null)?.fromDashboard,
    );

  useEffect(() => {
    if (isAuthenticated) {
      void fetchProfilePhoto();
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated || !isPatient) {
      setWalletBalance(0);
      return;
    }

    let cancelled = false;
    const loadWalletBalance = async () => {
      setIsWalletLoading(true);
      try {
        const token = getAuthToken();
        const response = await fetch(`${API_ROOT}/wallet/balance`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(result?.message || "Unable to load wallet balance");
        }
        if (!cancelled) {
          setWalletBalance(Number(result?.data?.balance || 0));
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
        const token = getAuthToken();
        const response = await fetch(`${API_ROOT}/clinics/my-clinics`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(result?.message || "Unable to load plan details");
        }

        const clinics = Array.isArray(result?.clinics) ? result.clinics : [];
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
    if (isUpdatingVideoCalling || !canManageVideoCalling) return;
    const token = getAuthToken();
    if (!token) return;

    setIsUpdatingVideoCalling(true);
    try {
      const response = await fetch(`${API_ROOT}/auth/profile`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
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
    const paymentReference = walletPaymentReference.trim();
    setWalletAmountTouched(true);
    setWalletReferenceTouched(true);
    if (!Number.isFinite(amount) || amount <= 0) {
      toast({
        title: "Enter a valid amount",
        description: "Recharge amount must be greater than zero.",
        variant: "destructive",
      });
      return;
    }
    if (!paymentReference) {
      toast({
        title: "Payment reference required",
        description: "Enter your UPI or transaction reference number.",
        variant: "destructive",
      });
      return;
    }

    setIsWalletRecharging(true);
    try {
      const token = getAuthToken();
      const response = await fetch(`${API_ROOT}/wallet/recharge`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          amount,
          paymentGatewayRef: paymentReference,
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(result?.message || "Wallet recharge failed");
      }

      setWalletBalance(Number(result?.data?.balance || walletBalance + amount));
      setWalletPaymentReference("");
      setWalletAmountTouched(false);
      setWalletReferenceTouched(false);
      setIsWalletDialogOpen(false);
      toast({
        title: "Wallet recharged",
        description: `${formatWalletBalance(amount)} added successfully.`,
      });
    } catch (error) {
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
  const walletReferenceError = !walletPaymentReference.trim()
    ? "UPI or transaction reference is required."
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
                  className="profile-menu-content w-64 rounded-xl border-border/80 p-2 shadow-xl"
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
                      <div className="flex items-center gap-3 rounded-lg px-3 py-2.5">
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
                  setWalletReferenceTouched(false);
                }
              }
            }}
          >
            <DialogContent className="max-w-md gap-0 overflow-hidden border-0 p-0 shadow-2xl">
              <DialogHeader className="relative overflow-hidden bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-700 px-6 pb-7 pt-6 text-left text-white">
                <div
                  aria-hidden="true"
                  className="absolute -right-12 -top-16 h-40 w-40 rounded-full bg-white/15 blur-2xl"
                />
                <div className="relative mb-4 flex items-center justify-between">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 shadow-lg ring-1 ring-white/25 backdrop-blur-sm">
                    <WalletCards className="h-6 w-6" />
                  </div>
                  <Badge className="border-white/20 bg-white/15 text-white hover:bg-white/20">
                    <Sparkles className="mr-1.5 h-3 w-3" />
                    Secure recharge
                  </Badge>
                </div>
                <DialogTitle className="relative text-2xl font-bold text-white">
                  Recharge Wallet
                </DialogTitle>
                <DialogDescription className="relative mt-1 text-emerald-50/90">
                  Add balance for seamless video consultations.
                </DialogDescription>
                <div className="relative mt-5 rounded-2xl border border-white/20 bg-white/10 p-4 backdrop-blur-sm">
                  <p className="text-xs font-medium uppercase tracking-wider text-emerald-100">
                    Available balance
                  </p>
                  <p className="mt-1 text-3xl font-bold tracking-tight">
                    {formatWalletBalance(walletBalance)}
                  </p>
                </div>
              </DialogHeader>

              <form
                noValidate
                className="space-y-5 bg-background p-6"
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
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-bold text-muted-foreground">
                      ₹
                    </span>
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
                        if (
                          /^\d+$/.test(nextValue) &&
                          Number(nextValue) > 0
                        ) {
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
                  <div className="grid grid-cols-4 gap-2">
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
                        ₹{amount}
                      </Button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="header_wallet_reference">
                    UPI / Transaction reference{" "}
                    <span className="text-destructive" aria-hidden="true">
                      *
                    </span>
                  </Label>
                  <Input
                    id="header_wallet_reference"
                    value={walletPaymentReference}
                    onChange={(event) =>
                      setWalletPaymentReference(event.target.value)
                    }
                    onBlur={() => setWalletReferenceTouched(true)}
                    aria-invalid={
                      walletReferenceTouched && Boolean(walletReferenceError)
                    }
                    aria-describedby={
                      walletReferenceTouched && walletReferenceError
                        ? "header_wallet_reference_error"
                        : "header_wallet_reference_help"
                    }
                    required
                    className={`h-11 ${
                      walletReferenceTouched && walletReferenceError
                        ? "border-destructive focus-visible:ring-destructive"
                        : ""
                    }`}
                    placeholder="Enter payment reference"
                  />
                  {walletReferenceTouched && walletReferenceError ? (
                    <p
                      id="header_wallet_reference_error"
                      role="alert"
                      className="text-xs font-medium text-destructive"
                    >
                      {walletReferenceError}
                    </p>
                  ) : (
                    <p
                      id="header_wallet_reference_help"
                      className="text-xs text-muted-foreground"
                    >
                      Enter the reference received after completing your payment.
                    </p>
                  )}
                </div>

                <DialogFooter className="gap-2 pt-1 sm:justify-between">
                  <Button
                    type="button"
                    permissionIgnore
                    variant="outline"
                    disabled={isWalletRecharging}
                    onClick={() => {
                      setWalletAmountTouched(false);
                      setWalletReferenceTouched(false);
                      setIsWalletDialogOpen(false);
                    }}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    permissionIgnore
                    disabled={isWalletRecharging}
                    className="min-w-36 bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-md shadow-emerald-500/20 hover:from-emerald-700 hover:to-teal-700"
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
          {showBackToDashboard ? (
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
