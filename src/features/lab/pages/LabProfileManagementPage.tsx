import { useEffect, useMemo, useRef, useState, type ChangeEvent, type ReactNode } from "react";
import {
  Building2,
  CalendarDays,
  Camera,
  Clock3,
  Edit3,
  Eye,
  Globe2,
  IdCard,
  KeyRound,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Power,
  Plus,
  Save,
  ShieldCheck,
  UserCog,
  UsersRound,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { API_ROOT } from "@/config/api";
import { SearchableDropdown } from "@/components/landing/doctorSearch";
import { useObjectPermission } from "@/features/permissions/useObjectPermission";
import { fetchCities, fetchStates } from "@/services/api/auth/signupService";
import type { IndiaCity, IndiaState } from "@/types/auth/signup";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { isTenDigitPhone } from "@/utils/phoneValidation";

type LabProfile = {
  id: number;
  entity_type: string;
  name: string;
  license_number: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  country: string;
  postal_code: string;
  website: string;
  logo_url: string;
  available_days: string;
  available_from: string;
  available_to: string;
  is_marketplace_visible: number;
  is_active: number;
  subscription_plan?: string;
  subscription_status?: string;
};

type LabAdmin = {
  id: number;
  full_name: string;
  email: string;
  phone: string;
  address?: string;
  is_active: number | boolean;
  created_at?: string;
};

const emptyLab: LabProfile = {
  id: 0,
  entity_type: "lab",
  name: "",
  license_number: "",
  email: "",
  phone: "",
  address: "",
  city: "",
  state: "",
  country: "India",
  postal_code: "",
  website: "",
  logo_url: "",
  available_days: "",
  available_from: "",
  available_to: "",
  is_marketplace_visible: 0,
  is_active: 1,
};

function normalizeLabProfile(value: Partial<Record<keyof LabProfile, unknown>> | null | undefined): LabProfile {
  const raw = value || {};
  return {
    ...emptyLab,
    id: Number(raw.id || 0),
    entity_type: String(raw.entity_type ?? "lab"),
    name: String(raw.name ?? ""),
    license_number: String(raw.license_number ?? ""),
    email: String(raw.email ?? ""),
    phone: String(raw.phone ?? ""),
    address: String(raw.address ?? ""),
    city: String(raw.city ?? ""),
    state: String(raw.state ?? ""),
    country: String(raw.country ?? "India"),
    postal_code: String(raw.postal_code ?? ""),
    website: String(raw.website ?? ""),
    logo_url: String(raw.logo_url ?? ""),
    available_days: String(raw.available_days ?? ""),
    available_from: String(raw.available_from ?? ""),
    available_to: String(raw.available_to ?? ""),
    is_marketplace_visible: Number(raw.is_marketplace_visible ?? 0),
    is_active: Number(raw.is_active ?? 1),
    subscription_plan: String(raw.subscription_plan ?? "free"),
    subscription_status: String(raw.subscription_status ?? "trial"),
  };
}

const emptyAdmin = {
  full_name: "",
  email: "",
  phone: "",
  password: "",
  address: "",
};

const ALLOWED_LOGO_TYPES = ["image/jpeg", "image/png"];
const MAX_LOGO_SIZE_BYTES = 2 * 1024 * 1024;

function authHeaders(json = false) {
  const token = sessionStorage.getItem("token") || sessionStorage.getItem("accessToken") || "";
  return {
    ...(json ? { "Content-Type": "application/json" } : {}),
    Authorization: `Bearer ${token}`,
  };
}

function RequiredLabel({ htmlFor, children }: { htmlFor?: string; children: ReactNode }) {
  return (
    <Label htmlFor={htmlFor} className="text-sm font-semibold text-slate-700">
      {children} <span className="text-red-500">*</span>
    </Label>
  );
}

export default function LabProfileManagementPage() {
  const permission = useObjectPermission("Lab_profile");
  const [lab, setLab] = useState<LabProfile>(emptyLab);
  const [savedLab, setSavedLab] = useState<LabProfile>(emptyLab);
  const [admins, setAdmins] = useState<LabAdmin[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [logoPreviewUrl, setLogoPreviewUrl] = useState("");
  const [logoPreviewLoading, setLogoPreviewLoading] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [adminSaving, setAdminSaving] = useState(false);
  const [adminUpdating, setAdminUpdating] = useState(false);
  const [selectedAdmin, setSelectedAdmin] = useState<LabAdmin | null>(null);
  const [adminDetailsOpen, setAdminDetailsOpen] = useState(false);
  const [adminsListOpen, setAdminsListOpen] = useState(false);
  const [profileViewOpen, setProfileViewOpen] = useState(false);
  const [adminDetailsMode, setAdminDetailsMode] = useState<"view" | "edit">("view");
  const [resetPasswordOpen, setResetPasswordOpen] = useState(false);
  const [resetPasswordForm, setResetPasswordForm] = useState({ password: "", confirmPassword: "" });
  const [resetPasswordError, setResetPasswordError] = useState("");
  const [adminForm, setAdminForm] = useState(emptyAdmin);
  const [editAdminForm, setEditAdminForm] = useState(emptyAdmin);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [adminErrors, setAdminErrors] = useState<Record<string, string>>({});
  const [locationStates, setLocationStates] = useState<IndiaState[]>([]);
  const [locationCities, setLocationCities] = useState<IndiaCity[]>([]);
  const [selectedStateId, setSelectedStateId] = useState("");
  const [statesLoading, setStatesLoading] = useState(false);
  const [citiesLoading, setCitiesLoading] = useState(false);
  const logoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const logoUrl = String(lab.logo_url || "").trim();
    if (!logoUrl) {
      setLogoPreviewUrl("");
      setLogoPreviewLoading(false);
      return;
    }
    if (/^(https?:\/\/|data:image\/|blob:)/i.test(logoUrl)) {
      setLogoPreviewUrl(logoUrl);
      setLogoPreviewLoading(false);
      return;
    }

    let cancelled = false;
    let objectUrl = "";
    setLogoPreviewLoading(true);
    const loadLogoPreview = async () => {
      try {
        const response = await fetch(`${API_ROOT}/clinics/view-logo`, {
          method: "POST",
          headers: authHeaders(true),
          body: JSON.stringify({ logo_url: logoUrl }),
        });
        if (!response.ok) throw new Error("Failed to load logo preview");
        const blob = await response.blob();
        objectUrl = URL.createObjectURL(blob);
        if (!cancelled) setLogoPreviewUrl(objectUrl);
      } catch {
        if (!cancelled) setLogoPreviewUrl("");
      } finally {
        if (!cancelled) setLogoPreviewLoading(false);
      }
    };

    void loadLogoPreview();
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [lab.logo_url]);

  const activeAdmins = useMemo(
    () => admins.filter((admin) => Number(admin.is_active) !== 0).length,
    [admins],
  );

  const loadManagementData = async () => {
    setLoading(true);
    try {
      const [labResponse, adminResponse] = await Promise.all([
        fetch(`${API_ROOT}/clinics/lab-management`, { headers: authHeaders() }),
        fetch(`${API_ROOT}/clinics/lab-management/admins`, { headers: authHeaders() }),
      ]);
      const labResult = await labResponse.json().catch(() => ({}));
      const adminResult = await adminResponse.json().catch(() => ({}));
      if (!labResponse.ok) throw new Error(labResult?.message || "Failed to load lab profile");
      if (!adminResponse.ok) throw new Error(adminResult?.message || "Failed to load lab admins");

      const loadedLab = normalizeLabProfile(labResult?.data?.lab);
      setLab(loadedLab);
      setSavedLab(loadedLab);
      setAdmins(Array.isArray(adminResult?.data?.admins) ? adminResult.data.admins : []);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to load Lab Management");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (permission.canView) void loadManagementData();
  }, [permission.canView]);

  const updateLabField = (field: keyof LabProfile, value: string | number) => {
    setLab((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: "" }));
  };

  const handleLogoSelect = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_LOGO_TYPES.includes(file.type)) {
      toast.error("Only PNG and JPG logo files are allowed.");
      event.target.value = "";
      return;
    }
    if (file.size > MAX_LOGO_SIZE_BYTES) {
      toast.error("Logo size must be 2MB or less.");
      event.target.value = "";
      return;
    }

    setUploadingLogo(true);
    try {
      const formData = new FormData();
      formData.append("logo", file);
      const response = await fetch(`${API_ROOT}/clinics/upload_logo`, {
        method: "POST",
        headers: authHeaders(),
        body: formData,
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result?.status || !result?.logo_url) {
        throw new Error(result?.msg || "Failed to upload lab logo");
      }
      updateLabField("logo_url", String(result.logo_url));
      toast.success("Logo uploaded. Save changes to update the lab profile.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to upload lab logo");
    } finally {
      setUploadingLogo(false);
      event.target.value = "";
    }
  };

  const removeLogo = () => {
    updateLabField("logo_url", "");
    if (logoInputRef.current) logoInputRef.current.value = "";
  };

  const validateLab = () => {
    const next: Record<string, string> = {};
    if (!lab.name.trim()) next.name = "Lab name is required.";
    if (!lab.license_number.trim()) next.license_number = "License number is required.";
    if (!lab.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lab.email.trim())) next.email = "Valid email is required.";
    if (!isTenDigitPhone(lab.phone)) next.phone = "Valid 10-digit mobile number is required.";
    if (!lab.address.trim()) next.address = "Address is required.";
    if (!lab.city.trim()) next.city = "City is required.";
    if (!lab.state.trim()) next.state = "State is required.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const saveLab = async () => {
    if (!validateLab()) return;
    setSaving(true);
    try {
      const response = await fetch(`${API_ROOT}/clinics/lab-management`, {
        method: "PUT",
        headers: authHeaders(true),
        body: JSON.stringify({
          name: lab.name.trim(),
          license_number: lab.license_number.trim(),
          email: lab.email.trim(),
          phone: lab.phone.trim(),
          address: lab.address.trim(),
          city: lab.city.trim(),
          state: lab.state.trim(),
          website: lab.website.trim(),
          logo_url: lab.logo_url.trim(),
          available_days: lab.available_days.trim(),
          available_from: lab.available_from || null,
          available_to: lab.available_to || null,
          is_marketplace_visible: Number(Boolean(lab.is_marketplace_visible)),
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result?.message || "Failed to update lab");
      const updatedLab = normalizeLabProfile(result?.data?.lab || lab);
      setLab(updatedLab);
      setSavedLab(updatedLab);
      setEditOpen(false);
      toast.success(result?.message || "Lab profile updated successfully");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to update lab");
    } finally {
      setSaving(false);
    }
  };

  const openEditProfile = async () => {
    setLab({ ...savedLab });
    setErrors({});
    setEditOpen(true);
    setStatesLoading(true);
    try {
      const states = locationStates.length ? locationStates : await fetchStates();
      setLocationStates(states);
      const currentState = states.find(
        (item) =>
          item.state_name.trim().toLowerCase() === savedLab.state.trim().toLowerCase() ||
          String(item.id) === savedLab.state.trim(),
      );
      const stateId = currentState ? String(currentState.id) : "";
      setSelectedStateId(stateId);
      if (currentState && currentState.state_name !== savedLab.state) {
        setLab((current) => ({ ...current, state: currentState.state_name }));
      }
      if (stateId) {
        setCitiesLoading(true);
        try {
          setLocationCities(await fetchCities(stateId));
        } finally {
          setCitiesLoading(false);
        }
      } else {
        setLocationCities([]);
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to load locations");
    } finally {
      setStatesLoading(false);
    }
  };

  const handleStateChange = async (stateId: string) => {
    const selectedState = locationStates.find((item) => String(item.id) === stateId);
    setSelectedStateId(stateId);
    setLocationCities([]);
    setLab((current) => ({
      ...current,
      state: selectedState?.state_name || "",
      city: "",
    }));
    setErrors((current) => ({ ...current, state: "", city: "" }));
    if (!stateId) return;
    setCitiesLoading(true);
    try {
      setLocationCities(await fetchCities(stateId));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to load cities");
    } finally {
      setCitiesLoading(false);
    }
  };

  const handleEditOpenChange = (open: boolean) => {
    if (!open && !saving) {
      setLab({ ...savedLab });
      setErrors({});
    }
    setEditOpen(open);
  };

  const openAdminDialog = () => {
    setAdminForm({ ...emptyAdmin });
    setAdminErrors({});
    setAdminOpen(true);
  };

  const handleAdminOpenChange = (open: boolean) => {
    if (!open && !adminSaving) {
      setAdminForm({ ...emptyAdmin });
      setAdminErrors({});
    }
    setAdminOpen(open);
  };

  const validateAdmin = () => {
    const next: Record<string, string> = {};
    if (!adminForm.full_name.trim()) next.full_name = "Admin name is required.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminForm.email.trim())) next.email = "Valid email is required.";
    if (!isTenDigitPhone(adminForm.phone)) next.phone = "Valid 10-digit mobile number is required.";
    if (adminForm.password.length < 8) next.password = "Password must be at least 8 characters.";
    setAdminErrors(next);
    return Object.keys(next).length === 0;
  };

  const addAdmin = async () => {
    if (!validateAdmin()) return;
    setAdminSaving(true);
    try {
      const response = await fetch(`${API_ROOT}/clinics/lab-management/admins`, {
        method: "POST",
        headers: authHeaders(true),
        body: JSON.stringify({
          ...adminForm,
          full_name: adminForm.full_name.trim(),
          email: adminForm.email.trim(),
          phone: adminForm.phone.trim(),
          address: adminForm.address.trim(),
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result?.message || "Failed to add Lab Admin");
      setAdminForm(emptyAdmin);
      setAdminErrors({});
      setAdminOpen(false);
      toast.success(result?.message || "Lab Admin added successfully");
      if (result?.data?.admin) {
        setAdmins((current) => [result.data.admin, ...current]);
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to add Lab Admin");
    } finally {
      setAdminSaving(false);
    }
  };

  const openAdminDetails = (admin: LabAdmin, mode: "view" | "edit") => {
    setAdminsListOpen(false);
    setSelectedAdmin(admin);
    setAdminDetailsMode(mode);
    setEditAdminForm({
      full_name: String(admin.full_name || ""),
      email: String(admin.email || ""),
      phone: String(admin.phone || ""),
      password: "",
      address: String(admin.address || ""),
    });
    setAdminErrors({});
    setAdminDetailsOpen(true);
  };

  const openResetPassword = (admin: LabAdmin) => {
    setAdminsListOpen(false);
    setSelectedAdmin(admin);
    setResetPasswordForm({ password: "", confirmPassword: "" });
    setResetPasswordError("");
    setResetPasswordOpen(true);
  };

  const updateAdmin = async (
    admin: LabAdmin,
    payload: Partial<typeof emptyAdmin> & { is_active?: number },
    successMessage?: string,
  ) => {
    setAdminUpdating(true);
    try {
      const response = await fetch(`${API_ROOT}/clinics/lab-management/admins/${admin.id}`, {
        method: "PUT",
        headers: authHeaders(true),
        body: JSON.stringify(payload),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result?.message || "Failed to update Lab Admin");
      const updatedAdmin = result?.data?.admin as LabAdmin | undefined;
      if (updatedAdmin) {
        setAdmins((current) => current.map((item) => item.id === updatedAdmin.id ? { ...item, ...updatedAdmin } : item));
        setSelectedAdmin(updatedAdmin);
      }
      toast.success(successMessage || result?.message || "Lab Admin updated successfully");
      return true;
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to update Lab Admin");
      return false;
    } finally {
      setAdminUpdating(false);
    }
  };

  const saveAdminChanges = async () => {
    if (!selectedAdmin) return;
    const next: Record<string, string> = {};
    if (!editAdminForm.full_name.trim()) next.full_name = "Admin name is required.";
    if (!isTenDigitPhone(editAdminForm.phone)) next.phone = "Valid 10-digit mobile number is required.";
    setAdminErrors(next);
    if (Object.keys(next).length) return;

    const saved = await updateAdmin(selectedAdmin, {
      full_name: editAdminForm.full_name.trim(),
      phone: editAdminForm.phone.trim(),
      address: editAdminForm.address.trim(),
    });
    if (saved) setAdminDetailsOpen(false);
  };

  const toggleAdminStatus = async (admin: LabAdmin) => {
    const activating = Number(admin.is_active) === 0;
    await updateAdmin(
      admin,
      { is_active: activating ? 1 : 0 },
      `Lab Admin ${activating ? "activated" : "deactivated"} successfully`,
    );
  };

  const resetAdminPassword = async () => {
    if (!selectedAdmin) return;
    if (resetPasswordForm.password.length < 8) {
      setResetPasswordError("Password must be at least 8 characters.");
      return;
    }
    if (resetPasswordForm.password !== resetPasswordForm.confirmPassword) {
      setResetPasswordError("Passwords do not match.");
      return;
    }
    const saved = await updateAdmin(
      selectedAdmin,
      { password: resetPasswordForm.password },
      "Lab Admin password reset successfully",
    );
    if (saved) {
      setResetPasswordOpen(false);
      setResetPasswordForm({ password: "", confirmPassword: "" });
    }
  };

  if (!permission.canView) {
    return (
      <Card className="m-4 border-slate-200 sm:m-6">
        <CardContent className="py-12 text-center text-slate-600">
          You do not have permission to view Lab Management.
        </CardContent>
      </Card>
    );
  }

  if (loading) {
    return (
      <div className="flex min-h-[55vh] items-center justify-center gap-3 text-teal-700">
        <Loader2 className="h-6 w-6 animate-spin" /> Loading Lab Management...
      </div>
    );
  }

  return (
    <div className="min-h-full bg-[#f7f9fb] px-3 py-4 sm:px-6 sm:py-6 lg:px-8">
      <div className="mx-auto max-w-[1500px] space-y-5">
        <section className="relative overflow-hidden rounded-2xl border border-[#dce8e5] bg-white px-5 py-5 shadow-[0_8px_28px_rgba(15,23,42,0.05)] sm:px-6">
          <div className="pointer-events-none absolute -right-12 -top-16 h-44 w-44 rounded-full bg-teal-50" />
          <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-start gap-3.5">
              <div className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-2xl bg-gradient-to-br from-teal-500 to-teal-700 text-white shadow-lg shadow-teal-700/15">
                {savedLab.logo_url && logoPreviewUrl ? <img src={logoPreviewUrl} alt={`${savedLab.name} logo`} className="h-full w-full bg-white object-contain p-1" /> : <Building2 className="h-6 w-6" />}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-[28px]">Lab Management</h1>
                  <Badge className="border border-teal-100 bg-teal-50 px-2.5 text-teal-700 hover:bg-teal-50">Diagnostic Lab</Badge>
                </div>
                <p className="mt-1 text-sm text-slate-500">Manage your lab profile, public availability and administrators.</p>
              </div>
            </div>
          </div>
        </section>

        <div className="grid gap-3 sm:grid-cols-3">
          {[
            { label: "Registered Lab", value: lab.name, icon: IdCard, shell: "bg-teal-50 text-teal-700" },
            { label: "Active Admins", value: String(activeAdmins), icon: UsersRound, shell: "bg-blue-50 text-blue-700" },
            { label: "Subscription Plan", value: lab.subscription_plan || "Free", icon: ShieldCheck, shell: "bg-amber-50 text-amber-700" },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.label} className="overflow-hidden rounded-2xl border-[#dce5e8] bg-white shadow-[0_5px_18px_rgba(15,23,42,0.04)]">
                <CardContent className="flex min-h-[94px] items-center gap-4 p-4 sm:p-5">
                  <div className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${item.shell}`}><Icon className="h-5 w-5" /></div>
                  <div className="min-w-0"><p className="text-xs font-medium text-slate-500">{item.label}</p><p className="mt-1 truncate text-base font-bold capitalize text-slate-900">{item.value}</p></div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <div>
          <Card className="overflow-hidden rounded-2xl border-[#d8e5e2] bg-white shadow-[0_8px_28px_rgba(15,23,42,0.05)]">
            <CardHeader className="border-b border-[#e7efed] bg-gradient-to-r from-[#f7fbfa] to-white px-5 py-4"><CardTitle className="flex items-center gap-3 text-lg"><span className="grid h-9 w-9 place-items-center rounded-xl bg-blue-50 text-blue-700"><Clock3 className="h-4.5 w-4.5" /></span>Profile Status</CardTitle></CardHeader>
            <CardContent className="space-y-3 p-5 text-sm"><div className="flex items-center justify-between"><span className="text-slate-500">Entity</span><Badge variant="outline">Diagnostic Lab</Badge></div><div className="flex items-center justify-between"><span className="text-slate-500">Subscription</span><span className="font-semibold capitalize text-slate-800">{savedLab.subscription_status || "Active"}</span></div><div className="flex items-center justify-between"><span className="text-slate-500">Plan</span><span className="font-semibold capitalize text-slate-800">{savedLab.subscription_plan || "Free"}</span></div></CardContent>
          </Card>
        </div>

        <Dialog open={editOpen} onOpenChange={handleEditOpenChange}>
          <DialogContent className="flex max-h-[96dvh] w-[calc(100vw-0.75rem)] max-w-6xl flex-col overflow-hidden rounded-2xl border-[#d8e5e2] p-0 sm:max-h-[92vh] sm:w-[calc(100vw-2rem)] sm:rounded-3xl">
            <div className="shrink-0 border-b border-[#e5eeec] bg-gradient-to-r from-[#f2faf8] to-white px-4 py-4 sm:px-6"><DialogHeader><DialogTitle className="flex items-center gap-3 pr-7 text-lg sm:text-xl"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-teal-600 text-white"><Edit3 className="h-5 w-5" /></span>Edit Lab Profile</DialogTitle><DialogDescription className="pr-6 text-sm">Update the registered profile and public availability for {savedLab.name}.</DialogDescription></DialogHeader></div>
            <div className="min-h-0 flex-1 overflow-y-auto bg-[#f7f9fb] p-3 sm:p-5">
              <section className="relative mb-5 overflow-hidden rounded-2xl border border-teal-100 bg-gradient-to-r from-white via-white to-teal-50 p-4 shadow-[0_6px_20px_rgba(15,118,110,0.06)] sm:p-5">
                <div className="pointer-events-none absolute -right-12 -top-16 h-40 w-40 rounded-full bg-teal-100/50" />
                <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center">
                  <button type="button" onClick={() => logoInputRef.current?.click()} disabled={uploadingLogo} className="grid h-20 w-20 shrink-0 place-items-center self-center overflow-hidden rounded-2xl border-2 border-dashed border-teal-300 bg-white text-teal-600 shadow-sm transition hover:border-teal-500 hover:bg-teal-50 disabled:opacity-60 sm:self-auto" aria-label={lab.logo_url ? "Change lab logo" : "Upload lab logo"}>
                    {uploadingLogo || logoPreviewLoading ? <Loader2 className="h-6 w-6 animate-spin" /> : logoPreviewUrl ? <img src={logoPreviewUrl} alt="Lab logo preview" className="h-full w-full object-contain p-1.5" /> : <Camera className="h-7 w-7" />}
                  </button>
                  <div className="min-w-0 flex-1 text-center sm:text-left">
                    <p className="text-base font-bold text-slate-900">Lab Logo</p>
                    <p className="mt-1 text-sm leading-relaxed text-slate-500">Upload a clear square logo for your lab profile and sidebar branding.</p>
                    <p className="mt-1 text-xs font-medium text-slate-400">PNG or JPG, maximum 2MB.</p>
                  </div>
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <Button type="button" variant="outline" onClick={() => logoInputRef.current?.click()} disabled={uploadingLogo} className="h-10 rounded-xl border-teal-200 bg-white px-4 text-teal-700 hover:bg-teal-50">{uploadingLogo ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Camera className="mr-2 h-4 w-4" />}{uploadingLogo ? "Uploading..." : lab.logo_url ? "Change Logo" : "Upload Logo"}</Button>
                    {lab.logo_url ? <Button type="button" variant="ghost" onClick={removeLogo} disabled={uploadingLogo} className="h-10 rounded-xl px-3 text-red-600 hover:bg-red-50 hover:text-red-700"><X className="mr-1.5 h-4 w-4" />Remove</Button> : null}
                  </div>
                  <input ref={logoInputRef} type="file" accept="image/png,image/jpeg" className="hidden" onChange={handleLogoSelect} />
                </div>
              </section>
              <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(330px,0.75fr)]">
          <Card className="overflow-hidden rounded-2xl border-[#d8e5e2] bg-white shadow-[0_8px_28px_rgba(15,23,42,0.05)]">
            <CardHeader className="border-b border-[#e7efed] bg-gradient-to-r from-[#f7fbfa] to-white px-5 py-4 sm:px-6">
              <CardTitle className="flex items-center gap-3 text-lg text-slate-900"><span className="grid h-9 w-9 place-items-center rounded-xl bg-teal-50 text-teal-700"><Building2 className="h-4.5 w-4.5" /></span><span>Lab Profile</span></CardTitle>
              <p className="text-sm text-slate-500">Core identity and contact information for your diagnostic lab.</p>
            </CardHeader>
            <CardContent className="space-y-7 p-5 sm:p-6">
              <section>
                <div className="mb-4 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] text-teal-700"><IdCard className="h-4 w-4" /> Basic information</div>
                <div className="grid gap-5 md:grid-cols-2">
                  <div className="space-y-2"><RequiredLabel htmlFor="lab-name">Lab Name</RequiredLabel><Input id="lab-name" value={lab.name} onChange={(e) => updateLabField("name", e.target.value)} aria-invalid={Boolean(errors.name)} className="h-11 rounded-xl border-[#d7e3e7] bg-[#fbfcfd] focus-visible:ring-teal-500" />{errors.name ? <p className="text-xs text-red-600">{errors.name}</p> : null}</div>
                  <div className="space-y-2"><RequiredLabel htmlFor="lab-license">License Number</RequiredLabel><Input id="lab-license" value={lab.license_number || ""} onChange={(e) => updateLabField("license_number", e.target.value)} aria-invalid={Boolean(errors.license_number)} className="h-11 rounded-xl border-[#d7e3e7] bg-[#fbfcfd] focus-visible:ring-teal-500" />{errors.license_number ? <p className="text-xs text-red-600">{errors.license_number}</p> : null}</div>
                </div>
              </section>
              <div className="h-px bg-[#edf2f1]" />
              <section>
                <div className="mb-4 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] text-teal-700"><Phone className="h-4 w-4" /> Contact details</div>
                <div className="grid gap-5 md:grid-cols-2">
                  <div className="space-y-2"><RequiredLabel htmlFor="lab-email">Email</RequiredLabel><Input id="lab-email" type="email" value={lab.email || ""} onChange={(e) => updateLabField("email", e.target.value)} aria-invalid={Boolean(errors.email)} className="h-11 rounded-xl border-[#d7e3e7] bg-[#fbfcfd] focus-visible:ring-teal-500" />{errors.email ? <p className="text-xs text-red-600">{errors.email}</p> : null}</div>
                  <div className="space-y-2"><RequiredLabel htmlFor="lab-phone">Mobile Number</RequiredLabel><Input id="lab-phone" value={lab.phone || ""} maxLength={10} onChange={(e) => updateLabField("phone", e.target.value.replace(/\D/g, "").slice(0, 10))} aria-invalid={Boolean(errors.phone)} className="h-11 rounded-xl border-[#d7e3e7] bg-[#fbfcfd] focus-visible:ring-teal-500" />{errors.phone ? <p className="text-xs text-red-600">{errors.phone}</p> : null}</div>
                </div>
              </section>
              <div className="h-px bg-[#edf2f1]" />
              <section>
                <div className="mb-4 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] text-teal-700"><MapPin className="h-4 w-4" /> Location</div>
                <div className="grid gap-5 md:grid-cols-2">
                  <div className="space-y-2 md:col-span-2"><RequiredLabel htmlFor="lab-address">Address</RequiredLabel><Textarea id="lab-address" value={lab.address || ""} onChange={(e) => updateLabField("address", e.target.value)} aria-invalid={Boolean(errors.address)} className="min-h-24 rounded-xl border-[#d7e3e7] bg-[#fbfcfd] focus-visible:ring-teal-500" />{errors.address ? <p className="text-xs text-red-600">{errors.address}</p> : null}</div>
                  <div className="space-y-2"><RequiredLabel>State</RequiredLabel><SearchableDropdown value={selectedStateId} onChange={(value) => void handleStateChange(value)} icon={MapPin} disabled={statesLoading} invalid={Boolean(errors.state)} placeholder={statesLoading ? "Loading states..." : "Select state"} searchPlaceholder="Search state..." options={locationStates.map((item) => ({ value: String(item.id), label: item.state_name }))} />{errors.state ? <p className="text-xs text-red-600">{errors.state}</p> : null}</div>
                  <div className="space-y-2"><RequiredLabel>City</RequiredLabel><SearchableDropdown value={lab.city} onChange={(value) => { updateLabField("city", value); }} icon={MapPin} disabled={!selectedStateId || citiesLoading} invalid={Boolean(errors.city)} placeholder={citiesLoading ? "Loading cities..." : !selectedStateId ? "Select state first" : "Select city"} searchPlaceholder="Search city..." options={locationCities.map((item) => ({ value: item.city_name, label: item.city_name }))} />{errors.city ? <p className="text-xs text-red-600">{errors.city}</p> : null}</div>
                </div>
              </section>
              <div className="h-px bg-[#edf2f1]" />
              <section>
                <div className="mb-4 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] text-teal-700"><Globe2 className="h-4 w-4" /> Online presence</div>
                <div className="space-y-2"><Label htmlFor="lab-website">Website</Label><Input id="lab-website" value={lab.website || ""} onChange={(e) => updateLabField("website", e.target.value)} placeholder="https://yourlab.com" className="h-11 rounded-xl border-[#d7e3e7] bg-[#fbfcfd] focus-visible:ring-teal-500" /></div>
              </section>
            </CardContent>
          </Card>

          <div className="space-y-5">
            <Card className="overflow-hidden rounded-2xl border-[#d8e5e2] bg-white shadow-[0_8px_28px_rgba(15,23,42,0.05)]">
              <CardHeader className="border-b border-[#e7efed] bg-gradient-to-r from-[#f7fbfa] to-white px-5 py-4">
                <CardTitle className="flex items-center gap-3 text-lg"><span className="grid h-9 w-9 place-items-center rounded-xl bg-teal-50 text-teal-700"><CalendarDays className="h-4.5 w-4.5" /></span>Availability</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 p-5">
                <div className="space-y-2"><Label htmlFor="lab-days">Available Days</Label><Input id="lab-days" value={lab.available_days || ""} onChange={(e) => updateLabField("available_days", e.target.value)} placeholder="Mon, Tue, Wed..." className="h-11 rounded-xl border-[#d7e3e7] bg-[#fbfcfd]" /></div>
                <div className="grid gap-3 sm:grid-cols-2"><div className="space-y-2"><Label htmlFor="lab-from">Opens At</Label><Input id="lab-from" type="time" value={String(lab.available_from || "").slice(0, 5)} onChange={(e) => updateLabField("available_from", e.target.value)} className="h-11 rounded-xl border-[#d7e3e7] bg-[#fbfcfd]" /></div><div className="space-y-2"><Label htmlFor="lab-to">Closes At</Label><Input id="lab-to" type="time" value={String(lab.available_to || "").slice(0, 5)} onChange={(e) => updateLabField("available_to", e.target.value)} className="h-11 rounded-xl border-[#d7e3e7] bg-[#fbfcfd]" /></div></div>
                <div className="flex flex-col items-start gap-3 rounded-xl border border-teal-100 bg-teal-50/60 p-4 sm:flex-row sm:items-center sm:justify-between"><div><p className="font-semibold text-slate-800">Marketplace Visibility</p><p className="mt-0.5 text-xs leading-relaxed text-slate-500">Allow patients to discover this lab publicly.</p></div><Switch checked={Number(lab.is_marketplace_visible) !== 0} onCheckedChange={(checked) => updateLabField("is_marketplace_visible", checked ? 1 : 0)} /></div>
              </CardContent>
            </Card>

          </div>
              </div>
            </div>
            <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-[#dfe9e7] bg-white px-4 py-3 sm:flex-row sm:justify-end sm:px-6 sm:py-4">
              <Button variant="outline" onClick={() => handleEditOpenChange(false)} disabled={saving || uploadingLogo} className="h-11 w-full rounded-xl px-5 sm:w-auto">Cancel</Button>
              <Button onClick={saveLab} disabled={saving || uploadingLogo} className="h-11 w-full rounded-xl bg-teal-600 px-6 hover:bg-teal-700 sm:w-auto">
                {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                {saving ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        <Card className="overflow-hidden rounded-2xl border-[#d8e5e2] bg-white shadow-[0_8px_28px_rgba(15,23,42,0.05)]">
          <CardHeader className="border-b border-[#e7efed] bg-gradient-to-r from-[#f8fbff] to-white px-5 py-4"><CardTitle className="flex items-center gap-3 text-lg"><span className="grid h-9 w-9 place-items-center rounded-xl bg-blue-50 text-blue-700"><Building2 className="h-4.5 w-4.5" /></span>Lab Profile Management</CardTitle><p className="mt-1 text-sm text-slate-500">View the lab profile and manage all administrators from Actions.</p></CardHeader>
          <CardContent className="p-0">
            <div className="w-full overflow-x-auto">
              <Table className="min-w-[940px]">
                <TableHeader className="bg-slate-50/80"><TableRow className="border-[#e3ebee] hover:bg-slate-50/80"><TableHead className="h-12 pl-6 font-semibold text-slate-600">Lab Profile</TableHead><TableHead className="font-semibold text-slate-600">Contact</TableHead><TableHead className="font-semibold text-slate-600">Location</TableHead><TableHead className="font-semibold text-slate-600">Administrators</TableHead><TableHead className="font-semibold text-slate-600">Status</TableHead><TableHead className="pr-6 text-right font-semibold text-slate-600">Action</TableHead></TableRow></TableHeader>
                <TableBody><TableRow className="border-[#edf2f3] hover:bg-teal-50/30">
                  <TableCell className="py-4 pl-6"><div className="flex items-center gap-3"><span className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-xl bg-teal-50 text-teal-700">{savedLab.logo_url && logoPreviewUrl ? <img src={logoPreviewUrl} alt={`${savedLab.name} logo`} className="h-full w-full object-contain p-1" /> : <Building2 className="h-5 w-5" />}</span><div><button type="button" onClick={() => setProfileViewOpen(true)} className="text-left font-semibold text-slate-900 underline-offset-4 transition hover:text-teal-700 hover:underline focus-visible:rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500">{savedLab.name}</button><p className="text-xs text-slate-500">{savedLab.license_number || "Diagnostic Lab"}</p></div></div></TableCell>
                  <TableCell><div className="space-y-1"><p className="flex items-center gap-2 text-sm text-slate-700"><Mail className="h-3.5 w-3.5 text-slate-400" />{savedLab.email}</p><p className="flex items-center gap-2 text-sm text-slate-500"><Phone className="h-3.5 w-3.5 text-slate-400" />{savedLab.phone}</p></div></TableCell>
                  <TableCell className="max-w-[220px]"><p className="truncate text-sm text-slate-600" title={`${savedLab.address}, ${savedLab.city}`}>{savedLab.city}, {savedLab.state}</p></TableCell>
                  <TableCell><button type="button" onClick={() => setAdminsListOpen(true)} className="inline-flex items-center gap-2 rounded-lg bg-blue-50 px-3 py-1.5 text-sm font-semibold text-blue-700 transition hover:bg-blue-100"><UsersRound className="h-4 w-4" />{admins.length} Admin{admins.length === 1 ? "" : "s"}<span className="text-blue-400">({activeAdmins} active)</span></button></TableCell>
                  <TableCell><Badge className={Number(savedLab.is_active) !== 0 ? "border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-50" : "border border-slate-200 bg-slate-100 text-slate-600 hover:bg-slate-100"}>{Number(savedLab.is_active) !== 0 ? "Active" : "Inactive"}</Badge></TableCell>
                  <TableCell className="pr-6 text-right"><DropdownMenu><DropdownMenuTrigger asChild><Button variant="outline" size="sm" className="h-9 rounded-lg border-[#cfdde1] bg-white px-4 font-medium text-slate-700 shadow-sm hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 focus-visible:ring-1 focus-visible:ring-teal-500 focus-visible:ring-offset-0">Action</Button></DropdownMenuTrigger><DropdownMenuContent align="end" className="w-48 rounded-xl"><DropdownMenuItem onClick={() => setAdminsListOpen(true)}><UsersRound className="mr-2 h-4 w-4" />View Admins</DropdownMenuItem>{permission.canAdd ? <DropdownMenuItem onClick={openAdminDialog}><Plus className="mr-2 h-4 w-4" />Add Admin</DropdownMenuItem> : null}{permission.canEdit ? <DropdownMenuSeparator /> : null}{permission.canEdit ? <DropdownMenuItem onClick={openEditProfile}><Edit3 className="mr-2 h-4 w-4" />Edit Lab Profile</DropdownMenuItem> : null}</DropdownMenuContent></DropdownMenu></TableCell>
                </TableRow></TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>

      <Dialog open={profileViewOpen} onOpenChange={setProfileViewOpen}>
        <DialogContent className="max-h-[92vh] overflow-y-auto rounded-3xl border-[#d8e5e2] p-0 sm:max-w-2xl">
          <div className="relative overflow-hidden border-b border-[#e5eeec] bg-gradient-to-r from-[#f2faf8] to-white px-5 py-5 sm:px-6">
            <div className="pointer-events-none absolute -right-10 -top-16 h-36 w-36 rounded-full bg-teal-100/60" />
            <DialogHeader className="relative"><DialogTitle className="flex items-center gap-3 pr-7 text-xl"><span className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-2xl bg-teal-600 text-white shadow-sm">{savedLab.logo_url && logoPreviewUrl ? <img src={logoPreviewUrl} alt={`${savedLab.name} logo`} className="h-full w-full bg-white object-contain p-1" /> : <Building2 className="h-6 w-6" />}</span><span className="min-w-0"><span className="block truncate">{savedLab.name}</span><span className="mt-1 block text-xs font-medium text-teal-700">Diagnostic Lab Profile</span></span></DialogTitle><DialogDescription>Registered profile and contact information for this diagnostic lab.</DialogDescription></DialogHeader>
          </div>
          <div className="space-y-5 p-5 sm:p-6">
            <section><p className="mb-3 text-xs font-bold uppercase tracking-[0.12em] text-teal-700">Basic Information</p><div className="grid gap-3 sm:grid-cols-2"><div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4"><p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Lab Name</p><p className="mt-2 font-semibold text-slate-800">{savedLab.name || "—"}</p></div><div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4"><p className="text-xs font-semibold uppercase tracking-wide text-slate-400">License Number</p><p className="mt-2 font-semibold text-slate-800">{savedLab.license_number || "—"}</p></div></div></section>
            <section><p className="mb-3 text-xs font-bold uppercase tracking-[0.12em] text-teal-700">Contact Details</p><div className="grid gap-3 sm:grid-cols-2"><div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4"><p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Email</p><p className="mt-2 break-all font-semibold text-slate-800">{savedLab.email || "—"}</p></div><div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4"><p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Mobile Number</p><p className="mt-2 font-semibold text-slate-800">{savedLab.phone || "—"}</p></div></div></section>
            <section><p className="mb-3 text-xs font-bold uppercase tracking-[0.12em] text-teal-700">Location</p><div className="grid gap-3 sm:grid-cols-2"><div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4 sm:col-span-2"><p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Address</p><p className="mt-2 font-semibold leading-relaxed text-slate-800">{savedLab.address || "—"}</p></div><div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4"><p className="text-xs font-semibold uppercase tracking-wide text-slate-400">City</p><p className="mt-2 font-semibold text-slate-800">{savedLab.city || "—"}</p></div><div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4"><p className="text-xs font-semibold uppercase tracking-wide text-slate-400">State</p><p className="mt-2 font-semibold text-slate-800">{savedLab.state || "—"}</p></div></div></section>
            <section className="overflow-hidden rounded-2xl border border-teal-100 bg-gradient-to-br from-teal-50/80 via-white to-white">
              <div className="flex items-center gap-3 border-b border-teal-100 px-4 py-3.5"><span className="grid h-9 w-9 place-items-center rounded-xl bg-white text-teal-700 shadow-sm"><CalendarDays className="h-4.5 w-4.5" /></span><div><p className="font-bold text-slate-900">Availability</p><p className="text-xs text-slate-500">Lab operating schedule and public availability</p></div></div>
              <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl border border-white bg-white/90 p-3.5 shadow-sm sm:col-span-2 lg:col-span-1"><p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Available Days</p><p className="mt-2 font-bold capitalize text-slate-800">{savedLab.available_days || "Not configured"}</p></div>
                <div className="rounded-xl border border-white bg-white/90 p-3.5 shadow-sm"><p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Opens At</p><p className="mt-2 flex items-center gap-2 font-bold text-slate-800"><Clock3 className="h-4 w-4 text-teal-600" />{savedLab.available_from ? String(savedLab.available_from).slice(0, 5) : "—"}</p></div>
                <div className="rounded-xl border border-white bg-white/90 p-3.5 shadow-sm"><p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Closes At</p><p className="mt-2 flex items-center gap-2 font-bold text-slate-800"><Clock3 className="h-4 w-4 text-teal-600" />{savedLab.available_to ? String(savedLab.available_to).slice(0, 5) : "—"}</p></div>
                <div className="rounded-xl border border-white bg-white/90 p-3.5 shadow-sm"><p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Marketplace</p><div className="mt-2"><Badge className={Number(savedLab.is_marketplace_visible) !== 0 ? "border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-50" : "border border-slate-200 bg-slate-100 text-slate-600 hover:bg-slate-100"}>{Number(savedLab.is_marketplace_visible) !== 0 ? "Visible" : "Hidden"}</Badge></div></div>
              </div>
            </section>
            <section className="grid gap-3 sm:grid-cols-3"><div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4"><p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Website</p><p className="mt-2 truncate font-semibold text-slate-800" title={savedLab.website}>{savedLab.website || "—"}</p></div><div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4"><p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Subscription</p><p className="mt-2 font-semibold capitalize text-slate-800">{savedLab.subscription_status || "—"}</p></div><div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4"><p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Plan</p><p className="mt-2 font-semibold capitalize text-slate-800">{savedLab.subscription_plan || "—"}</p></div></section>
            <div className="flex justify-end border-t border-slate-100 pt-4"><Button variant="outline" onClick={() => setProfileViewOpen(false)} className="w-full rounded-xl sm:w-auto">Close</Button></div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={adminsListOpen} onOpenChange={setAdminsListOpen}>
        <DialogContent className="flex max-h-[92vh] w-[calc(100vw-1rem)] max-w-5xl flex-col overflow-hidden rounded-3xl border-[#d8e5e2] p-0 sm:w-[calc(100vw-2rem)]">
          <div className="shrink-0 border-b border-[#e5eeec] bg-gradient-to-r from-[#f2faf8] to-white px-5 py-5 sm:px-6"><DialogHeader><DialogTitle className="flex items-center gap-3 pr-6 text-xl"><span className="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-blue-700"><UsersRound className="h-5 w-5" /></span>Lab Administrators</DialogTitle><DialogDescription>{admins.length} administrator{admins.length === 1 ? "" : "s"} mapped to {savedLab.name}.</DialogDescription></DialogHeader></div>
          <div className="min-h-0 flex-1 overflow-auto bg-white">
            {admins.length === 0 ? <div className="m-5 grid min-h-52 place-items-center rounded-2xl border border-dashed border-[#ccd9dd] bg-[#fbfcfd] px-4 text-center"><div><span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-blue-50 text-blue-600"><UsersRound className="h-5 w-5" /></span><p className="mt-3 font-semibold text-slate-800">No administrators added</p><p className="mt-1 text-sm text-slate-500">Use Lab Profile Actions to add an administrator.</p></div></div> : (
              <Table className="min-w-[820px]"><TableHeader className="sticky top-0 z-10 bg-slate-50"><TableRow><TableHead className="h-12 pl-6 font-semibold">Administrator</TableHead><TableHead className="font-semibold">Contact</TableHead><TableHead className="font-semibold">Address</TableHead><TableHead className="font-semibold">Status</TableHead><TableHead className="pr-6 text-right font-semibold">Action</TableHead></TableRow></TableHeader><TableBody>{admins.map((admin) => <TableRow key={admin.id} className="hover:bg-teal-50/30"><TableCell className="py-4 pl-6"><div className="flex items-center gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-blue-500 to-teal-500 text-sm font-bold text-white">{String(admin.full_name || "A").trim().slice(0, 1).toUpperCase()}</span><div><p className="font-semibold text-slate-900">{admin.full_name}</p><p className="text-xs text-slate-500">Lab Administrator</p></div></div></TableCell><TableCell><div className="space-y-1"><p className="flex items-center gap-2 text-sm"><Mail className="h-3.5 w-3.5 text-slate-400" />{admin.email}</p><p className="flex items-center gap-2 text-sm text-slate-500"><Phone className="h-3.5 w-3.5 text-slate-400" />{admin.phone}</p></div></TableCell><TableCell className="max-w-[220px]"><p className="truncate text-sm text-slate-600">{admin.address || "—"}</p></TableCell><TableCell><Badge className={Number(admin.is_active) !== 0 ? "border border-emerald-200 bg-emerald-50 text-emerald-700" : "border border-slate-200 bg-slate-100 text-slate-600"}>{Number(admin.is_active) !== 0 ? "Active" : "Inactive"}</Badge></TableCell><TableCell className="pr-6 text-right"><DropdownMenu><DropdownMenuTrigger asChild><Button variant="outline" size="sm" className="h-9 rounded-lg border-[#cfdde1] bg-white px-4 shadow-sm focus-visible:ring-1 focus-visible:ring-offset-0">Action</Button></DropdownMenuTrigger><DropdownMenuContent align="end" className="w-44 rounded-xl"><DropdownMenuItem onClick={() => openAdminDetails(admin, "view")}><Eye className="mr-2 h-4 w-4" />View</DropdownMenuItem>{permission.canEdit ? <DropdownMenuItem onClick={() => openAdminDetails(admin, "edit")}><Edit3 className="mr-2 h-4 w-4" />Edit</DropdownMenuItem> : null}{permission.canEdit ? <DropdownMenuItem onClick={() => openResetPassword(admin)}><KeyRound className="mr-2 h-4 w-4" />Reset Password</DropdownMenuItem> : null}{permission.canEdit ? <DropdownMenuSeparator /> : null}{permission.canEdit ? <DropdownMenuItem disabled={adminUpdating} onClick={() => void toggleAdminStatus(admin)} className={Number(admin.is_active) !== 0 ? "text-amber-700" : "text-emerald-700"}><Power className="mr-2 h-4 w-4" />Mark {Number(admin.is_active) !== 0 ? "Inactive" : "Active"}</DropdownMenuItem> : null}</DropdownMenuContent></DropdownMenu></TableCell></TableRow>)}</TableBody></Table>
            )}
          </div>
          <div className="flex shrink-0 justify-end border-t border-[#e5eeec] bg-white px-5 py-4"><Button variant="outline" onClick={() => setAdminsListOpen(false)} className="rounded-xl">Close</Button></div>
        </DialogContent>
      </Dialog>

      <Dialog open={adminDetailsOpen} onOpenChange={(open) => { if (!adminUpdating) setAdminDetailsOpen(open); }}>
        <DialogContent className="max-h-[92vh] overflow-y-auto rounded-3xl border-[#d8e5e2] p-0 sm:max-w-xl">
          <div className="border-b border-[#e5eeec] bg-gradient-to-r from-[#f2faf8] to-white px-5 py-5 sm:px-6">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-3 pr-6 text-xl"><span className="grid h-10 w-10 place-items-center rounded-xl bg-teal-600 text-white">{adminDetailsMode === "view" ? <Eye className="h-5 w-5" /> : <Edit3 className="h-5 w-5" />}</span>{adminDetailsMode === "view" ? "Lab Admin Details" : "Edit Lab Admin"}</DialogTitle>
              <DialogDescription>{adminDetailsMode === "view" ? "View administrator account and access status." : "Update administrator name, mobile number and address."}</DialogDescription>
            </DialogHeader>
          </div>
          {selectedAdmin && adminDetailsMode === "view" ? (
            <div className="space-y-5 p-5 sm:p-6">
              <div className="flex flex-col items-center gap-3 rounded-2xl border border-teal-100 bg-teal-50/50 p-5 text-center sm:flex-row sm:text-left"><span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-gradient-to-br from-blue-500 to-teal-500 text-lg font-bold text-white">{String(selectedAdmin.full_name || "A").trim().slice(0, 1).toUpperCase()}</span><div className="min-w-0 flex-1"><p className="text-lg font-bold text-slate-900">{selectedAdmin.full_name}</p><p className="text-sm text-slate-500">Lab Administrator</p></div><Badge className={Number(selectedAdmin.is_active) !== 0 ? "border border-emerald-200 bg-emerald-50 text-emerald-700" : "border border-slate-200 bg-slate-100 text-slate-600"}>{Number(selectedAdmin.is_active) !== 0 ? "Active" : "Inactive"}</Badge></div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4"><p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Email</p><p className="mt-2 break-all font-medium text-slate-800">{selectedAdmin.email}</p></div>
                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4"><p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Mobile Number</p><p className="mt-2 font-medium text-slate-800">{selectedAdmin.phone}</p></div>
                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4 sm:col-span-2"><p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Address</p><p className="mt-2 font-medium text-slate-800">{selectedAdmin.address || "—"}</p></div>
              </div>
              <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end"><Button variant="outline" onClick={() => setAdminDetailsOpen(false)} className="rounded-xl">Close</Button>{permission.canEdit ? <Button onClick={() => setAdminDetailsMode("edit")} className="rounded-xl bg-teal-600 hover:bg-teal-700"><Edit3 className="mr-2 h-4 w-4" />Edit Admin</Button> : null}</div>
            </div>
          ) : selectedAdmin ? (
            <form autoComplete="off" onSubmit={(event) => { event.preventDefault(); void saveAdminChanges(); }} className="grid gap-4 p-5 sm:grid-cols-2 sm:p-6">
              <div className="space-y-2 sm:col-span-2"><RequiredLabel htmlFor="edit-admin-full-name">Full Name</RequiredLabel><Input id="edit-admin-full-name" name={`edit-lab-admin-full-name-${selectedAdmin.id}`} autoComplete="off" data-1p-ignore data-lpignore="true" value={editAdminForm.full_name} onChange={(event) => { setEditAdminForm((current) => ({ ...current, full_name: event.target.value })); setAdminErrors((current) => ({ ...current, full_name: "" })); }} aria-invalid={Boolean(adminErrors.full_name)} className="h-11 rounded-xl" />{adminErrors.full_name ? <p className="text-xs text-red-600">{adminErrors.full_name}</p> : null}</div>
              <div className="space-y-2"><Label htmlFor="edit-admin-email" className="font-semibold text-slate-700">Email</Label><Input id="edit-admin-email" type="email" value={editAdminForm.email} disabled className="h-11 cursor-not-allowed rounded-xl bg-slate-100 text-slate-500 opacity-100" /><p className="text-xs text-slate-400">Email cannot be changed.</p></div>
              <div className="space-y-2"><RequiredLabel htmlFor="edit-admin-phone">Mobile Number</RequiredLabel><Input id="edit-admin-phone" name={`edit-lab-admin-phone-${selectedAdmin.id}`} type="tel" autoComplete="off" value={editAdminForm.phone} maxLength={10} onChange={(event) => { setEditAdminForm((current) => ({ ...current, phone: event.target.value.replace(/\D/g, "").slice(0, 10) })); setAdminErrors((current) => ({ ...current, phone: "" })); }} aria-invalid={Boolean(adminErrors.phone)} className="h-11 rounded-xl" />{adminErrors.phone ? <p className="text-xs text-red-600">{adminErrors.phone}</p> : null}</div>
              <div className="space-y-2 sm:col-span-2"><Label htmlFor="edit-admin-address">Address</Label><Textarea id="edit-admin-address" value={editAdminForm.address} onChange={(event) => setEditAdminForm((current) => ({ ...current, address: event.target.value }))} className="min-h-24 rounded-xl" /></div>
              <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:col-span-2 sm:flex-row sm:justify-end"><Button type="button" variant="outline" onClick={() => setAdminDetailsOpen(false)} disabled={adminUpdating} className="rounded-xl">Cancel</Button><Button type="submit" disabled={adminUpdating} className="rounded-xl bg-teal-600 hover:bg-teal-700">{adminUpdating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}{adminUpdating ? "Saving..." : "Save Changes"}</Button></div>
            </form>
          ) : null}
        </DialogContent>
      </Dialog>

      <Dialog open={resetPasswordOpen} onOpenChange={(open) => { if (!adminUpdating) { setResetPasswordOpen(open); if (!open) { setResetPasswordForm({ password: "", confirmPassword: "" }); setResetPasswordError(""); } } }}>
        <DialogContent className="rounded-3xl border-[#d8e5e2] p-0 sm:max-w-md">
          <div className="border-b border-[#e5eeec] bg-gradient-to-r from-[#f2faf8] to-white px-5 py-5 sm:px-6">
            <DialogHeader><DialogTitle className="flex items-center gap-3 pr-6 text-xl"><span className="grid h-10 w-10 place-items-center rounded-xl bg-teal-600 text-white"><KeyRound className="h-5 w-5" /></span>Reset Password</DialogTitle><DialogDescription>Set a new password for {selectedAdmin?.full_name || "this Lab Admin"}. Their email will remain unchanged.</DialogDescription></DialogHeader>
          </div>
          <form autoComplete="off" onSubmit={(event) => { event.preventDefault(); void resetAdminPassword(); }} className="space-y-4 p-5 sm:p-6">
            <div className="space-y-2"><RequiredLabel htmlFor="reset-admin-password">New Password</RequiredLabel><Input id="reset-admin-password" type="password" name={`reset-lab-admin-password-${selectedAdmin?.id || "new"}`} autoComplete="new-password" data-1p-ignore data-lpignore="true" value={resetPasswordForm.password} onChange={(event) => { setResetPasswordForm((current) => ({ ...current, password: event.target.value })); setResetPasswordError(""); }} placeholder="Minimum 8 characters" className="h-11 rounded-xl" /></div>
            <div className="space-y-2"><RequiredLabel htmlFor="confirm-admin-password">Confirm New Password</RequiredLabel><Input id="confirm-admin-password" type="password" name={`confirm-lab-admin-password-${selectedAdmin?.id || "new"}`} autoComplete="new-password" data-1p-ignore data-lpignore="true" value={resetPasswordForm.confirmPassword} onChange={(event) => { setResetPasswordForm((current) => ({ ...current, confirmPassword: event.target.value })); setResetPasswordError(""); }} placeholder="Enter the new password again" aria-invalid={Boolean(resetPasswordError)} className="h-11 rounded-xl" />{resetPasswordError ? <p className="text-xs font-medium text-red-600">{resetPasswordError}</p> : null}</div>
            <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end"><Button type="button" variant="outline" onClick={() => setResetPasswordOpen(false)} disabled={adminUpdating} className="rounded-xl">Cancel</Button><Button type="submit" disabled={adminUpdating} className="rounded-xl bg-teal-600 hover:bg-teal-700">{adminUpdating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <KeyRound className="mr-2 h-4 w-4" />}{adminUpdating ? "Resetting..." : "Reset Password"}</Button></div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={adminOpen} onOpenChange={handleAdminOpenChange}>
        <DialogContent className="max-h-[90vh] overflow-y-auto rounded-3xl border-[#d8e5e2] p-0 sm:max-w-lg">
          <div className="border-b border-[#e5eeec] bg-gradient-to-r from-[#f2faf8] to-white px-6 py-5"><DialogHeader><DialogTitle className="flex items-center gap-3 text-xl"><span className="grid h-10 w-10 place-items-center rounded-xl bg-teal-600 text-white"><UserCog className="h-5 w-5" /></span>Add Lab Admin</DialogTitle><DialogDescription className="pt-1">The administrator will be mapped only to {lab.name}.</DialogDescription></DialogHeader></div>
          <form autoComplete="off" data-form-type="other" onSubmit={(event) => { event.preventDefault(); void addAdmin(); }} className="grid gap-4 p-6">
            <input type="email" name="username" autoComplete="username" tabIndex={-1} aria-hidden="true" defaultValue="" className="pointer-events-none absolute h-0 w-0 opacity-0" />
            <input type="password" name="password" autoComplete="current-password" tabIndex={-1} aria-hidden="true" defaultValue="" className="pointer-events-none absolute h-0 w-0 opacity-0" />
            {([['full_name', 'Full Name', 'text'], ['email', 'Email', 'email'], ['phone', 'Mobile Number', 'tel'], ['password', 'Temporary Password', 'password']] as const).map(([field, label, type]) => <div key={field} className="space-y-2"><RequiredLabel htmlFor={`admin-${field}`}>{label}</RequiredLabel><Input id={`admin-${field}`} name={`new-lab-admin-${field}-${lab.id}`} type={type} autoComplete={field === "password" ? "new-password" : "off"} data-1p-ignore data-lpignore="true" value={adminForm[field]} maxLength={field === "phone" ? 10 : undefined} onChange={(e) => { const value = field === "phone" ? e.target.value.replace(/\D/g, "").slice(0, 10) : e.target.value; setAdminForm((current) => ({ ...current, [field]: value })); setAdminErrors((current) => ({ ...current, [field]: "" })); }} aria-invalid={Boolean(adminErrors[field])} className="h-11 rounded-xl" />{adminErrors[field] ? <p className="text-xs text-red-600">{adminErrors[field]}</p> : null}</div>)}
            <div className="space-y-2"><Label htmlFor="admin-address">Address</Label><Textarea id="admin-address" name={`new-lab-admin-address-${lab.id}`} autoComplete="off" data-1p-ignore data-lpignore="true" value={adminForm.address} onChange={(e) => setAdminForm((current) => ({ ...current, address: e.target.value }))} placeholder={lab.address} className="rounded-xl" /></div>
            <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end"><Button type="button" variant="outline" onClick={() => handleAdminOpenChange(false)} disabled={adminSaving} className="rounded-xl">Cancel</Button><Button type="submit" disabled={adminSaving} className="rounded-xl bg-teal-600 hover:bg-teal-700">{adminSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Plus className="mr-2 h-4 w-4" />}{adminSaving ? "Adding..." : "Add Lab Admin"}</Button></div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
