import { useEffect, useMemo, useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { useRef } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { RefreshButton } from "@/components/common/RefreshButton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  ColumnMenuContent,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Loader2,
  RefreshCcw,
  Plus,
  Pencil,
  Eye,
  EyeOff,
  Trash2,
  Search,
  ShieldCheck,
  Columns3,
  UserPlus,
  LockKeyhole,
  UserRound,
  Mail,
  Phone,
  Building2,
  Stethoscope,
  GraduationCap,
  BadgeCheck,
  CalendarDays,
  MapPin,
  IndianRupee,
  Clock3,
  Briefcase,
  ChevronDown,
  ChevronUp,
  Hash,
  Layers,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  DEFAULT_PAGE_SIZE,
  PAGINATION_VISIBILITY_THRESHOLD,
} from "@/config/pagination";
import {
  createRolePermission,
  deleteSystemObject,
  createSystemObject,
  createUserRole,
  fetchSystemObjectById,
  fetchRolePermissions,
  fetchSystemObjects,
  fetchUserRoles,
  normalizeRoleName,
  prettifyRoleName,
  type RolePermissionRecord,
  type SystemObject,
  type UserRoleRecord,
  updateSystemObject,
  updateRolePermission,
  updateUserRole,
} from "@/features/admin/services/roleManagementApi";
import {
  createClinicUser,
  createPatientUser,
  fetchStaffUsers,
  deleteStaff,
  fetchStaffById,
  resetStaffPassword,
  type ApiUser,
  updateClinicUser,
} from "@/features/admin/services/userManagementApi";
import { useAuth } from "@/contexts/AuthContext";
import { useObjectPermission } from "@/features/permissions/useObjectPermission";
import { MultiSearchableDropdown, SearchableDropdown } from "@/components/landing/doctorSearch";
import { DoctorConsultationFeesCard } from "@/components/doctors/DoctorConsultationFeesCard";
import { DoctorScheduleCard } from "@/components/doctors/DoctorScheduleCard";
import {
  masterDataService,
  type MasterDataItem,
} from "@/services/api/masterDataService";
import { isHospitalEntity } from "@/utils/facilityHelper";
import { apiRequest } from "@/services/api/client";
import { asArray } from "@/services/api/response";
import {
  isOptionalTenDigitPhone,
  isTenDigitPhone,
  TEN_DIGIT_PHONE_MESSAGE,
} from "@/utils/phoneValidation";

type PermissionKey = "view" | "add" | "edit" | "delete" | "execute";
type PermissionDraft = Record<PermissionKey, boolean>;
type UserColumnKey =
  | "id"
  | "user"
  | "clinic"
  | "email"
  | "role"
  | "phone"
  | "address"
  | "department"
  | "specialization"
  | "is_doctor"
  | "created_at"
  | "status"
  | "actions";
type ObjectColumnKey =
  | "id"
  | "display_name"
  | "object_name"
  | "module"
  | "description"
  | "actions";
type ClinicOption = { id: string; name: string };
type RolePermissionsSection = "user-management" | "roles-permissions";
type PlanFeatureApiRow = {
  plan_id?: string | number | null;
  sys_obj_id?: string | number | null;
  is_enabled?: string | number | boolean | null;
};

const USER_COLUMNS_STORAGE_KEY = "role_permissions_user_columns_v1";
const OBJECT_COLUMNS_STORAGE_KEY = "role_permissions_object_columns_v1";

const defaultUserColumnVisibility: Record<UserColumnKey, boolean> = {
  id: true,
  user: true,
  clinic: true,
  email: true,
  role: true,
  phone: true,
  address: false,
  department: false,
  specialization: false,
  is_doctor: true,
  created_at: false,
  status: true,
  actions: true,
};

const defaultObjectColumnVisibility: Record<ObjectColumnKey, boolean> = {
  id: true,
  display_name: true,
  object_name: true,
  module: true,
  description: true,
  actions: true,
};

const permissionColumns: Array<{ key: PermissionKey; label: string }> = [
  { key: "add", label: "Create" },
  { key: "view", label: "Read" },
  { key: "edit", label: "Update" },
  { key: "delete", label: "Delete" },
  { key: "execute", label: "Execute" },
];

const getManageableRoles = (
  roleList: UserRoleRecord[],
  currentRole: string,
) => {
  if (currentRole !== "clinic_admin") {
    return roleList;
  }

  return roleList.filter((item) => {
    const normalized = normalizeRoleName(item.role_name);
    return normalized !== "super_admin" && normalized !== "clinic_admin";
  });
};

const buildRoleCatalog = (fetchedRoles: UserRoleRecord[]) => {
  const roleMap = new Map<string, UserRoleRecord>();

  for (let index = fetchedRoles.length - 1; index >= 0; index -= 1) {
    const role = fetchedRoles[index];
    roleMap.set(normalizeRoleName(role.role_name), role);
  }

  return Array.from(roleMap.values());
};

const buildPermissionRoleOptions = ({
  customRoleSetupRoleId,
  currentRole,
  permissionList,
  roleList,
}: {
  customRoleSetupRoleId: string;
  currentRole: string;
  permissionList: RolePermissionRecord[];
  roleList: UserRoleRecord[];
}) => {
  const baseRoles = getManageableRoles(roleList, currentRole);
  const options = [...baseRoles];
  const roleIds = new Set(baseRoles.map((role) => String(role.role_id).trim()));

  permissionList.forEach((permission) => {
    const roleId = String(permission.role_id || "").trim();
    if (!roleId || roleIds.has(roleId)) {
      return;
    }

    const matchingRole = roleList.find(
      (role) => String(role.role_id).trim() === roleId,
    );
    if (!matchingRole) {
      return;
    }

    roleIds.add(roleId);
    options.push(matchingRole);
  });

  if (customRoleSetupRoleId && !roleIds.has(customRoleSetupRoleId)) {
    const setupRole = roleList.find((role) => role.role_id === customRoleSetupRoleId);
    if (setupRole) {
      options.unshift(setupRole);
    }
  }

  return options;
};

const getRolesAssignedToUsers = (
  roleList: UserRoleRecord[],
  userList: ApiUser[],
) => {
  const roleByName = new Map(
    roleList.map((role) => [normalizeRoleName(role.role_name), role]),
  );
  const seen = new Set<string>();

  return userList.reduce<UserRoleRecord[]>((assignedRoles, user) => {
    const normalized = normalizeRoleName(user.role);
    if (!normalized || seen.has(normalized)) {
      return assignedRoles;
    }

    const role = roleByName.get(normalized);
    if (!role) {
      return assignedRoles;
    }

    seen.add(normalized);
    assignedRoles.push(role);
    return assignedRoles;
  }, []);
};

const getClinicOptionsFromResponse = (response: unknown): ClinicOption[] => {
  const directRows = asArray<any>(response);
  const clinicRows =
    directRows.length > 0
      ? directRows
      : response && typeof response === "object"
        ? asArray<any>((response as Record<string, unknown>).clinics)
        : [];

  return clinicRows
    .map((clinic: any) => ({
      id: String(clinic?.id ?? clinic?.clinic_id ?? "").trim(),
      name: String(
        clinic?.name ?? clinic?.clinic_name ?? "Unnamed Clinic",
      ).trim(),
    }))
    .filter((clinic) => clinic.id);
};

const getRowsFromApiShape = <T,>(response: unknown): T[] => {
  const rows = asArray<T>(response);
  if (rows.length > 0) {
    return rows;
  }

  if (response && typeof response === "object") {
    const result = (response as Record<string, unknown>).result;
    if (Array.isArray(result)) {
      return result as T[];
    }
  }

  return [];
};

const isEnabledFlag = (value: unknown) => {
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value === 1;
  if (typeof value === "string") {
    return ["1", "true", "yes", "y"].includes(value.trim().toLowerCase());
  }
  return false;
};

export default function RolePermissionsPage({
  section = "user-management",
}: {
  section?: RolePermissionsSection;
}) {
  const [searchParams] = useSearchParams();
  const PAGE_SIZE = DEFAULT_PAGE_SIZE;
  const { user, role, isMultiPlan, assignedClinics, activeClinicId, activeClinic } = useAuth();
  const normalizedRole = normalizeRoleName(role || "");
  const isSuperAdmin = normalizedRole === "super_admin";
  const isClinicAdmin = normalizedRole === "clinic_admin";
  const leavesAttendancePerm = useObjectPermission("leaves_attendance");
  const authUser = user as {
    id?: string | number | null;
    userId?: string | number | null;
    clinicId?: string | number | null;
    clinic_id?: string | number | null;
    activeClinicId?: string | number | null;
  } | null;
  const authUserId = String(
    authUser?.id ?? authUser?.userId ?? sessionStorage.getItem("user_id") ?? "",
  ).trim();
  const managedClinicId = String(
    activeClinicId ??
    authUser?.activeClinicId ??
      authUser?.clinicId ??
      authUser?.clinic_id ??
      sessionStorage.getItem("activeClinicId") ??
      sessionStorage.getItem("clinic_id") ??
      "",
  ).trim();
  const canChooseClinicForCreate =
    isSuperAdmin || (isClinicAdmin && isMultiPlan);
  const isHospitalMode = isSuperAdmin || isHospitalEntity(activeClinic?.entity_type);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [roles, setRoles] = useState<UserRoleRecord[]>([]);
  const [systemObjects, setSystemObjects] = useState<SystemObject[]>([]);
  const [permissions, setPermissions] = useState<RolePermissionRecord[]>([]);
  const [users, setUsers] = useState<ApiUser[]>([]);
  const [planSystemObjectIds, setPlanSystemObjectIds] = useState<Set<string>>(
    () => new Set(),
  );

  const [searchText, setSearchText] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState(
    searchParams.get("status") === "active" ? "active" : "all",
  );
  const [clinicFilter, setClinicFilter] = useState("all");

  const [selectedUserId, setSelectedUserId] = useState<string>("");
  const [selectedPermissionRoleId, setSelectedPermissionRoleId] =
    useState<string>("");
  const [selectedPermissionClinicId, setSelectedPermissionClinicId] =
    useState<string>("");
  const [detailsTab, setDetailsTab] = useState("roles");

  const [permissionDrafts, setPermissionDrafts] = useState<
    Record<string, PermissionDraft>
  >({});
  const [dirtyPermissionKeys, setDirtyPermissionKeys] = useState<
    Record<string, boolean>
  >({});
  const [savingPermissions, setSavingPermissions] = useState(false);

  const [createUserOpen, setCreateUserOpen] = useState(false);
  const [createUserEmail, setCreateUserEmail] = useState("");
  const [createUserPassword, setCreateUserPassword] = useState("");
  const [createUserRoleName, setCreateUserRoleName] = useState("");
  const [createUserFullName, setCreateUserFullName] = useState("");
  const [createUserPhone, setCreateUserPhone] = useState("");
  const [createUserAddress, setCreateUserAddress] = useState("");
  const [createUserEmployeeCode, setCreateUserEmployeeCode] = useState("");
  const [createUserDepartment, setCreateUserDepartment] = useState("");
  const [createUserDepartmentId, setCreateUserDepartmentId] = useState("");
  const [createUserDesignationId, setCreateUserDesignationId] = useState("");
  const [createUserDepartmentIds, setCreateUserDepartmentIds] = useState<number[]>([]);
  const [showMoreCreateDetails, setShowMoreCreateDetails] = useState(false);
  const [createUserSpecialization, setCreateUserSpecialization] = useState("");
  const [masterDepartments, setMasterDepartments] = useState<MasterDataItem[]>([]);
  const [masterSpecializations, setMasterSpecializations] = useState<MasterDataItem[]>([]);
  const [masterDesignations, setMasterDesignations] = useState<MasterDataItem[]>([]);
  const [createUserQualification, setCreateUserQualification] = useState("");
  const [createUserRegistrationNumber, setCreateUserRegistrationNumber] =
    useState("");
  const [createUserExperienceYears, setCreateUserExperienceYears] =
    useState("");
  const [createUserConsultationFee, setCreateUserConsultationFee] =
    useState("");
  const [createUserAvailableDays, setCreateUserAvailableDays] = useState("");
  const [createUserClinicId, setCreateUserClinicId] = useState("");
  const [createUserErrors, setCreateUserErrors] = useState<
    Record<string, string>
  >({});
  const [createPatientFullName, setCreatePatientFullName] = useState("");
  const [createPatientPhone, setCreatePatientPhone] = useState("");
  const [createPatientEmail, setCreatePatientEmail] = useState("");
  const [createPatientGender, setCreatePatientGender] = useState("");
  const [createPatientDob, setCreatePatientDob] = useState("");
  const [createPatientBloodGroup, setCreatePatientBloodGroup] = useState("");
  const [createPatientAddress, setCreatePatientAddress] = useState("");
  const [createPatientCity, setCreatePatientCity] = useState("");
  const [createPatientState, setCreatePatientState] = useState("");
  const [createPatientEmergencyPhone, setCreatePatientEmergencyPhone] =
    useState("");
  const [createPatientPortalEnabled, setCreatePatientPortalEnabled] =
    useState(false);
  const [createPatientPortalPassword, setCreatePatientPortalPassword] =
    useState("");
  const [clinicOptions, setClinicOptions] = useState<ClinicOption[]>([]);
  const [loadingPermissions, setLoadingPermissions] = useState(false);
  const canChoosePermissionClinic =
    canChooseClinicForCreate && clinicOptions.length > 0;
  const [creatingUser, setCreatingUser] = useState(false);
  const [editUserOpen, setEditUserOpen] = useState(false);
  const [viewUserOpen, setViewUserOpen] = useState(false);
  const [viewingUser, setViewingUser] = useState<ApiUser | null>(null);
  const [editingUserId, setEditingUserId] = useState("");
  const [editUserFullName, setEditUserFullName] = useState("");
  const [editUserEmail, setEditUserEmail] = useState("");
  const [editUserRoleName, setEditUserRoleName] = useState("");
  const [editUserOriginalRoleName, setEditUserOriginalRoleName] = useState("");
  const [editUserPhone, setEditUserPhone] = useState("");
  const [editUserAddress, setEditUserAddress] = useState("");
  const [editUserEmployeeCode, setEditUserEmployeeCode] = useState("");
  const [editUserDepartment, setEditUserDepartment] = useState("");
  const [editUserDepartmentId, setEditUserDepartmentId] = useState("");
  const [editUserDesignationId, setEditUserDesignationId] = useState("");
  const [editUserDepartmentIds, setEditUserDepartmentIds] = useState<number[]>([]);
  const [showMoreEditDetails, setShowMoreEditDetails] = useState(false);
  const [editUserSpecialization, setEditUserSpecialization] = useState("");
  const [editUserQualification, setEditUserQualification] = useState("");
  const [editUserRegistrationNumber, setEditUserRegistrationNumber] =
    useState("");
  const [editUserExperienceYears, setEditUserExperienceYears] = useState("");
  const [editUserConsultationFee, setEditUserConsultationFee] = useState("");
  const [editUserAvailableDays, setEditUserAvailableDays] = useState("");
  const [editUserIsDoctor, setEditUserIsDoctor] = useState(false);
  const [editUserIsActive, setEditUserIsActive] = useState(true);
  const [editUserErrors, setEditUserErrors] = useState<Record<string, string>>({});
  const [updatingUser, setUpdatingUser] = useState(false);
  const [resettingPassword, setResettingPassword] = useState(false);
  const [resetPasswordOpen, setResetPasswordOpen] = useState(false);
  const [resetPasswordValue, setResetPasswordValue] = useState("");
  const [resetPasswordConfirm, setResetPasswordConfirm] = useState("");
  const [showResetPassword, setShowResetPassword] = useState(false);
  const [showResetPasswordConfirm, setShowResetPasswordConfirm] = useState(false);
  const [resetPasswordErrors, setResetPasswordErrors] = useState<
    Record<string, string>
  >({});
  const [deletingUser, setDeletingUser] = useState(false);

  const [roleDialogOpen, setRoleDialogOpen] = useState(false);
  const [roleMode, setRoleMode] = useState<"create" | "edit">("create");
  const [roleName, setRoleName] = useState("");
  const [editingRoleId, setEditingRoleId] = useState("");
  const [submittingRole, setSubmittingRole] = useState(false);
  const [customRoleSetupRoleId, setCustomRoleSetupRoleId] = useState("");

  const [objectDialogOpen, setObjectDialogOpen] = useState(false);
  const [objectMode, setObjectMode] = useState<"create" | "edit">("create");
  const [editingObjectId, setEditingObjectId] = useState("");
  const [objectDisplayName, setObjectDisplayName] = useState("");
  const [objectModule, setObjectModule] = useState("");
  const [objectDescription, setObjectDescription] = useState("");
  const [submittingObject, setSubmittingObject] = useState(false);
  const [objectSearch, setObjectSearch] = useState("");
  const [userPage, setUserPage] = useState(1);
  const [objectPage, setObjectPage] = useState(1);
  const [userColumnVisibility, setUserColumnVisibility] = useState<
    Record<UserColumnKey, boolean>
  >(() => {
    try {
      const raw = sessionStorage.getItem(USER_COLUMNS_STORAGE_KEY);
      if (!raw) return defaultUserColumnVisibility;
      return {
        ...defaultUserColumnVisibility,
        ...(JSON.parse(raw) as Partial<Record<UserColumnKey, boolean>>),
      };
    } catch {
      return defaultUserColumnVisibility;
    }
  });
  const [objectColumnVisibility, setObjectColumnVisibility] = useState<
    Record<ObjectColumnKey, boolean>
  >(() => {
    try {
      const raw = sessionStorage.getItem(OBJECT_COLUMNS_STORAGE_KEY);
      if (!raw) return defaultObjectColumnVisibility;
      return {
        ...defaultObjectColumnVisibility,
        ...(JSON.parse(raw) as Partial<Record<ObjectColumnKey, boolean>>),
      };
    } catch {
      return defaultObjectColumnVisibility;
    }
  });
  const lastLoadedPermissionClinicIdRef = useRef("");

  const activeMasterClinicId = useMemo(() => {
    if (createUserOpen && createUserClinicId) return Number(createUserClinicId);
    if (editUserOpen && editingUserId) {
      const target = users.find((u) => u.id === editingUserId);
      if (target?.clinic_id) return Number(target.clinic_id);
    }
    return managedClinicId ? Number(managedClinicId) : null;
  }, [createUserClinicId, createUserOpen, editUserOpen, editingUserId, managedClinicId, users]);

  useEffect(() => {
    if (!createUserOpen && !editUserOpen && !viewUserOpen) return;
    let cancelled = false;
    const loadMasterOptions = async () => {
      try {
        const [depts, specs, desigs] = await Promise.all([
          masterDataService.list("departments", { clinicId: activeMasterClinicId }),
          masterDataService.list("specializations", { clinicId: activeMasterClinicId }),
          masterDataService.list("designations", { clinicId: activeMasterClinicId }),
        ]);
        if (cancelled) return;
        setMasterDepartments(depts);
        setMasterSpecializations(specs);
        setMasterDesignations(desigs);
      } catch {
        // Non-blocking fallback when user lacks master_data read permission
      }
    };
    void loadMasterOptions();
    return () => {
      cancelled = true;
    };
  }, [activeMasterClinicId, createUserOpen, editUserOpen, viewUserOpen]);

  const departmentOptions = useMemo(
    () => masterDepartments.map((d) => ({ value: String(d.id), label: d.name })),
    [masterDepartments],
  );
  const designationOptions = useMemo(
    () => masterDesignations.map((d) => ({ value: String(d.id), label: d.name })),
    [masterDesignations],
  );
  const getSpecializationOptionsForDept = (deptIdStr: string) => {
    const deptIdNum = Number(deptIdStr || 0);
    if (!deptIdNum) {
      return masterSpecializations.map((s) => ({ value: s.name, label: s.name }));
    }
    const directMatches = masterSpecializations.filter(
      (s) => Number(s.department_id || 0) === deptIdNum,
    );
    if (directMatches.length > 0) {
      const unmappedCustom = masterSpecializations.filter((s) => !s.department_id);
      return [...directMatches, ...unmappedCustom].map((s) => ({
        value: s.name,
        label: s.name,
      }));
    }
    // Non-clinical / unmapped departments (e.g. Billing & Accounts) — keep all options accessible
    return masterSpecializations.map((s) => ({ value: s.name, label: s.name }));
  };
  const createSpecializationOptions = useMemo(
    () => getSpecializationOptionsForDept(createUserDepartmentId),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [masterSpecializations, createUserDepartmentId],
  );
  const editSpecializationOptions = useMemo(
    () => getSpecializationOptionsForDept(editUserDepartmentId),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [masterSpecializations, editUserDepartmentId],
  );
  const specializationOptions = masterSpecializations;

  const loadPlanSystemObjectIds = async (clinicId: string) => {
    if (!clinicId) {
      return new Set<string>();
    }

    const clinicPayload = await apiRequest<any>(
      `/clinics/${encodeURIComponent(clinicId)}`,
    );
    const clinic =
      clinicPayload?.clinic ??
      clinicPayload?.data?.clinic ??
      clinicPayload?.data ??
      clinicPayload;
    const planId = String(clinic?.plan_id ?? "").trim();

    if (!planId) {
      return new Set<string>();
    }

    const featuresPayload = await apiRequest<any>("/planFeatures/");
    const featureRows = getRowsFromApiShape<PlanFeatureApiRow>(featuresPayload);

    return new Set(
      featureRows
        .filter(
          (feature) =>
            String(feature.plan_id ?? "").trim() === planId &&
            isEnabledFlag(feature.is_enabled) &&
            String(feature.sys_obj_id ?? "").trim(),
        )
        .map((feature) => String(feature.sys_obj_id).trim()),
    );
  };

  const roleIdByName = useMemo(() => {
    const map = new Map<string, string>();
    roles.forEach((role) =>
      map.set(normalizeRoleName(role.role_name), role.role_id),
    );
    console.log(
      "Roles:",
      roles.map((r) => ({
        id: r.role_id,
        name: r.role_name,
        normalized: normalizeRoleName(r.role_name),
      })),
    );
    console.log(
      "User roles:",
      users.map((u) => ({
        name: u.full_name,
        role: u.role,
        normalized: normalizeRoleName(u.role),
      })),
    );
    return map;
  }, [roles]);

  const userCountByRoleId = useMemo(() => {
    const counts: Record<string, number> = {};
    users.forEach((user) => {
      const roleId = roleIdByName.get(normalizeRoleName(user.role));
      if (!roleId) {
        return;
      }
      counts[roleId] = (counts[roleId] || 0) + 1;
    });
    return counts;
  }, [users, roleIdByName]);

  const permissionMap = useMemo(() => {
    const map = new Map<string, RolePermissionRecord>();
    permissions.forEach((record) => {
      const key = `${record.role_id}:${record.sys_obj_id}`;
      const existing = map.get(key);
      if (
        !existing ||
        Number(record.permission_id || 0) > Number(existing.permission_id || 0)
      ) {
        map.set(key, record);
      }
    });
    return map;
  }, [permissions]);

  const selectedUser = useMemo(
    () => users.find((item) => item.id === selectedUserId) ?? null,
    [users, selectedUserId],
  );

  const allowedClinicIds = useMemo(() => {
    if (!isClinicAdmin) return new Set<string>();
    const sourceClinics = clinicOptions.length ? clinicOptions : assignedClinics || [];
    const ids = sourceClinics
      .map((c: any) => String(c?.id ?? "").trim())
      .filter(Boolean);
    if (ids.length === 0 && managedClinicId) {
      ids.push(managedClinicId);
    }
    return new Set(ids);
  }, [isClinicAdmin, clinicOptions, assignedClinics, managedClinicId]);

  const filteredUsers = useMemo(() => {
    return users.filter((user) => {
      if (normalizeRoleName(user.role) === "patient") {
        return false;
      }
      if (
        isClinicAdmin &&
        !allowedClinicIds.has(String(user.clinic_id || "").trim())
      ) {
        return false;
      }
      const text = searchText.trim().toLowerCase();
      const matchesText =
        !text ||
        user.full_name.toLowerCase().includes(text) ||
        user.email.toLowerCase().includes(text);
      const matchesRole =
        roleFilter === "all" ||
        normalizeRoleName(user.role) === normalizeRoleName(roleFilter);
      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" ? user.is_active : !user.is_active);
      const matchesClinic =
        clinicFilter === "all" || String(user.clinic_id || "") === clinicFilter;
      return matchesText && matchesRole && matchesStatus && matchesClinic;
    });
  }, [
    users,
    searchText,
    roleFilter,
    statusFilter,
    clinicFilter,
    isClinicAdmin,
    allowedClinicIds,
  ]);

  const clinicFilterOptions = useMemo(() => {
    if (clinicOptions.length) {
      return clinicOptions.filter(
        (clinic) => !isClinicAdmin || allowedClinicIds.has(clinic.id),
      );
    }

    const map = new Map<string, string>();
    users.forEach((u) => {
      const id = String(u.clinic_id || "").trim();
      if (!id) return;
      if (isClinicAdmin && !allowedClinicIds.has(id)) return;
      map.set(id, String(u.clinic_name || `Clinic #${id}`));
    });
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [clinicOptions, users, isClinicAdmin, allowedClinicIds]);

  const filteredObjects = useMemo(() => {
    const text = objectSearch.trim().toLowerCase();
    if (!text) {
      return systemObjects;
    }
    return systemObjects.filter(
      (item) =>
        item.object_name.toLowerCase().includes(text) ||
        (item.system_object_name ?? "").toLowerCase().includes(text) ||
        (item.module ?? "").toLowerCase().includes(text) ||
        (item.description ?? "").toLowerCase().includes(text),
    );
  }, [systemObjects, objectSearch]);

  const clinicPermissionObjects = useMemo(() => {
    const objectById = new Map<string, SystemObject>();

    systemObjects
      .filter((object) => planSystemObjectIds.has(object.sys_obj_id))
      .forEach((object) => {
        objectById.set(object.sys_obj_id, object);
      });

    permissions
      .filter((permission) => {
        const permissionClinicId = String(permission.clinic_id ?? "").trim();
        return (
          !selectedPermissionClinicId ||
          !permissionClinicId ||
          permissionClinicId === selectedPermissionClinicId
        );
      })
      .filter((permission) => planSystemObjectIds.has(permission.sys_obj_id))
      .forEach((permission) => {
        if (!permission.sys_obj_id || objectById.has(permission.sys_obj_id)) {
          return;
        }

        objectById.set(permission.sys_obj_id, {
          sys_obj_id: permission.sys_obj_id,
          object_name: permission.object_name ?? "",
          system_object_name:
            permission.system_object_name ?? permission.display_name ?? null,
          display_name: permission.display_name ?? null,
          module: permission.module ?? null,
          description: permission.description ?? null,
        });
      });

    return Array.from(objectById.values()).filter(
      (object) => object.sys_obj_id && object.object_name,
    );
  }, [
    permissions,
    planSystemObjectIds,
    selectedPermissionClinicId,
    systemObjects,
  ]);

  const selectedPermissionMatrixObjects = useMemo(() => {
    if (!selectedPermissionRoleId) {
      return [];
    }

    return clinicPermissionObjects;
  }, [clinicPermissionObjects, selectedPermissionRoleId]);

  const selectedRoleHasPermissionRows = useMemo(
    () =>
      Boolean(
        selectedPermissionRoleId &&
        permissions.some(
          (permission) => permission.role_id === selectedPermissionRoleId,
        ),
      ),
    [permissions, selectedPermissionRoleId],
  );

  const isCustomRoleSetupActive =
    Boolean(selectedPermissionRoleId) &&
    selectedPermissionRoleId === customRoleSetupRoleId &&
    !selectedRoleHasPermissionRows;

  const userTotalPages = Math.max(
    1,
    Math.ceil(filteredUsers.length / PAGE_SIZE),
  );
  const objectTotalPages = Math.max(
    1,
    Math.ceil(filteredObjects.length / PAGE_SIZE),
  );

  const pagedUsers = useMemo(() => {
    const start = (userPage - 1) * PAGE_SIZE;
    return filteredUsers.slice(start, start + PAGE_SIZE);
  }, [filteredUsers, userPage]);

  const pagedObjects = useMemo(() => {
    const start = (objectPage - 1) * PAGE_SIZE;
    return filteredObjects.slice(start, start + PAGE_SIZE);
  }, [filteredObjects, objectPage]);

  const manageableRoles = useMemo(() => {
    return getManageableRoles(roles, normalizedRole);
  }, [roles, normalizedRole]);

  const permissionRoleOptions = useMemo(() => {
    return buildPermissionRoleOptions({
      customRoleSetupRoleId,
      currentRole: normalizedRole,
      permissionList: permissions,
      roleList: roles,
    });
  }, [
    customRoleSetupRoleId,
    normalizedRole,
    permissions,
    roles,
  ]);

  const staffRoleOptions = useMemo(
    () =>
      manageableRoles.filter(
        (item) => normalizeRoleName(item.role_name) !== "patient",
      ),
    [manageableRoles],
  );
  const isDoctorCreateRole = normalizeRoleName(createUserRoleName) === "doctor";
  const isNurseCreateRole = normalizeRoleName(createUserRoleName) === "nurse";
  const isDoctorEditRole = normalizeRoleName(editUserRoleName) === "doctor";
  const isNurseEditRole = normalizeRoleName(editUserRoleName) === "nurse";
  const hasDoctorEditProfile = isDoctorEditRole || editUserIsDoctor;
  const isProtectedAdminEditRole = ["admin", "clinic_admin", "super_admin"].includes(
    normalizeRoleName(editUserOriginalRoleName),
  );

  const visibleUserColumnCount = useMemo(
    () => Object.values(userColumnVisibility).filter(Boolean).length || 1,
    [userColumnVisibility],
  );

  const visibleObjectColumnCount = useMemo(
    () => Object.values(objectColumnVisibility).filter(Boolean).length || 1,
    [objectColumnVisibility],
  );

  const toObjectNameKey = (value: string) =>
    value
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .replace(/_+/g, "_");

  const generatedObjectName = useMemo(
    () => toObjectNameKey(objectDisplayName),
    [objectDisplayName],
  );
  const loadData = async (showLoader = true) => {
    if (showLoader) {
      setLoading(true);
    } else {
      setRefreshing(true);
    }

    try {
      const objectResult = await fetchSystemObjects()
        .then((value) => ({ status: "fulfilled", value }) as const)
        .catch((reason) => ({ status: "rejected", reason }) as const);

      const objectList =
        objectResult.status === "fulfilled" ? objectResult.value : [];

      if (objectResult.status === "rejected") {
        console.error("Failed to load system objects:", objectResult.reason);
      }

      let allUsers: ApiUser[] = [];
      let fetchedClinics: ClinicOption[] = [];
      try {
        if (!isSuperAdmin && !managedClinicId) {
          throw new Error("Clinic mapping not found for current admin");
        }
        allUsers = await fetchStaffUsers({
          clinicId: isSuperAdmin
            ? null
            : normalizedRole === "clinic_admin"
              ? null
              : managedClinicId,
          status: "all",
        });
      } catch (error) {
        console.error("Failed to load staff users:", error);
      }
      if (canChooseClinicForCreate) {
        try {
          const response = await apiRequest<
            Record<string, unknown> | unknown[]
          >("/clinics/my-clinics");
          fetchedClinics = getClinicOptionsFromResponse(response);
          if (fetchedClinics.length === 0) {
            toast.error("No clinics found to assign user.");
          }
          console.log("response", fetchedClinics);
        } catch (error) {
          console.error("Failed to load clinics:", error);
          toast.error(
            error instanceof Error ? error.message : "Failed to load clinics",
          );
          fetchedClinics = (assignedClinics || [])
            .map((clinic: any) => ({
              id: String(clinic?.id ?? "").trim(),
              name: String(clinic?.name ?? "Unnamed Clinic").trim(),
            }))
            .filter((clinic) => clinic.id);
        }
      }

      const defaultPermissionClinicId = canChooseClinicForCreate
        ? managedClinicId || fetchedClinics[0]?.id || ""
        : managedClinicId;
      const hasCurrentPermissionClinic =
        canChooseClinicForCreate &&
        fetchedClinics.some(
          (clinic) => clinic.id === selectedPermissionClinicId,
        );
      const nextPermissionClinicId = hasCurrentPermissionClinic
        ? selectedPermissionClinicId
        : defaultPermissionClinicId;

      const [roleResult, permissionResult, planObjectResult] =
        nextPermissionClinicId
          ? await Promise.allSettled([
              fetchUserRoles(nextPermissionClinicId),
              fetchRolePermissions(nextPermissionClinicId),
              loadPlanSystemObjectIds(nextPermissionClinicId),
            ])
          : [
              {
                status: "fulfilled" as const,
                value: [] as UserRoleRecord[],
              },
              {
                status: "fulfilled" as const,
                value: [] as RolePermissionRecord[],
              },
              {
                status: "fulfilled" as const,
                value: new Set<string>(),
              },
            ];

      const fetchedRoleList =
        roleResult.status === "fulfilled" ? roleResult.value : [];
      const permissionList =
        permissionResult.status === "fulfilled" ? permissionResult.value : [];
      const roleList = buildRoleCatalog(fetchedRoleList);
      const planObjectIds =
        planObjectResult.status === "fulfilled"
          ? planObjectResult.value
          : new Set<string>();

      if (nextPermissionClinicId && roleResult.status === "rejected") {
        console.error("Failed to load roles:", roleResult.reason);
      }
      if (nextPermissionClinicId && permissionResult.status === "rejected") {
        console.error(
          "Failed to load role permissions:",
          permissionResult.reason,
        );
      }
      if (nextPermissionClinicId && planObjectResult.status === "rejected") {
        console.error("Failed to load plan features:", planObjectResult.reason);
      }

      lastLoadedPermissionClinicIdRef.current =
        nextPermissionClinicId &&
        roleResult.status === "fulfilled" &&
        permissionResult.status === "fulfilled"
          ? nextPermissionClinicId
          : "";

      setRoles(roleList);
      setSystemObjects(objectList);
      setPermissions(permissionList);
      setPlanSystemObjectIds(planObjectIds);
      setUsers(allUsers);
      setClinicOptions(fetchedClinics);
      setSelectedPermissionClinicId(nextPermissionClinicId);
      if (canChooseClinicForCreate) {
        setCreateUserClinicId(
          (current) =>
            current || managedClinicId || fetchedClinics[0]?.id || "",
        );
      } else {
        setCreateUserClinicId(managedClinicId);
      }

      setSelectedUserId((current) =>
        current && allUsers.some((user) => user.id === current)
          ? current
          : allUsers[0]?.id || "",
      );

      const nextPermissionRoleOptions = buildPermissionRoleOptions({
        customRoleSetupRoleId,
        currentRole: normalizedRole,
        permissionList,
        roleList,
      });

      setSelectedPermissionRoleId((current) =>
        current &&
        nextPermissionRoleOptions.some((roleItem) => roleItem.role_id === current)
          ? current
          : nextPermissionRoleOptions[0]?.role_id || "",
      );

      setRoleFilter((current) => (current === "all" ? current : current));

      if (objectResult.status === "rejected") {
        toast.error("Failed to load system objects");
      } else if (
        nextPermissionClinicId &&
        (roleResult.status === "rejected" ||
          permissionResult.status === "rejected")
      ) {
        toast.error(
          "Some user/role data could not be loaded, but system objects are available",
        );
      } else if (
        nextPermissionClinicId &&
        planObjectResult.status === "rejected"
      ) {
        toast.error("Plan features could not be loaded for this clinic");
      }
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to load data",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const refreshUserList = async () => {
    setRefreshing(true);
    try {
      if (!isSuperAdmin && !managedClinicId) {
        throw new Error("Clinic mapping not found for current admin");
      }

      const latestUsers = await fetchStaffUsers({
        clinicId: isSuperAdmin
          ? null
          : normalizedRole === "clinic_admin"
            ? null
            : managedClinicId,
        status: "all",
        forceRefresh: true,
      });

      setUsers(latestUsers);
      setSelectedUserId((current) =>
        current && latestUsers.some((item) => item.id === current)
          ? current
          : latestUsers[0]?.id || "",
      );
      toast.success("User list refreshed");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to refresh user list",
      );
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, [
    user,
    normalizedRole,
    managedClinicId,
    isMultiPlan,
    assignedClinics,
    canChooseClinicForCreate,
    isClinicAdmin,
    isSuperAdmin,
  ]);

  useEffect(() => {
    setSelectedPermissionRoleId((current) =>
      current && permissionRoleOptions.some((role) => role.role_id === current)
        ? current
        : permissionRoleOptions[0]?.role_id || "",
    );
  }, [permissionRoleOptions]);

  useEffect(() => {
    if (!selectedPermissionClinicId) {
      setRoles([]);
      setPermissions([]);
      setPlanSystemObjectIds(new Set());
      setPermissionDrafts({});
      setDirtyPermissionKeys({});
      lastLoadedPermissionClinicIdRef.current = "";
      setLoadingPermissions(false);
      return;
    }

    if (
      lastLoadedPermissionClinicIdRef.current === selectedPermissionClinicId
    ) {
      return;
    }

    let isCancelled = false;
    const loadClinicRoleData = async () => {
      setLoadingPermissions(true);
      try {
        const [roleResult, permissionResult, planObjectResult] =
          await Promise.allSettled([
            fetchUserRoles(selectedPermissionClinicId),
            fetchRolePermissions(selectedPermissionClinicId),
            loadPlanSystemObjectIds(selectedPermissionClinicId),
          ]);
        if (isCancelled) {
          return;
        }

        const fetchedRoleList =
          roleResult.status === "fulfilled" ? roleResult.value : [];
        const permissionList =
          permissionResult.status === "fulfilled" ? permissionResult.value : [];
        const roleList = buildRoleCatalog(fetchedRoleList);
        const planObjectIds =
          planObjectResult.status === "fulfilled"
            ? planObjectResult.value
            : new Set<string>();

        if (roleResult.status === "rejected") {
          console.error("Failed to load roles:", roleResult.reason);
        }
        if (permissionResult.status === "rejected") {
          console.error(
            "Failed to load role permissions:",
            permissionResult.reason,
          );
        }
        if (planObjectResult.status === "rejected") {
          console.error(
            "Failed to load plan features:",
            planObjectResult.reason,
          );
        }

        setRoles(roleList);
        setPermissions(permissionList);
        setPlanSystemObjectIds(planObjectIds);
        setPermissionDrafts({});
        setDirtyPermissionKeys({});

        if (
          roleResult.status === "fulfilled" &&
          permissionResult.status === "fulfilled"
        ) {
          lastLoadedPermissionClinicIdRef.current = selectedPermissionClinicId;
        }

        if (
          roleResult.status === "rejected" ||
          permissionResult.status === "rejected" ||
          planObjectResult.status === "rejected"
        ) {
          toast.error(
            "Some role permission data could not be loaded for the selected clinic",
          );
        }
      } catch (error) {
        if (isCancelled) {
          return;
        }
        toast.error(
          error instanceof Error
            ? error.message
            : "Failed to load role permissions",
        );
      } finally {
        if (!isCancelled) {
          setLoadingPermissions(false);
        }
      }
    };

    void loadClinicRoleData();

    return () => {
      isCancelled = true;
    };
  }, [selectedPermissionClinicId]);

  useEffect(() => {
    sessionStorage.setItem(
      USER_COLUMNS_STORAGE_KEY,
      JSON.stringify(userColumnVisibility),
    );
  }, [userColumnVisibility]);

  useEffect(() => {
    setUserPage(1);
  }, [searchText, roleFilter, statusFilter, clinicFilter]);

  useEffect(() => {
    setObjectPage(1);
  }, [objectSearch]);

  useEffect(() => {
    sessionStorage.setItem(
      OBJECT_COLUMNS_STORAGE_KEY,
      JSON.stringify(objectColumnVisibility),
    );
  }, [objectColumnVisibility]);

  const toggleUserColumn = (
    column: UserColumnKey,
    checked: boolean | "indeterminate",
  ) => {
    setUserColumnVisibility((prev) => ({
      ...prev,
      [column]: checked === true,
    }));
  };

  const toggleObjectColumn = (
    column: ObjectColumnKey,
    checked: boolean | "indeterminate",
  ) => {
    setObjectColumnVisibility((prev) => ({
      ...prev,
      [column]: checked === true,
    }));
  };

  const getPermissionDraft = (
    roleId: string,
    objectId: string,
  ): PermissionDraft => {
    const key = `${roleId}:${objectId}`;
    const draft = permissionDrafts[key];
    if (draft) {
      return draft;
    }

    const record = permissionMap.get(key);
    return {
      view: record?.view ?? false,
      add: record?.add ?? false,
      edit: record?.edit ?? false,
      delete: record?.delete ?? false,
      execute: record?.execute ?? false,
    };
  };

  const handlePermissionDraftChange = (
    roleId: string,
    objectId: string,
    permission: PermissionKey,
    checked: boolean,
  ) => {
    const key = `${roleId}:${objectId}`;
    setPermissionDrafts((prev) => {
      const current = prev[key] ?? getPermissionDraft(roleId, objectId);
      return {
        ...prev,
        [key]: {
          ...current,
          [permission]: checked,
        },
      };
    });
    setDirtyPermissionKeys((prev) => ({ ...prev, [key]: true }));
  };

  const handleSavePermissionChanges = async () => {
    if (!selectedPermissionRoleId) {
      return;
    }

    const targetKeys = isCustomRoleSetupActive
      ? selectedPermissionMatrixObjects.map(
          (object) => `${selectedPermissionRoleId}:${object.sys_obj_id}`,
        )
      : Object.keys(dirtyPermissionKeys).filter((key) => {
          if (!key.startsWith(`${selectedPermissionRoleId}:`)) {
            return false;
          }

          return true;
        });
    if (targetKeys.length === 0) {
      toast.info("No permission changes to save");
      return;
    }

    setSavingPermissions(true);
    try {
      const upserts = await Promise.allSettled(
        targetKeys.map(async (key) => {
          const [, objectId] = key.split(":");
          const draft = getPermissionDraft(selectedPermissionRoleId, objectId);
          const existing = permissionMap.get(key);
          if (existing?.permission_id) {
            return updateRolePermission(existing.permission_id, draft);
          }

          return createRolePermission({
            role_id: selectedPermissionRoleId,
            sys_obj_id: objectId,
            view: draft.view,
            add: draft.add,
            edit: draft.edit,
            delete: draft.delete,
            execute: draft.execute,
            user_id: authUserId || null,
            clinic_id: selectedPermissionClinicId || managedClinicId || null,
          });
        }),
      );

      const successfulUpserts = upserts
        .filter(
          (result): result is PromiseFulfilledResult<RolePermissionRecord> =>
            result.status === "fulfilled",
        )
        .map((result) => result.value);
      const failedCount = upserts.length - successfulUpserts.length;

      setPermissions((prev) => {
        const next = [...prev];
        successfulUpserts.forEach((saved) => {
          const index = next.findIndex(
            (item) =>
              item.permission_id === saved.permission_id ||
              (item.role_id === saved.role_id &&
                item.sys_obj_id === saved.sys_obj_id),
          );
          if (index >= 0) {
            next[index] = { ...next[index], ...saved };
          } else {
            const object = selectedPermissionMatrixObjects.find(
              (item) => item.sys_obj_id === saved.sys_obj_id,
            );
            next.push({
              ...saved,
              object_name: object?.object_name ?? saved.object_name,
              system_object_name:
                object?.system_object_name ?? saved.system_object_name,
              display_name: object?.display_name ?? saved.display_name,
              module: object?.module ?? saved.module,
              description: object?.description ?? saved.description,
            });
          }
        });
        return next;
      });

      setDirtyPermissionKeys((prev) => {
        const next = { ...prev };
        successfulUpserts.forEach((saved) => {
          delete next[`${saved.role_id}:${saved.sys_obj_id}`];
        });
        return next;
      });
      window.dispatchEvent(new Event("rbac:permissions-updated"));
      if (failedCount > 0) {
        toast.error(
          `Saved ${successfulUpserts.length} permission rows, ${failedCount} failed`,
        );
      } else {
        toast.success("Permission changes saved");
      }
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to save permissions",
      );
    } finally {
      setSavingPermissions(false);
    }
  };

  const openCreateRole = () => {
    setRoleMode("create");
    setRoleName("");
    setEditingRoleId("");
    if (canChooseClinicForCreate && !selectedPermissionClinicId) {
      setSelectedPermissionClinicId(
        managedClinicId || clinicOptions[0]?.id || "",
      );
    }
    setRoleDialogOpen(true);
  };

  const openEditRole = (role: UserRoleRecord) => {
    setRoleMode("edit");
    setRoleName(role.role_name);
    setEditingRoleId(role.role_id);
    setRoleDialogOpen(true);
  };

  const handleSaveRole = async () => {
    const cleanedName = roleName.trim();
    if (!cleanedName) {
      toast.error("Role name is required");
      return;
    }

    const targetClinicId = selectedPermissionClinicId || managedClinicId;
    if (roleMode === "create" && canChooseClinicForCreate && !targetClinicId) {
      toast.error("Please select a clinic");
      return;
    }

    const duplicate = roles.find(
      (item) =>
        normalizeRoleName(item.role_name) === normalizeRoleName(cleanedName) &&
        (roleMode === "create" || item.role_id !== editingRoleId),
    );
    if (duplicate) {
      toast.error("Role already exists");
      return;
    }

    setSubmittingRole(true);
    try {
      if (roleMode === "create") {
        const created = await createUserRole({
          role_name: cleanedName,
          clinic_id: targetClinicId || null,
        });
        setRoles((prev) => [created, ...prev]);
        setSelectedPermissionRoleId(created.role_id);
        if (targetClinicId) {
          setSelectedPermissionClinicId(targetClinicId);
        }
        setCreateUserRoleName(created.role_name);
        if (!created.is_system) {
          setCustomRoleSetupRoleId(created.role_id);
        }
        setDetailsTab("permissions");
        toast.success("Role created. Configure permissions for this role.");
      } else {
        const updated = await updateUserRole(editingRoleId, {
          role_name: cleanedName,
        });
        setRoles((prev) =>
          prev.map((item) => (item.role_id === editingRoleId ? updated : item)),
        );
        toast.success("Role updated");
      }
      setRoleDialogOpen(false);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to save role",
      );
    } finally {
      setSubmittingRole(false);
    }
  };

  const resetCreateStaffForm = () => {
    setCreateUserFullName("");
    setCreateUserEmail("");
    setCreateUserPassword("");
    setCreateUserPhone("");
    setCreateUserAddress("");
    setCreateUserEmployeeCode("");
    setCreateUserDepartment("");
    setCreateUserDepartmentId("");
    setCreateUserDesignationId("");
    setCreateUserDepartmentIds([]);
    setShowMoreCreateDetails(isHospitalMode);
    setCreateUserSpecialization("");
    setCreateUserQualification("");
    setCreateUserRegistrationNumber("");
    setCreateUserExperienceYears("");
    setCreateUserConsultationFee("");
    setCreateUserAvailableDays("");
    setCreateUserRoleName("");
    setCreateUserClinicId(canChooseClinicForCreate ? "" : managedClinicId);
    setCreateUserErrors({});
  };

  const handleCreateUserDialogChange = (open: boolean) => {
    if (open) resetCreateStaffForm();
    if (!open) setCreateUserErrors({});
    setCreateUserOpen(open);
  };

  const handleCreateUser = async () => {
    const nextErrors: Record<string, string> = {};
    if (!createUserFullName.trim())
      nextErrors.full_name = "Full name is required";
    if (!createUserEmail.trim()) {
      nextErrors.email = "Email is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(createUserEmail.trim())) {
      nextErrors.email = "Enter a valid email address";
    }
    if (!createUserPassword.trim()) {
      nextErrors.password = "Password is required";
    } else if (createUserPassword.length < 8) {
      nextErrors.password = "Password must be at least 8 characters";
    }
    if (!createUserRoleName.trim()) nextErrors.role = "Role is required";
    if (!createUserPhone.trim()) {
      nextErrors.phone = "Phone is required";
    } else if (!isTenDigitPhone(createUserPhone)) {
      nextErrors.phone = TEN_DIGIT_PHONE_MESSAGE;
    }
    if (canChooseClinicForCreate && !createUserClinicId)
      nextErrors.clinic_id = "Clinic selection is required";
    if (
      createUserExperienceYears.trim() &&
      (Number.isNaN(Number(createUserExperienceYears)) || Number(createUserExperienceYears) < 0)
    ) {
      nextErrors.experience_years = "Experience must be 0 or greater";
    }
    if (
      isDoctorCreateRole &&
      createUserConsultationFee.trim() &&
      (Number.isNaN(Number(createUserConsultationFee)) || Number(createUserConsultationFee) < 0)
    ) {
      nextErrors.consultation_fee = "Consultation fee must be 0 or greater";
    }
    if (Object.keys(nextErrors).length > 0) {
      setCreateUserErrors(nextErrors);
      toast.error("Please fix form validation errors");
      return;
    }
    setCreateUserErrors({});

    if (
      !createUserFullName.trim() ||
      !createUserEmail.trim() ||
      !createUserPassword.trim() ||
      !createUserRoleName.trim()
    ) {
      toast.error("Full name, email, password and role are required");
      return;
    }

    setCreatingUser(true);
    try {
      if (canChooseClinicForCreate && !createUserClinicId) {
        toast.error("Please select a clinic");
        return;
      }
      if (!isSuperAdmin && !managedClinicId) {
        toast.error("Your clinic is not mapped. Please contact super admin.");
        return;
      }
      const selectedRole = staffRoleOptions.find(
        (item) => item.role_name === createUserRoleName,
      );
      if (!selectedRole) {
        toast.error("Selected role not found");
        return;
      }

      await createClinicUser({
        clinic_id: canChooseClinicForCreate
          ? createUserClinicId
          : managedClinicId,
        full_name: createUserFullName,
        email: createUserEmail,
        password: createUserPassword,
        role: createUserRoleName,
        role_id: selectedRole.role_id,
        phone: createUserPhone.trim() || null,
        address: createUserAddress.trim() || null,
        employee_code: createUserEmployeeCode.trim() || null,
        department: createUserDepartment.trim() || null,
        department_id: createUserDepartmentId ? Number(createUserDepartmentId) : null,
        designation_id: createUserDesignationId ? Number(createUserDesignationId) : null,
        department_ids: createUserDepartmentIds,
        specialization: createUserSpecialization.trim() || null,
        qualification: createUserQualification.trim() || null,
        registration_number:
          isDoctorCreateRole || isNurseCreateRole
            ? createUserRegistrationNumber.trim() || null
            : null,
        experience_years: createUserExperienceYears.trim()
          ? Number(createUserExperienceYears)
          : null,
        consultation_fee:
          isDoctorCreateRole && createUserConsultationFee.trim()
            ? Number(createUserConsultationFee)
            : 0,
        available_days: isDoctorCreateRole
          ? createUserAvailableDays.trim() || null
          : null,
      });
      toast.success("User created");
      setCreateUserOpen(false);
      setCreateUserFullName("");
      setCreateUserEmail("");
      setCreateUserPassword("");
      setCreateUserPhone("");
      setCreateUserAddress("");
      setCreateUserEmployeeCode("");
      setCreateUserDepartment("");
      setCreateUserDepartmentId("");
      setCreateUserDesignationId("");
      setCreateUserDepartmentIds([]);
      setShowMoreCreateDetails(isHospitalMode);
      setCreateUserSpecialization("");
      setCreateUserQualification("");
      setCreateUserRegistrationNumber("");
      setCreateUserExperienceYears("");
      setCreateUserConsultationFee("");
      setCreateUserAvailableDays("");
      setCreateUserRoleName("");
      setCreateUserClinicId(
        canChooseClinicForCreate
          ? managedClinicId || clinicOptions[0]?.id || ""
          : managedClinicId,
      );
      setCreateUserErrors({});
      await loadData(false);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to create user";
      if (message.toLowerCase().includes("phone")) {
        setCreateUserErrors((prev) => ({
          ...prev,
          phone: "Phone is required",
        }));
      }
      if (message.toLowerCase().includes("email")) {
        setCreateUserErrors((prev) => ({
          ...prev,
          email: "Please enter a valid email",
        }));
      }
      if (message.toLowerCase().includes("password")) {
        setCreateUserErrors((prev) => ({
          ...prev,
          password: "Please enter a valid password",
        }));
      }
      toast.error(
        error instanceof Error ? error.message : "Failed to create user",
      );
    } finally {
      setCreatingUser(false);
    }
  };

  const handleCreatePatient = async () => {
    const nextErrors: Record<string, string> = {};
    if (!createPatientFullName.trim())
      nextErrors.full_name = "Full name is required";
    if (!createPatientPhone.trim()) {
      nextErrors.phone = "Phone is required";
    } else if (!isTenDigitPhone(createPatientPhone)) {
      nextErrors.phone = TEN_DIGIT_PHONE_MESSAGE;
    }
    if (!isOptionalTenDigitPhone(createPatientEmergencyPhone)) {
      nextErrors.emergency_contact = TEN_DIGIT_PHONE_MESSAGE;
    }
    if (createPatientPortalEnabled && !createPatientPortalPassword.trim()) {
      nextErrors.password = "Portal password is required";
    }
    if (canChooseClinicForCreate && !createUserClinicId)
      nextErrors.clinic_id = "Clinic selection is required";
    if (Object.keys(nextErrors).length > 0) {
      setCreateUserErrors(nextErrors);
      toast.error("Please fix form validation errors");
      return;
    }
    setCreateUserErrors({});

    setCreatingUser(true);
    try {
      if (canChooseClinicForCreate && !createUserClinicId) {
        toast.error("Please select a clinic");
        return;
      }
      if (!isSuperAdmin && !managedClinicId) {
        toast.error("Your clinic is not mapped. Please contact super admin.");
        return;
      }

      await createPatientUser({
        clinic_id: canChooseClinicForCreate
          ? createUserClinicId
          : managedClinicId,
        full_name: createPatientFullName,
        phone: createPatientPhone,
        email: createPatientEmail || null,
        gender: createPatientGender || null,
        date_of_birth: createPatientDob || null,
        blood_group: createPatientBloodGroup || null,
        address: createPatientAddress || null,
        city: createPatientCity || null,
        state: createPatientState || null,
        emergency_contact: createPatientEmergencyPhone || null,
        is_portal_enabled: createPatientPortalEnabled,
        password: createPatientPortalEnabled
          ? createPatientPortalPassword
          : null,
      });

      toast.success("Patient created");
      setCreateUserOpen(false);
      setCreatePatientFullName("");
      setCreatePatientPhone("");
      setCreatePatientEmail("");
      setCreatePatientGender("");
      setCreatePatientDob("");
      setCreatePatientBloodGroup("");
      setCreatePatientAddress("");
      setCreatePatientCity("");
      setCreatePatientState("");
      setCreatePatientEmergencyPhone("");
      setCreatePatientPortalEnabled(false);
      setCreatePatientPortalPassword("");
      setCreateUserErrors({});
      await loadData(false);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to create patient",
      );
    } finally {
      setCreatingUser(false);
    }
  };

  const openEditUser = async (user: ApiUser) => {
    if (
      isClinicAdmin &&
      !allowedClinicIds.has(String(user.clinic_id || "").trim())
    ) {
      toast.error("You can manage users only from your mapped clinics");
      return;
    }
    if (!isSuperAdmin && !users.some((item) => item.id === user.id)) {
      toast.error("You can manage users only from your own clinic");
      return;
    }
    // Open dialog instantly with current row data (fast autofill UX).
    setEditingUserId(user.id);
    setEditUserFullName(user.full_name || "");
    setEditUserEmail(user.email || "");
    setEditUserRoleName(user.role || "");
    setEditUserOriginalRoleName(user.role || "");
    setEditUserPhone(user.phone || "");
    setEditUserAddress(user.address || "");
    setEditUserEmployeeCode(user.employee_code || "");
    setEditUserDepartment(user.department_name || user.department || "");
    setEditUserDepartmentId(user.department_id ? String(user.department_id) : "");
    setEditUserDesignationId(user.designation_id ? String(user.designation_id) : "");
    setEditUserDepartmentIds(Array.isArray(user.department_ids) ? user.department_ids : []);
    setShowMoreEditDetails(
      isHospitalMode ||
        Boolean(user.department_id || user.designation_id || user.employee_code || user.department),
    );
    setEditUserSpecialization(user.specialization || "");
    setEditUserQualification(user.qualification || "");
    setEditUserRegistrationNumber(user.registration_number || "");
    setEditUserExperienceYears(
      user.experience_years == null ? "" : String(user.experience_years),
    );
    setEditUserConsultationFee(
      user.consultation_fee == null ? "" : String(user.consultation_fee),
    );
    setEditUserAvailableDays(user.available_days || "");
    setEditUserIsDoctor(
      normalizeRoleName(user.role || "") === "doctor" ||
        Number(user.is_doctor || 0) === 1,
    );
    setEditUserIsActive(Boolean(user.is_active));
    setEditUserErrors({});
    setEditUserOpen(true);

    // Then refresh with latest data from API.
    try {
      const staff = await fetchStaffById(user.id);
      const hasMeaningfulData = Boolean(
        (staff.full_name && staff.full_name.trim()) ||
        (staff.email && staff.email.trim()) ||
        (staff.phone && String(staff.phone).trim()) ||
        (staff.department && String(staff.department).trim()) ||
        (staff.specialization && String(staff.specialization).trim()) ||
        (staff.address && String(staff.address).trim()),
      );
      if (!hasMeaningfulData) {
        return;
      }
      setEditingUserId(staff.id);
      setEditUserFullName(staff.full_name || "");
      setEditUserEmail(staff.email || "");
      setEditUserRoleName(staff.role || "");
      setEditUserOriginalRoleName(staff.role || "");
      setEditUserPhone(staff.phone || "");
      setEditUserAddress(staff.address || "");
      setEditUserEmployeeCode(staff.employee_code || "");
      setEditUserDepartment(staff.department_name || staff.department || "");
      setEditUserDepartmentId(staff.department_id ? String(staff.department_id) : "");
      setEditUserDesignationId(staff.designation_id ? String(staff.designation_id) : "");
      setEditUserDepartmentIds(Array.isArray(staff.department_ids) ? staff.department_ids : []);
      setEditUserSpecialization(staff.specialization || "");
      setEditUserQualification(staff.qualification || "");
      setEditUserRegistrationNumber(staff.registration_number || "");
      setEditUserExperienceYears(
        staff.experience_years == null ? "" : String(staff.experience_years),
      );
      setEditUserConsultationFee(
        staff.consultation_fee == null ? "" : String(staff.consultation_fee),
      );
      setEditUserAvailableDays(staff.available_days || "");
      setEditUserIsDoctor(
        normalizeRoleName(staff.role || "") === "doctor" ||
          Number(staff.is_doctor || 0) === 1,
      );
      setEditUserIsActive(Boolean(staff.is_active));
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to refresh user details",
      );
    }
  };

  const openViewUser = async (user: ApiUser) => {
    setViewingUser(user);
    setViewUserOpen(true);
    try {
      const latest = await fetchStaffById(user.id);
      setViewingUser(latest);
    } catch {
      // keep optimistic row data
    }
  };

  const handleUpdateUser = async (forceActiveStatus?: boolean) => {
    const fullName = editUserFullName.trim();
    const email = editUserEmail.trim();
    const phone = editUserPhone.trim();
    const effectiveRoleName = isProtectedAdminEditRole
      ? editUserOriginalRoleName
      : editUserRoleName;
    const nextErrors: Record<string, string> = {};

    if (!fullName) nextErrors.full_name = "Full name is required";
    if (!email) {
      nextErrors.email = "Email address is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      nextErrors.email = "Enter a valid email address";
    }
    if (!phone) {
      nextErrors.phone = "Phone number is required";
    } else if (!isTenDigitPhone(phone)) {
      nextErrors.phone = TEN_DIGIT_PHONE_MESSAGE;
    }
    if (!effectiveRoleName) nextErrors.role = "Role is required";
    if (hasDoctorEditProfile) {
      if (!editUserDepartment.trim()) nextErrors.department = "Department is required";
      if (!editUserSpecialization.trim()) nextErrors.specialization = "Specialization is required";
      if (!editUserQualification.trim()) nextErrors.qualification = "Qualification is required";
      if (!editUserRegistrationNumber.trim()) nextErrors.registration_number = "Registration number is required";
      if (!editUserExperienceYears.trim()) nextErrors.experience_years = "Experience is required";
      if (!editUserConsultationFee.trim()) nextErrors.consultation_fee = "Consultation fee is required";
      if (!editUserAvailableDays.trim()) nextErrors.available_days = "Available days are required";
    }
    if (
      editUserExperienceYears.trim() &&
      (Number.isNaN(Number(editUserExperienceYears)) || Number(editUserExperienceYears) < 0)
    ) {
      nextErrors.experience_years = "Experience must be 0 or greater";
    }
    if (
      hasDoctorEditProfile &&
      editUserConsultationFee.trim() &&
      (Number.isNaN(Number(editUserConsultationFee)) || Number(editUserConsultationFee) < 0)
    ) {
      nextErrors.consultation_fee = "Consultation fee must be 0 or greater";
    }

    setEditUserErrors(nextErrors);
    if (!editingUserId || Object.keys(nextErrors).length > 0) {
      toast.error("Please correct the highlighted fields");
      return;
    }
    if (!isSuperAdmin && !users.some((item) => item.id === editingUserId)) {
      toast.error("You can update users only from your own clinic");
      return;
    }

    setUpdatingUser(true);
    try {
      const selectedRole = roles.find(
        (item) =>
          normalizeRoleName(item.role_name) ===
          normalizeRoleName(effectiveRoleName || selectedUser?.role || ""),
      );
      const updated = await updateClinicUser(editingUserId, {
        role_id: selectedRole?.role_id,
        full_name: fullName,
        phone,
        address: editUserAddress.trim() || null,
        employee_code: editUserEmployeeCode.trim() || null,
        department: editUserDepartment.trim() || null,
        department_id: editUserDepartmentId ? Number(editUserDepartmentId) : null,
        designation_id: editUserDesignationId ? Number(editUserDesignationId) : null,
        department_ids: editUserDepartmentIds,
        specialization: editUserSpecialization.trim() || null,
        qualification: editUserQualification.trim() || null,
        registration_number:
          hasDoctorEditProfile || isNurseEditRole
            ? editUserRegistrationNumber.trim() || null
            : null,
        experience_years: editUserExperienceYears.trim()
          ? Number(editUserExperienceYears)
          : null,
        consultation_fee:
          hasDoctorEditProfile && editUserConsultationFee.trim()
            ? Number(editUserConsultationFee)
            : 0,
        available_days: hasDoctorEditProfile
          ? editUserAvailableDays.trim() || null
          : null,
        is_doctor: hasDoctorEditProfile,
        is_active:
          typeof forceActiveStatus === "boolean"
            ? forceActiveStatus
            : editUserIsActive,
      });

      setUsers((prev) =>
        prev.map((item) => {
          if (item.id !== editingUserId) {
            return item;
          }
          return {
            ...item,
            ...updated,
            id: item.id,
            role: effectiveRoleName || item.role,
            is_doctor: updated.is_doctor ?? (hasDoctorEditProfile ? 1 : 0),
            created_at: item.created_at,
            is_active: Boolean(updated.is_active ?? item.is_active),
          };
        }),
      );
      setEditUserOpen(false);
      setEditingUserId("");
      setEditUserErrors({});
      toast.success("User updated");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to update user",
      );
    } finally {
      setUpdatingUser(false);
    }
  };

  const openResetPasswordDialog = () => {
    if (!editingUserId) {
      return;
    }
    const editingUser = users.find((u) => u.id === editingUserId);
    if (
      isClinicAdmin &&
      editingUser &&
      !allowedClinicIds.has(String(editingUser.clinic_id || "").trim())
    ) {
      toast.error(
        "You can reset password only for users in your mapped clinics",
      );
      return;
    }

    setResetPasswordValue("");
    setResetPasswordConfirm("");
    setShowResetPassword(false);
    setShowResetPasswordConfirm(false);
    setResetPasswordErrors({});
    setResetPasswordOpen(true);
  };

  const handleResetUserPassword = async () => {
    if (!editingUserId) {
      return;
    }

    const nextErrors: Record<string, string> = {};
    if (!resetPasswordValue) {
      nextErrors.password = "New password is required.";
    } else if (resetPasswordValue.length < 8) {
      nextErrors.password = "Password must contain at least 8 characters.";
    }
    if (!resetPasswordConfirm) {
      nextErrors.confirm = "Please confirm the new password.";
    } else if (resetPasswordConfirm !== resetPasswordValue) {
      nextErrors.confirm = "Passwords do not match.";
    }
    if (Object.keys(nextErrors).length > 0) {
      setResetPasswordErrors(nextErrors);
      return;
    }

    setResettingPassword(true);
    try {
      await resetStaffPassword(editingUserId, resetPasswordValue);
      setResetPasswordOpen(false);
      setResetPasswordValue("");
      setResetPasswordConfirm("");
      setResetPasswordErrors({});
      toast.success("Password reset successfully");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to reset password",
      );
    } finally {
      setResettingPassword(false);
    }
  };

  const handleDeleteUser = async () => {
    if (!editingUserId) {
      return;
    }
    if (!isSuperAdmin && !users.some((item) => item.id === editingUserId)) {
      toast.error("You can deactivate users only from your own clinic");
      return;
    }
    const shouldDelete = window.confirm(
      "Are you sure you want to deactivate this user?",
    );
    if (!shouldDelete) {
      return;
    }

    setDeletingUser(true);
    try {
      await deleteStaff(editingUserId);
      setUsers((prev) => prev.filter((item) => item.id !== editingUserId));
      setEditUserOpen(false);
      setEditingUserId("");
      toast.success("User deactivated");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to deactivate user",
      );
    } finally {
      setDeletingUser(false);
    }
  };

  const handleCreateSystemObject = async () => {
    const cleanedDisplayName = objectDisplayName.trim();
    if (!cleanedDisplayName) {
      toast.error("Display name is required");
      return;
    }

    if (!generatedObjectName) {
      toast.error("Object name could not be generated");
      return;
    }
    const cleanedModule = objectModule.trim().toLowerCase();
    if (!cleanedModule) {
      toast.error("Module is required");
      return;
    }

    setSubmittingObject(true);
    try {
      const createdBase = await createSystemObject({
        object_name: generatedObjectName,
        display_name: cleanedDisplayName,
        module: cleanedModule,
        description: objectDescription.trim() || null,
      });
      const created = await fetchSystemObjectById(createdBase.sys_obj_id);
      setSystemObjects((prev) => [created, ...prev]);
      setObjectDisplayName("");
      setObjectDescription("");
      setObjectDialogOpen(false);
      window.dispatchEvent(new Event("rbac:permissions-updated"));
      toast.success("System object created");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to create system object",
      );
    } finally {
      setSubmittingObject(false);
    }
  };

  const openCreateObject = () => {
    setObjectMode("create");
    setEditingObjectId("");
    setObjectDisplayName("");
    setObjectModule("");
    setObjectDescription("");
    setObjectDialogOpen(true);
  };

  const openEditObject = (object: SystemObject) => {
    const displayName =
      object.system_object_name?.trim() || prettifyRoleName(object.object_name);
    setObjectMode("edit");
    setEditingObjectId(object.sys_obj_id);
    setObjectDisplayName(displayName);
    setObjectModule((object.module || "").trim());
    setObjectDescription(object.description || "");
    setObjectDialogOpen(true);
  };

  const handleSaveSystemObject = async () => {
    if (objectMode === "create") {
      await handleCreateSystemObject();
      return;
    }

    const cleanedDisplayName = objectDisplayName.trim();
    if (!cleanedDisplayName) {
      toast.error("Display name is required");
      return;
    }

    const cleanedObjectName = toObjectNameKey(cleanedDisplayName);
    if (!cleanedObjectName) {
      toast.error("Object name could not be generated");
      return;
    }
    const cleanedModule = objectModule.trim().toLowerCase();
    if (!cleanedModule) {
      toast.error("Module is required");
      return;
    }

    setSubmittingObject(true);
    try {
      await updateSystemObject(editingObjectId, {
        display_name: cleanedDisplayName,
        object_name: cleanedObjectName,
        module: cleanedModule,
        description: objectDescription.trim() || null,
      });
      const updated = await fetchSystemObjectById(editingObjectId);
      setSystemObjects((prev) =>
        prev.map((item) =>
          item.sys_obj_id === editingObjectId ? updated : item,
        ),
      );
      setObjectDialogOpen(false);
      setEditingObjectId("");
      setObjectModule("");
      window.dispatchEvent(new Event("rbac:permissions-updated"));
      toast.success("System object updated");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to update system object",
      );
    } finally {
      setSubmittingObject(false);
    }
  };

  const handleDeleteSystemObject = async (object: SystemObject) => {
    const displayName = object.system_object_name || object.object_name;
    const shouldDelete = window.confirm(
      `Delete system object "${displayName}" (ID: ${object.sys_obj_id})?`,
    );

    if (!shouldDelete) {
      return;
    }

    try {
      await deleteSystemObject(object.sys_obj_id);
      setSystemObjects((prev) =>
        prev.filter((item) => item.sys_obj_id !== object.sys_obj_id),
      );
      setPermissions((prev) =>
        prev.filter((item) => item.sys_obj_id !== object.sys_obj_id),
      );
      window.dispatchEvent(new Event("rbac:permissions-updated"));
      toast.success("System object deleted");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to delete system object",
      );
    }
  };

  const dirtyCountForSelectedRole = useMemo(() => {
    if (!selectedPermissionRoleId) {
      return 0;
    }

    if (isCustomRoleSetupActive) {
      return selectedPermissionMatrixObjects.length;
    }

    return Object.keys(dirtyPermissionKeys).filter((key) => {
      if (!key.startsWith(`${selectedPermissionRoleId}:`)) {
        return false;
      }

      return true;
    }).length;
  }, [
    dirtyPermissionKeys,
    isCustomRoleSetupActive,
    selectedPermissionMatrixObjects.length,
    selectedPermissionRoleId,
  ]);

  return (
    <DashboardLayout>
      <div className="responsive-data-page max-w-full space-y-4 overflow-x-hidden">
        <Card className="bg-muted/20">
          <CardContent className="flex flex-col gap-4 p-4 sm:p-5 md:flex-row md:items-center md:justify-between">
            <div className="min-w-0">
              <h1 className="text-xl font-bold sm:text-2xl">
                {section === "user-management"
                  ? "Create User"
                  : "Roles & Permissions"}
              </h1>
              <p className="text-sm text-muted-foreground">
                {section === "user-management"
                  ? "Search, create, and manage users with role-based controls."
                  : "Manage roles, permissions, and access control configuration."}
              </p>
            </div>
            {section !== "user-management" ? (
              <RefreshButton onRefresh={() => loadData(false)} loading={refreshing} label="Refresh Data" />
            ) : null}
          </CardContent>
        </Card>

        {section === "user-management" ? (
          <div className="grid gap-4">
            <Card className="min-w-0">
              <CardHeader className="pb-3 px-4 sm:px-6">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0">
                    <CardTitle className="text-lg">User Management</CardTitle>
                    <CardDescription>
                      Search, filter, and manage user access with role-based
                      controls.
                    </CardDescription>
                  </div>
                  <div className="grid w-full grid-cols-3 gap-2 lg:w-auto lg:min-w-[30rem]">
                    <RefreshButton
                      onRefresh={refreshUserList}
                      loading={refreshing}
                      label="Refresh Users"
                      size="sm"
                      className="h-10 px-2 sm:px-3"
                    />
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-10 min-w-0 w-full px-2 sm:px-3"
                        >
                          <Columns3 className="mr-1 h-4 w-4 shrink-0 sm:mr-2" />
                          Columns
                        </Button>
                      </DropdownMenuTrigger>
                      <ColumnMenuContent>
                        <DropdownMenuLabel>
                          User Table Columns
                        </DropdownMenuLabel>
                        <DropdownMenuCheckboxItem
                          checked={userColumnVisibility.id}
                          onCheckedChange={(checked) =>
                            toggleUserColumn("id", checked)
                          }
                        >
                          User ID
                        </DropdownMenuCheckboxItem>
                        <DropdownMenuCheckboxItem
                          checked={userColumnVisibility.user}
                          onCheckedChange={(checked) =>
                            toggleUserColumn("user", checked)
                          }
                        >
                          User
                        </DropdownMenuCheckboxItem>
                        <DropdownMenuCheckboxItem
                          checked={userColumnVisibility.clinic}
                          onCheckedChange={(checked) =>
                            toggleUserColumn("clinic", checked)
                          }
                        >
                          Clinic
                        </DropdownMenuCheckboxItem>
                        <DropdownMenuCheckboxItem
                          checked={userColumnVisibility.email}
                          onCheckedChange={(checked) =>
                            toggleUserColumn("email", checked)
                          }
                        >
                          Email
                        </DropdownMenuCheckboxItem>
                        <DropdownMenuCheckboxItem
                          checked={userColumnVisibility.role}
                          onCheckedChange={(checked) =>
                            toggleUserColumn("role", checked)
                          }
                        >
                          Role
                        </DropdownMenuCheckboxItem>
                        <DropdownMenuCheckboxItem
                          checked={userColumnVisibility.phone}
                          onCheckedChange={(checked) =>
                            toggleUserColumn("phone", checked)
                          }
                        >
                          Phone
                        </DropdownMenuCheckboxItem>
                        <DropdownMenuCheckboxItem
                          checked={userColumnVisibility.address}
                          onCheckedChange={(checked) =>
                            toggleUserColumn("address", checked)
                          }
                        >
                          Address
                        </DropdownMenuCheckboxItem>
                        <DropdownMenuCheckboxItem
                          checked={userColumnVisibility.department}
                          onCheckedChange={(checked) =>
                            toggleUserColumn("department", checked)
                          }
                        >
                          Department
                        </DropdownMenuCheckboxItem>
                        <DropdownMenuCheckboxItem
                          checked={userColumnVisibility.specialization}
                          onCheckedChange={(checked) =>
                            toggleUserColumn("specialization", checked)
                          }
                        >
                          Specialization
                        </DropdownMenuCheckboxItem>
                        <DropdownMenuCheckboxItem
                          checked={userColumnVisibility.is_doctor}
                          onCheckedChange={(checked) =>
                            toggleUserColumn("is_doctor", checked)
                          }
                        >
                          Doctor
                        </DropdownMenuCheckboxItem>
                        <DropdownMenuCheckboxItem
                          checked={userColumnVisibility.created_at}
                          onCheckedChange={(checked) =>
                            toggleUserColumn("created_at", checked)
                          }
                        >
                          Created At
                        </DropdownMenuCheckboxItem>
                        <DropdownMenuCheckboxItem
                          checked={userColumnVisibility.status}
                          onCheckedChange={(checked) =>
                            toggleUserColumn("status", checked)
                          }
                        >
                          Status
                        </DropdownMenuCheckboxItem>
                        <DropdownMenuCheckboxItem
                          checked={userColumnVisibility.actions}
                          onCheckedChange={(checked) =>
                            toggleUserColumn("actions", checked)
                          }
                        >
                          Actions
                        </DropdownMenuCheckboxItem>
                      </ColumnMenuContent>
                    </DropdownMenu>
                    <Button
                      size="sm"
                      className="h-10 min-w-0 w-full px-2 sm:px-3"
                      onClick={() => handleCreateUserDialogChange(true)}
                    >
                      <UserPlus className="mr-1 h-4 w-4 shrink-0 sm:mr-2" />
                      <span className="sm:hidden">Create</span>
                      <span className="hidden sm:inline">Create User</span>
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3 px-4 sm:px-6">
                <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-[minmax(0,1fr)_120px_120px_140px]">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      type="search"
                      value={searchText}
                      onChange={(event) => setSearchText(event.target.value)}
                      placeholder="Global Search"
                      className="pl-9"
                    />
                  </div>
                  <Select value={roleFilter} onValueChange={setRoleFilter}>
                    <SelectTrigger className="w-full min-w-0">
                      <SelectValue placeholder="All Roles" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Roles</SelectItem>
                      {manageableRoles.map((roleItem) => (
                        <SelectItem
                          key={roleItem.role_id}
                          value={roleItem.role_name}
                        >
                          {prettifyRoleName(roleItem.role_name)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="w-full min-w-0">
                      <SelectValue placeholder="All Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Status</SelectItem>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="inactive">Inactive</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select value={clinicFilter} onValueChange={setClinicFilter}>
                    <SelectTrigger className="clinic-select-trigger w-full min-w-0">
                      <SelectValue placeholder="All Clinics" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Clinics</SelectItem>
                      {clinicFilterOptions.map((clinic) => (
                        <SelectItem key={clinic.id} value={clinic.id}>
                          {clinic.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="hidden xl:block rounded-lg border overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/40">
                        {userColumnVisibility.id && (
                          <TableHead>User ID</TableHead>
                        )}
                        {userColumnVisibility.user && (
                          <TableHead>User</TableHead>
                        )}
                        {userColumnVisibility.clinic && (
                          <TableHead>Clinic</TableHead>
                        )}
                        {userColumnVisibility.email && (
                          <TableHead>Email</TableHead>
                        )}
                        {userColumnVisibility.role && (
                          <TableHead>Role</TableHead>
                        )}
                        {userColumnVisibility.phone && (
                          <TableHead>Phone</TableHead>
                        )}
                        {userColumnVisibility.address && (
                          <TableHead>Address</TableHead>
                        )}
                        {userColumnVisibility.department && (
                          <TableHead>Department</TableHead>
                        )}
                        {userColumnVisibility.specialization && (
                          <TableHead>Specialization</TableHead>
                        )}
                        {userColumnVisibility.is_doctor && (
                          <TableHead>Doctor</TableHead>
                        )}
                        {userColumnVisibility.created_at && (
                          <TableHead>Created At</TableHead>
                        )}
                        {userColumnVisibility.status && (
                          <TableHead>Status</TableHead>
                        )}
                        {userColumnVisibility.actions && (
                          <TableHead className="w-[72px] text-right">
                            Actions
                          </TableHead>
                        )}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {loading ? (
                        <TableRow>
                          <TableCell
                            colSpan={visibleUserColumnCount}
                            className="h-36 text-center"
                          >
                            <div className="flex items-center justify-center text-muted-foreground">
                              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                              Loading users...
                            </div>
                          </TableCell>
                        </TableRow>
                      ) : pagedUsers.length === 0 ? (
                        <TableRow>
                          <TableCell
                            colSpan={visibleUserColumnCount}
                            className="h-36 text-center text-muted-foreground"
                          >
                            No users found.
                          </TableCell>
                        </TableRow>
                      ) : (
                        pagedUsers.map((user) => (
                          <TableRow
                            key={user.id}
                            className={cn(
                              "cursor-pointer",
                              selectedUserId === user.id && "bg-primary/5",
                            )}
                            onClick={() => setSelectedUserId(user.id)}
                          >
                            {userColumnVisibility.id && (
                              <TableCell className="max-w-[120px] truncate">
                                {user.id}
                              </TableCell>
                            )}
                            {userColumnVisibility.user && (
                              <TableCell>
                                <div className="flex items-center gap-2">
                                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-muted text-xs font-semibold">
                                    {(user.full_name || user.email)
                                      .slice(0, 2)
                                      .toUpperCase()}
                                  </div>
                                  <span className="font-medium">
                                    {user.full_name || "Unnamed User"}
                                  </span>
                                </div>
                              </TableCell>
                            )}
                            {userColumnVisibility.clinic && (
                              <TableCell>{user.clinic_name || "-"}</TableCell>
                            )}
                            {userColumnVisibility.email && (
                              <TableCell>{user.email}</TableCell>
                            )}
                            {userColumnVisibility.role && (
                              <TableCell>
                                <Badge variant="outline">
                                  {prettifyRoleName(user.role)}
                                </Badge>
                              </TableCell>
                            )}
                            {userColumnVisibility.phone && (
                              <TableCell>{user.phone || "-"}</TableCell>
                            )}
                            {userColumnVisibility.address && (
                              <TableCell className="max-w-[240px] truncate">
                                {user.address || "-"}
                              </TableCell>
                            )}
                            {userColumnVisibility.department && (
                              <TableCell>{user.department_name || user.department || "-"}</TableCell>
                            )}
                            {userColumnVisibility.specialization && (
                              <TableCell>
                                {user.specialization || "-"}
                              </TableCell>
                            )}
                            {userColumnVisibility.is_doctor && (
                              <TableCell>
                                {Number(user.is_doctor || 0) === 1
                                  ? "Yes"
                                  : "No"}
                              </TableCell>
                            )}
                            {userColumnVisibility.created_at && (
                              <TableCell>
                                {user.created_at
                                  ? new Date(
                                      user.created_at,
                                    ).toLocaleDateString()
                                  : "-"}
                              </TableCell>
                            )}
                            {userColumnVisibility.status && (
                              <TableCell>
                                <Badge
                                  className={cn(
                                    user.is_active
                                      ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-100"
                                      : "bg-rose-100 text-rose-700 hover:bg-rose-100",
                                  )}
                                >
                                  {user.is_active ? "Active" : "Inactive"}
                                </Badge>
                              </TableCell>
                            )}
                            {userColumnVisibility.actions && (
                              <TableCell className="text-right">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    void openViewUser(user);
                                  }}
                                >
                                  <Eye className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    void openEditUser(user);
                                  }}
                                >
                                  <Pencil className="h-4 w-4" />
                                </Button>
                              </TableCell>
                            )}
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>

                <div className="space-y-3 xl:hidden">
                  {loading ? (
                    <div className="flex h-24 items-center justify-center text-muted-foreground">
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading
                      users...
                    </div>
                  ) : pagedUsers.length === 0 ? (
                    <div className="flex h-24 items-center justify-center text-muted-foreground">
                      No users found.
                    </div>
                  ) : (
                    pagedUsers.map((user) => (
                      <div
                        key={user.id}
                        className={cn(
                          "space-y-2 rounded-lg border p-3",
                          selectedUserId === user.id &&
                            "border-primary bg-primary/5",
                        )}
                        onClick={() => setSelectedUserId(user.id)}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-medium truncate">
                              {user.full_name || "Unnamed User"}
                            </p>
                            <p className="text-xs text-muted-foreground truncate">
                              {user.email}
                            </p>
                          </div>
                          <Badge
                            className={cn(
                              user.is_active
                                ? "bg-emerald-100 text-emerald-700"
                                : "bg-rose-100 text-rose-700",
                            )}
                          >
                            {user.is_active ? "Active" : "Inactive"}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Role: {prettifyRoleName(user.role)}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Clinic: {user.clinic_name || "-"}
                        </p>
                        <div className="flex justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={(event) => {
                              event.stopPropagation();
                              void openViewUser(user);
                            }}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={(event) => {
                              event.stopPropagation();
                              void openEditUser(user);
                            }}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {filteredUsers.length > PAGINATION_VISIBILITY_THRESHOLD ? (
                <div className="flex flex-col gap-2 pt-2 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs text-muted-foreground">
                    Page {userPage} of {userTotalPages}
                  </p>
                  <div className="grid grid-cols-2 gap-2 sm:flex">
                    <Button
                      size="sm"
                      variant="outline"
                      className="w-full sm:w-auto"
                      disabled={userPage <= 1}
                      onClick={() => setUserPage((p) => Math.max(1, p - 1))}
                    >
                      Prev
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="w-full sm:w-auto"
                      disabled={userPage >= userTotalPages}
                      onClick={() =>
                        setUserPage((p) => Math.min(userTotalPages, p + 1))
                      }
                    >
                      Next
                    </Button>
                  </div>
                </div>
                ) : null}
              </CardContent>
            </Card>
          </div>
        ) : (
          <div className="space-y-4">
            <Card className="min-w-0">
              <CardHeader className="pb-3 px-4 sm:px-6">
                <div className="min-w-0">
                  <CardTitle className="text-lg">Roles & Permissions</CardTitle>
                  <CardDescription>
                    Manage role definitions, permission settings, and access
                    controls.
                  </CardDescription>
                </div>
              </CardHeader>
              <CardContent className="px-4 sm:px-6">
                <Tabs value={detailsTab} onValueChange={setDetailsTab}>
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="roles">Roles</TabsTrigger>
                    <TabsTrigger value="permissions">Permissions</TabsTrigger>
                  </TabsList>

                  <TabsContent value="roles" className="mt-4 space-y-3">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <p className="text-sm font-medium">User Role List</p>
                      <div className="grid w-full min-w-0 gap-2 sm:grid-cols-[minmax(0,1fr)_auto] lg:w-auto lg:max-w-full">
                        {canChoosePermissionClinic ? (
                          <Select
                            value={selectedPermissionClinicId}
                            onValueChange={setSelectedPermissionClinicId}
                          >
                            <SelectTrigger className="clinic-select-trigger !w-full min-w-0 lg:!w-auto">
                              <SelectValue placeholder="Select clinic" />
                            </SelectTrigger>
                            <SelectContent>
                              {clinicOptions.map((clinic) => (
                                <SelectItem key={clinic.id} value={clinic.id}>
                                  {clinic.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        ) : null}
                        <Button
                          size="sm"
                          className="w-full sm:w-auto"
                          onClick={openCreateRole}
                        >
                          <Plus className="mr-2 h-4 w-4" />
                          Add Role
                        </Button>
                      </div>
                    </div>

                    <div className="responsive-two-column-grid grid gap-2 xl:grid-cols-2">
                      {manageableRoles.map((role) => (
                        <div
                          key={role.role_id}
                          className="flex min-w-0 flex-col gap-2 rounded-md border px-3 py-2 xl:flex-row xl:items-center xl:justify-between"
                        >
                          <div className="min-w-0">
                            <p className="font-medium">
                              {prettifyRoleName(role.role_name)}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              Role ID: {role.role_id}
                            </p>
                            {role.description && (
                              <p className="text-xs text-muted-foreground">
                                {role.description}
                              </p>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <Tooltip delayDuration={120}>
                              <TooltipTrigger asChild>
                                <span className="inline-flex">
                                  <Badge
                                    variant="outline"
                                    className={
                                      role.is_system
                                        ? "cursor-help border-emerald-200 bg-emerald-50 text-emerald-700"
                                        : "cursor-help border-sky-200 bg-sky-50 text-sky-700"
                                    }
                                  >
                                    {role.is_system ? "System" : "Custom"}
                                  </Badge>
                                </span>
                              </TooltipTrigger>
                              <TooltipContent
                                side="top"
                                className={
                                  role.is_system
                                    ? "border-emerald-200 bg-emerald-600 text-white"
                                    : "border-sky-200 bg-sky-600 text-white"
                                }
                              >
                                {role.is_system
                                  ? "This is a default system role."
                                  : "This is a clinic-created custom role."}
                              </TooltipContent>
                            </Tooltip>
                            <Badge variant="secondary">
                              {userCountByRoleId[role.role_id] || 0} users
                            </Badge>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => openEditRole(role)}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </TabsContent>

                  <TabsContent value="permissions" className="mt-4 space-y-3">
                    <div className="rounded-md border p-3">
                      <div className="mb-3 text-sm font-medium">
                        Role Permissions Matrix
                      </div>
                      <div className="mb-3 grid min-w-0 grid-cols-1 gap-2 md:grid-cols-2 xl:flex">
                        {canChoosePermissionClinic ? (
                          <Select
                            value={selectedPermissionClinicId}
                            onValueChange={setSelectedPermissionClinicId}
                          >
                            <SelectTrigger className="clinic-select-trigger !w-full min-w-0 xl:!w-auto">
                              <SelectValue placeholder="Select clinic" />
                            </SelectTrigger>
                            <SelectContent>
                              {clinicOptions.map((clinic) => (
                                <SelectItem key={clinic.id} value={clinic.id}>
                                  {clinic.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        ) : null}
                        <Select
                          value={selectedPermissionRoleId}
                          onValueChange={setSelectedPermissionRoleId}
                        >
                          <SelectTrigger className="w-full min-w-0 xl:w-52">
                            <SelectValue placeholder="Select role" />
                          </SelectTrigger>
                          <SelectContent>
                            {permissionRoleOptions.map((roleItem) => (
                              <SelectItem
                                key={roleItem.role_id}
                                value={roleItem.role_id}
                              >
                                {prettifyRoleName(roleItem.role_name)}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <Button
                          className="w-full sm:w-auto"
                          onClick={() => void handleSavePermissionChanges()}
                          disabled={
                            savingPermissions ||
                            loadingPermissions ||
                            dirtyCountForSelectedRole === 0
                          }
                        >
                          {savingPermissions ? (
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          ) : (
                            <ShieldCheck className="mr-2 h-4 w-4" />
                          )}
                          Save Changes
                        </Button>
                      </div>

                      <div className="hidden max-h-[360px] overflow-auto rounded-md border sm:block">
                        <Table>
                          <TableHeader>
                            <TableRow className="bg-muted/40">
                              <TableHead className="min-w-[220px]">
                                System Object
                              </TableHead>
                              {permissionColumns.map((column) => (
                                <TableHead
                                  key={column.key}
                                  className="text-center"
                                >
                                  {column.label}
                                </TableHead>
                              ))}
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {selectedPermissionMatrixObjects.map((object) => {
                              const draft = selectedPermissionRoleId
                                ? getPermissionDraft(
                                    selectedPermissionRoleId,
                                    object.sys_obj_id,
                                  )
                                : {
                                    view: false,
                                    add: false,
                                    edit: false,
                                    delete: false,
                                    execute: false,
                                  };
                              return (
                                <TableRow key={object.sys_obj_id}>
                                  <TableCell>
                                    <div className="font-medium">
                                      {object.system_object_name ||
                                        prettifyRoleName(object.object_name)}
                                    </div>
                                    <div className="text-xs text-muted-foreground">
                                      {object.object_name}
                                    </div>
                                  </TableCell>
                                  {permissionColumns.map((column) => (
                                    <TableCell
                                      key={column.key}
                                      className="text-center"
                                    >
                                      <div className="flex justify-center">
                                        <Switch
                                          checked={draft[column.key]}
                                          disabled={
                                            !selectedPermissionRoleId ||
                                            loadingPermissions
                                          }
                                          onCheckedChange={(checked) =>
                                            selectedPermissionRoleId &&
                                            handlePermissionDraftChange(
                                              selectedPermissionRoleId,
                                              object.sys_obj_id,
                                              column.key,
                                              checked,
                                            )
                                          }
                                        />
                                      </div>
                                    </TableCell>
                                  ))}
                                </TableRow>
                              );
                            })}
                          </TableBody>
                        </Table>
                      </div>
                      <div className="max-h-[420px] space-y-3 overflow-auto pr-1 sm:hidden">
                        {selectedPermissionMatrixObjects.map((object) => {
                          const draft = selectedPermissionRoleId
                            ? getPermissionDraft(
                                selectedPermissionRoleId,
                                object.sys_obj_id,
                              )
                            : {
                                view: false,
                                add: false,
                                edit: false,
                                delete: false,
                                execute: false,
                              };
                          return (
                            <div
                              key={object.sys_obj_id}
                              className="space-y-3 rounded-lg border p-3"
                            >
                              <div className="min-w-0">
                                <div className="truncate font-medium">
                                  {object.system_object_name ||
                                    prettifyRoleName(object.object_name)}
                                </div>
                                <div className="truncate text-xs text-muted-foreground">
                                  {object.object_name}
                                </div>
                              </div>
                              <div className="grid grid-cols-2 gap-3">
                                {permissionColumns.map((column) => (
                                  <div
                                    key={column.key}
                                    className="flex items-center justify-between gap-2 rounded-md bg-muted/40 px-3 py-2"
                                  >
                                    <span className="text-xs font-medium">
                                      {column.label}
                                    </span>
                                    <Switch
                                      checked={draft[column.key]}
                                      disabled={
                                        !selectedPermissionRoleId ||
                                        loadingPermissions
                                      }
                                      onCheckedChange={(checked) =>
                                        selectedPermissionRoleId &&
                                        handlePermissionDraftChange(
                                          selectedPermissionRoleId,
                                          object.sys_obj_id,
                                          column.key,
                                          checked,
                                        )
                                      }
                                    />
                                  </div>
                                ))}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>

            {false && (
              <Card className="min-w-0">
                <CardHeader className="pb-3 px-4 sm:px-6">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <CardTitle className="text-xl leading-tight sm:text-2xl">
                        System Objects
                      </CardTitle>
                      <CardDescription>
                        {systemObjects.length} total records
                      </CardDescription>
                    </div>
                    <Button
                      onClick={openCreateObject}
                      className="w-full sm:w-auto"
                    >
                      <Plus className="mr-2 h-4 w-4" />
                      Create New
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3 px-4 sm:px-6">
                  <div className="grid gap-2 lg:grid-cols-[minmax(0,1fr)_auto]">
                    <div className="relative w-full lg:max-w-[420px]">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        type="search"
                        value={objectSearch}
                        onChange={(event) =>
                          setObjectSearch(event.target.value)
                        }
                        placeholder="Search objects..."
                        className="pl-9"
                      />
                    </div>
                    <div className="grid gap-2 sm:flex sm:flex-wrap">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="outline"
                            className="w-full sm:w-auto"
                          >
                            <Columns3 className="mr-2 h-4 w-4" />
                            Columns
                          </Button>
                        </DropdownMenuTrigger>
                        <ColumnMenuContent>
                          <DropdownMenuLabel>
                            Object Table Columns
                          </DropdownMenuLabel>
                          <DropdownMenuCheckboxItem
                            checked={objectColumnVisibility.id}
                            onCheckedChange={(checked) =>
                              toggleObjectColumn("id", checked)
                            }
                          >
                            Object ID
                          </DropdownMenuCheckboxItem>
                          <DropdownMenuCheckboxItem
                            checked={objectColumnVisibility.display_name}
                            onCheckedChange={(checked) =>
                              toggleObjectColumn("display_name", checked)
                            }
                          >
                            Display Name
                          </DropdownMenuCheckboxItem>
                          <DropdownMenuCheckboxItem
                            checked={objectColumnVisibility.object_name}
                            onCheckedChange={(checked) =>
                              toggleObjectColumn("object_name", checked)
                            }
                          >
                            Object Name
                          </DropdownMenuCheckboxItem>
                          <DropdownMenuCheckboxItem
                            checked={objectColumnVisibility.module}
                            onCheckedChange={(checked) =>
                              toggleObjectColumn("module", checked)
                            }
                          >
                            Module
                          </DropdownMenuCheckboxItem>
                          <DropdownMenuCheckboxItem
                            checked={objectColumnVisibility.description}
                            onCheckedChange={(checked) =>
                              toggleObjectColumn("description", checked)
                            }
                          >
                            Description
                          </DropdownMenuCheckboxItem>
                          <DropdownMenuCheckboxItem
                            checked={objectColumnVisibility.actions}
                            onCheckedChange={(checked) =>
                              toggleObjectColumn("actions", checked)
                            }
                          >
                            Actions
                          </DropdownMenuCheckboxItem>
                        </ColumnMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>
                  <div className="hidden xl:block rounded-lg border overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-muted/40">
                          {objectColumnVisibility.id && (
                            <TableHead className="w-[120px]">
                              Object ID
                            </TableHead>
                          )}
                          {objectColumnVisibility.display_name && (
                            <TableHead>Display Name</TableHead>
                          )}
                          {objectColumnVisibility.object_name && (
                            <TableHead>Object Name</TableHead>
                          )}
                          {objectColumnVisibility.module && (
                            <TableHead>Module</TableHead>
                          )}
                          {objectColumnVisibility.description && (
                            <TableHead>Description</TableHead>
                          )}
                          {objectColumnVisibility.actions && (
                            <TableHead className="w-[90px] text-right">
                              Actions
                            </TableHead>
                          )}
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {pagedObjects.map((item) => (
                          <TableRow key={item.sys_obj_id}>
                            {objectColumnVisibility.id && (
                              <TableCell>{item.sys_obj_id}</TableCell>
                            )}
                            {objectColumnVisibility.display_name && (
                              <TableCell>
                                {item.system_object_name || "-"}
                              </TableCell>
                            )}
                            {objectColumnVisibility.object_name && (
                              <TableCell>{item.object_name}</TableCell>
                            )}
                            {objectColumnVisibility.module && (
                              <TableCell>{item.module || "-"}</TableCell>
                            )}
                            {objectColumnVisibility.description && (
                              <TableCell>{item.description || "-"}</TableCell>
                            )}
                            {objectColumnVisibility.actions && (
                              <TableCell className="text-right">
                                <div className="flex items-center justify-end gap-1">
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => openEditObject(item)}
                                  >
                                    <Pencil className="h-4 w-4" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() =>
                                      void handleDeleteSystemObject(item)
                                    }
                                  >
                                    <Trash2 className="h-4 w-4 text-rose-600" />
                                  </Button>
                                </div>
                              </TableCell>
                            )}
                          </TableRow>
                        ))}
                        {pagedObjects.length === 0 && (
                          <TableRow>
                            <TableCell
                              colSpan={visibleObjectColumnCount}
                              className="h-24 text-center text-muted-foreground"
                            >
                              No system objects found.
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </div>

                  <div className="space-y-3 xl:hidden">
                    {pagedObjects.length === 0 ? (
                      <div className="flex h-24 items-center justify-center text-muted-foreground">
                        No system objects found.
                      </div>
                    ) : (
                      pagedObjects.map((item) => (
                        <div
                          key={item.sys_obj_id}
                          className="space-y-2 rounded-lg border p-3"
                        >
                          <p className="truncate font-medium">
                            {item.system_object_name || "-"}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">
                            {item.object_name}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Module: {item.module || "-"}
                          </p>
                          <p className="line-clamp-2 text-xs text-muted-foreground">
                            {item.description || "-"}
                          </p>
                          <div className="flex justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => openEditObject(item)}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() =>
                                void handleDeleteSystemObject(item)
                              }
                            >
                              <Trash2 className="h-4 w-4 text-rose-600" />
                            </Button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  {filteredObjects.length > PAGINATION_VISIBILITY_THRESHOLD ? (
                  <div className="flex flex-col gap-2 pt-2 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-xs text-muted-foreground">
                      Page {objectPage} of {objectTotalPages}
                    </p>
                    <div className="grid grid-cols-2 gap-2 sm:flex">
                      <Button
                        size="sm"
                        variant="outline"
                        className="w-full sm:w-auto"
                        disabled={objectPage <= 1}
                        onClick={() => setObjectPage((p) => Math.max(1, p - 1))}
                      >
                        Prev
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="w-full sm:w-auto"
                        disabled={objectPage >= objectTotalPages}
                        onClick={() =>
                          setObjectPage((p) =>
                            Math.min(objectTotalPages, p + 1),
                          )
                        }
                      >
                        Next
                      </Button>
                    </div>
                  </div>
                  ) : null}
                </CardContent>
              </Card>
            )}
          </div>
        )}
      </div>

      <Dialog open={createUserOpen} onOpenChange={handleCreateUserDialogChange}>
        <DialogContent className="flex h-auto max-h-[90dvh] w-[calc(100vw-2rem)] max-w-3xl flex-col gap-0 overflow-hidden rounded-2xl border-0 p-0 shadow-2xl sm:max-h-[92vh] sm:w-[calc(100vw-3rem)]">
          <DialogHeader className="shrink-0 border-b bg-gradient-to-r from-teal-50 via-white to-cyan-50 px-4 py-4 pr-11 sm:px-7 sm:py-5 sm:pr-12">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-600 text-white shadow-sm shadow-teal-200">
                <UserPlus className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <DialogTitle className="text-xl text-slate-900 sm:text-2xl">Create User</DialogTitle>
                <DialogDescription className="mt-1 text-sm text-slate-600">
                  Add a new staff member and assign their access role.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <form
            className="flex min-h-0 flex-1 flex-col overflow-hidden"
            autoComplete="off"
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              void handleCreateUser();
            }}
          >
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain bg-slate-50/70 px-3 py-4 sm:space-y-6 sm:px-7 sm:py-5">
              <section className="rounded-xl border bg-white p-4 shadow-sm sm:rounded-2xl sm:p-5">
                <div className="mb-4">
                  <h3 className="font-semibold text-slate-900">Account information</h3>
                  <p className="mt-0.5 text-xs text-slate-500">All fields marked with <span className="font-semibold text-red-500">*</span> are required</p>
                </div>
                <div className="grid gap-4 min-[480px]:grid-cols-2">
                  {canChooseClinicForCreate && (
                    <div className="space-y-1.5 min-[480px]:col-span-2">
                      <Label>Clinic <span className="text-red-500">*</span></Label>
                      <Select
                        value={createUserClinicId}
                        onValueChange={(value) => {
                          setCreateUserClinicId(value);
                          setCreateUserErrors((prev) => ({ ...prev, clinic_id: "" }));
                        }}
                      >
                        <SelectTrigger className="clinic-select-trigger !w-full" aria-invalid={Boolean(createUserErrors.clinic_id)}>
                          <SelectValue placeholder="Select clinic" />
                        </SelectTrigger>
                        <SelectContent>
                          {clinicOptions.map((clinic) => <SelectItem key={clinic.id} value={clinic.id}>{clinic.name}</SelectItem>)}
                        </SelectContent>
                      </Select>
                      {createUserErrors.clinic_id && <p className="text-xs font-medium text-red-600">{createUserErrors.clinic_id}</p>}
                    </div>
                  )}

                  <div className="space-y-1.5 min-[480px]:col-span-2">
                    <Label htmlFor="create-user-name">Full name <span className="text-red-500">*</span></Label>
                    <Input
                      id="create-user-name"
                      name="new-staff-display-name"
                      autoComplete="off"
                      value={createUserFullName}
                      onChange={(event) => {
                        setCreateUserFullName(event.target.value);
                        setCreateUserErrors((prev) => ({ ...prev, full_name: "" }));
                      }}
                      placeholder="Enter full name"
                      className="h-11"
                      aria-invalid={Boolean(createUserErrors.full_name)}
                    />
                    {createUserErrors.full_name && <p className="text-xs font-medium text-red-600">{createUserErrors.full_name}</p>}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="create-user-email">Email address <span className="text-red-500">*</span></Label>
                    <Input
                      id="create-user-email"
                      name="new-staff-email-address"
                      autoComplete="off"
                      value={createUserEmail}
                      onChange={(event) => {
                        setCreateUserEmail(event.target.value);
                        setCreateUserErrors((prev) => ({ ...prev, email: "" }));
                      }}
                      placeholder="name@example.com"
                      type="email"
                      className="h-11"
                      aria-invalid={Boolean(createUserErrors.email)}
                    />
                    {createUserErrors.email && <p className="text-xs font-medium text-red-600">{createUserErrors.email}</p>}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="create-user-password">Temporary password <span className="text-red-500">*</span></Label>
                    <Input
                      id="create-user-password"
                      name="new-staff-temporary-password"
                      autoComplete="new-password"
                      value={createUserPassword}
                      onChange={(event) => {
                        setCreateUserPassword(event.target.value);
                        setCreateUserErrors((prev) => ({ ...prev, password: "" }));
                      }}
                      placeholder="Minimum 8 characters"
                      type="password"
                      className="h-11"
                      aria-invalid={Boolean(createUserErrors.password)}
                    />
                    {createUserErrors.password && <p className="text-xs font-medium text-red-600">{createUserErrors.password}</p>}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="create-user-phone">Phone number <span className="text-red-500">*</span></Label>
                    <Input
                      id="create-user-phone"
                      name="new-staff-phone-number"
                      autoComplete="off"
                      value={createUserPhone}
                      onChange={(event) => {
                        let digits = event.target.value.replace(/\D/g, "");
                        if (digits.length > 10 && digits.startsWith("91")) {
                          digits = digits.slice(2);
                        }
                        digits = digits.slice(0, 10);
                        setCreateUserPhone(digits);
                        setCreateUserErrors((prev) => ({
                          ...prev,
                          phone:
                            digits && !isTenDigitPhone(digits)
                              ? TEN_DIGIT_PHONE_MESSAGE
                              : "",
                        }));
                      }}
                      placeholder="10-digit phone number"
                      inputMode="numeric"
                      maxLength={10}
                      className="h-11"
                      aria-invalid={Boolean(createUserErrors.phone)}
                    />
                    {createUserErrors.phone ? (
                      <p className="text-xs font-medium text-red-600">{createUserErrors.phone}</p>
                    ) : (
                      <p className="text-xs text-slate-500">Must start with 6, 7, 8, or 9</p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label>Role <span className="text-red-500">*</span></Label>
                    <Select
                      value={createUserRoleName}
                      onValueChange={(value) => {
                        setCreateUserRoleName(value);
                        setCreateUserErrors((prev) => ({ ...prev, role: "" }));
                      }}
                    >
                      <SelectTrigger className="h-11 w-full" aria-invalid={Boolean(createUserErrors.role)}><SelectValue placeholder="Select role" /></SelectTrigger>
                      <SelectContent>
                        {staffRoleOptions.map((roleItem) => <SelectItem key={roleItem.role_id} value={roleItem.role_name}>{prettifyRoleName(roleItem.role_name)}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    {createUserErrors.role && <p className="text-xs font-medium text-red-600">{createUserErrors.role}</p>}
                  </div>
                </div>
              </section>

              <section className="rounded-xl border bg-white p-4 shadow-sm sm:rounded-2xl sm:p-5">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-semibold text-slate-900">Professional details</h3>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {isHospitalMode
                        ? "Assign department, designation & optional data access scope"
                        : "Optional information can be added now or later"}
                    </p>
                  </div>
                  {!isHospitalMode && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-8 gap-1 text-xs text-teal-700 hover:bg-teal-50 hover:text-teal-800"
                      onClick={() => setShowMoreCreateDetails((prev) => !prev)}
                    >
                      {showMoreCreateDetails ? (
                        <>
                          Hide optional fields <ChevronUp className="h-3.5 w-3.5" />
                        </>
                      ) : (
                        <>
                          More details (Optional) <ChevronDown className="h-3.5 w-3.5" />
                        </>
                      )}
                    </Button>
                  )}
                </div>
                <div className="grid gap-4 min-[480px]:grid-cols-2">
                  {(isHospitalMode || showMoreCreateDetails) && (
                    <>
                      <div className="space-y-1.5">
                        <Label htmlFor="create-user-emp-code">Employee code</Label>
                        <div className="relative">
                          <Hash className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                          <Input
                            id="create-user-emp-code"
                            autoComplete="off"
                            value={createUserEmployeeCode}
                            onChange={(event) => setCreateUserEmployeeCode(event.target.value)}
                            placeholder="e.g. EMP-101"
                            className="h-11 pl-9"
                          />
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <Label>Designation</Label>
                        <SearchableDropdown
                          value={createUserDesignationId}
                          options={designationOptions}
                          placeholder="Select designation"
                          searchPlaceholder="Search designation..."
                          icon={Briefcase}
                          onChange={(val) => setCreateUserDesignationId(val)}
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label>Primary department</Label>
                        {departmentOptions.length > 0 ? (
                          <SearchableDropdown
                            value={createUserDepartmentId}
                            options={departmentOptions}
                            placeholder="Select department"
                            searchPlaceholder="Search department..."
                            icon={Layers}
                            onChange={(val) => {
                              setCreateUserDepartmentId(val);
                              const matched = masterDepartments.find((d) => String(d.id) === val);
                              setCreateUserDepartment(matched?.name || "");
                              if (createUserSpecialization) {
                                const currentSpec = masterSpecializations.find(
                                  (s) => s.name === createUserSpecialization,
                                );
                                if (currentSpec?.department_id && String(currentSpec.department_id) !== val) {
                                  setCreateUserSpecialization("");
                                }
                              }
                            }}
                          />
                        ) : (
                          <Input
                            id="create-user-department"
                            autoComplete="off"
                            value={createUserDepartment}
                            onChange={(event) => setCreateUserDepartment(event.target.value)}
                            placeholder="e.g. Cardiology"
                            className="h-11"
                          />
                        )}
                      </div>
                    </>
                  )}
                  <div className="space-y-1.5">
                    <Label>Specialization</Label>
                    {specializationOptions.length > 0 ? (
                      <SearchableDropdown
                        value={createUserSpecialization}
                        options={createSpecializationOptions}
                        placeholder="Select specialization"
                        searchPlaceholder="Search specialization..."
                        icon={Stethoscope}
                        onChange={(val) => {
                          setCreateUserSpecialization(val);
                          const matchedSpec = masterSpecializations.find((s) => s.name === val);
                          if (matchedSpec?.department_id && !createUserDepartmentId) {
                            setCreateUserDepartmentId(String(matchedSpec.department_id));
                            setCreateUserDepartment(matchedSpec.department_name || "");
                          }
                        }}
                      />
                    ) : (
                      <Input
                        id="create-user-specialization"
                        autoComplete="off"
                        value={createUserSpecialization}
                        onChange={(event) => setCreateUserSpecialization(event.target.value)}
                        placeholder="e.g. General Medicine"
                        className="h-11"
                      />
                    )}
                  </div>
                  {(isHospitalMode || showMoreCreateDetails) && departmentOptions.length > 0 && (
                    <div className="space-y-1.5 min-[480px]:col-span-2">
                      <Label>Allowed departments</Label>
                      <MultiSearchableDropdown
                        values={createUserDepartmentIds.map(String)}
                        options={departmentOptions}
                        placeholder="All departments (default)"
                        searchPlaceholder="Search departments..."
                        icon={Layers}
                        onChange={(vals) => setCreateUserDepartmentIds(vals.map(Number).filter((n) => n > 0))}
                      />
                    </div>
                  )}
                  <div className="space-y-1.5"><Label htmlFor="create-user-qualification">Qualification</Label><Input id="create-user-qualification" autoComplete="off" value={createUserQualification} onChange={(event) => setCreateUserQualification(event.target.value)} placeholder="e.g. MBBS, MD" className="h-11" /></div>
                  {(isDoctorCreateRole || isNurseCreateRole) && <div className="space-y-1.5"><Label htmlFor="create-user-registration">Registration number</Label><Input id="create-user-registration" autoComplete="off" value={createUserRegistrationNumber} onChange={(event) => setCreateUserRegistrationNumber(event.target.value)} placeholder="Professional registration number" className="h-11" /></div>}
                  <div className="space-y-1.5">
                    <Label htmlFor="create-user-experience">Experience (years)</Label>
                    <Input id="create-user-experience" value={createUserExperienceYears} onChange={(event) => { setCreateUserExperienceYears(event.target.value); setCreateUserErrors((prev) => ({ ...prev, experience_years: "" })); }} placeholder="e.g. 5" type="number" min="0" className="h-11" aria-invalid={Boolean(createUserErrors.experience_years)} />
                    {createUserErrors.experience_years && <p className="text-xs font-medium text-red-600">{createUserErrors.experience_years}</p>}
                  </div>
                  {isDoctorCreateRole && <>
                    <div className="space-y-1.5">
                      <Label htmlFor="create-user-fee">Consultation fee</Label>
                      <Input id="create-user-fee" value={createUserConsultationFee} onChange={(event) => { setCreateUserConsultationFee(event.target.value); setCreateUserErrors((prev) => ({ ...prev, consultation_fee: "" })); }} placeholder="e.g. 500" type="number" min="0" step="0.01" className="h-11" aria-invalid={Boolean(createUserErrors.consultation_fee)} />
                      {createUserErrors.consultation_fee && <p className="text-xs font-medium text-red-600">{createUserErrors.consultation_fee}</p>}
                    </div>
                    <div className="space-y-1.5 min-[480px]:col-span-2"><Label htmlFor="create-user-days">Available days</Label><Input id="create-user-days" value={createUserAvailableDays} onChange={(event) => setCreateUserAvailableDays(event.target.value)} placeholder="e.g. Mon, Tue, Fri" className="h-11" /></div>
                  </>}
                  <div className="space-y-1.5 min-[480px]:col-span-2"><Label htmlFor="create-user-address">Address</Label><Textarea id="create-user-address" autoComplete="off" value={createUserAddress} onChange={(event) => setCreateUserAddress(event.target.value)} placeholder="Enter complete address" className="min-h-24 resize-none" /></div>
                </div>
              </section>
            </div>

            <DialogFooter className="grid shrink-0 grid-cols-2 gap-2 border-t bg-white px-3 py-3 sm:flex sm:px-7 sm:py-4">
              <Button type="button" className="w-full sm:w-auto" variant="outline" onClick={() => handleCreateUserDialogChange(false)} disabled={creatingUser}>Cancel</Button>
              <Button type="submit" className="w-full bg-teal-600 hover:bg-teal-700 sm:w-auto" disabled={creatingUser}>
                {creatingUser && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Create Staff
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={editUserOpen}
        onOpenChange={(open) => {
          setEditUserOpen(open);
          if (!open) setEditUserErrors({});
        }}
      >
        <DialogContent className="flex h-auto max-h-[90dvh] w-[calc(100vw-2rem)] max-w-3xl flex-col gap-0 overflow-hidden rounded-2xl border-0 p-0 shadow-2xl sm:max-h-[92vh] sm:w-[calc(100vw-3rem)]">
          <DialogHeader className="shrink-0 border-b bg-gradient-to-r from-teal-50 via-white to-cyan-50 px-4 py-4 pr-11 sm:px-7 sm:py-5 sm:pr-12">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-600 text-white shadow-sm shadow-teal-200">
                <UserRound className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <DialogTitle className="text-xl text-slate-900 sm:text-2xl">Edit User</DialogTitle>
                  {isProtectedAdminEditRole && (
                    <Badge className="gap-1 bg-amber-100 text-amber-800 hover:bg-amber-100">
                      <LockKeyhole className="h-3 w-3" /> Admin role protected
                    </Badge>
                  )}
                </div>
                <DialogDescription className="mt-1 text-sm text-slate-600">
                  Update profile and professional information. Email cannot be changed.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain bg-slate-50/70 px-3 py-4 sm:space-y-6 sm:px-7 sm:py-5">
            <section className="rounded-xl border bg-white p-4 shadow-sm sm:rounded-2xl sm:p-5">
              <div className="mb-4">
                <h3 className="font-semibold text-slate-900">Basic information</h3>
                <p className="mt-0.5 text-xs text-slate-500">Required identity and account details</p>
              </div>
              <div className="grid gap-4 min-[480px]:grid-cols-2">
                {isProtectedAdminEditRole ? <div className="flex flex-col gap-3 rounded-xl border border-teal-200 bg-teal-50/70 p-4 min-[400px]:flex-row min-[400px]:items-center min-[400px]:justify-between min-[480px]:col-span-2">
                  <div className="min-w-0">
                    <Label htmlFor="edit-user-is-doctor" className="text-sm font-semibold text-slate-900">
                      Are you a doctor?
                    </Label>
                    <p className="mt-1 text-xs text-slate-600">
                      Enable a doctor profile without changing the user&apos;s admin role.
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center justify-between gap-2 min-[400px]:justify-start">
                    <span className="text-xs font-medium text-teal-800">
                      {hasDoctorEditProfile ? "Doctor enabled" : "Make doctor"}
                    </span>
                    <Switch
                      id="edit-user-is-doctor"
                      checked={hasDoctorEditProfile}
                      disabled={isDoctorEditRole}
                      onCheckedChange={(checked) => {
                        if (isDoctorEditRole) return;
                        setEditUserIsDoctor(checked);
                        if (!checked) {
                          setEditUserDepartment("");
                          setEditUserDepartmentId("");
                          setEditUserDepartmentIds([]);
                          setEditUserSpecialization("");
                          setEditUserQualification("");
                          setEditUserRegistrationNumber("");
                          setEditUserExperienceYears("");
                          setEditUserConsultationFee("");
                          setEditUserAvailableDays("");
                        }
                        setEditUserErrors((prev) => ({
                          ...prev,
                          department: "",
                          specialization: "",
                          qualification: "",
                          registration_number: "",
                          experience_years: "",
                          consultation_fee: "",
                          available_days: "",
                        }));
                      }}
                      aria-label="Make this user a doctor"
                    />
                  </div>
                </div> : null}
                <div className="space-y-1.5">
                  <Label htmlFor="edit-user-name">Full name <span className="text-red-500">*</span></Label>
                  <Input
                    id="edit-user-name"
                    value={editUserFullName}
                    onChange={(event) => {
                      setEditUserFullName(event.target.value);
                      setEditUserErrors((prev) => ({ ...prev, full_name: "" }));
                    }}
                    placeholder="Enter full name"
                    className="h-11"
                    aria-invalid={Boolean(editUserErrors.full_name)}
                  />
                  {editUserErrors.full_name && <p className="text-xs font-medium text-red-600">{editUserErrors.full_name}</p>}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="edit-user-email">Email address <span className="text-red-500">*</span></Label>
                  <div className="relative">
                    <Input
                      id="edit-user-email"
                      value={editUserEmail}
                      type="email"
                      readOnly
                      disabled
                      className="h-11 cursor-not-allowed bg-slate-100 pr-10 text-slate-600 disabled:opacity-100"
                      aria-invalid={Boolean(editUserErrors.email)}
                    />
                    <LockKeyhole className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  </div>
                  {editUserErrors.email ? (
                    <p className="text-xs font-medium text-red-600">{editUserErrors.email}</p>
                  ) : (
                    <p className="text-xs text-slate-500">Contact an administrator to change the email.</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="edit-user-phone">Phone number <span className="text-red-500">*</span></Label>
                  <Input
                    id="edit-user-phone"
                    value={editUserPhone}
                    onChange={(event) => {
                      let digits = event.target.value.replace(/\D/g, "");
                      if (digits.length > 10 && digits.startsWith("91")) {
                        digits = digits.slice(2);
                      }
                      digits = digits.slice(0, 10);
                      setEditUserPhone(digits);
                      setEditUserErrors((prev) => ({
                        ...prev,
                        phone:
                          digits && !isTenDigitPhone(digits)
                            ? TEN_DIGIT_PHONE_MESSAGE
                            : "",
                      }));
                    }}
                    placeholder="10-digit phone number"
                    inputMode="numeric"
                    maxLength={10}
                    className="h-11"
                    aria-invalid={Boolean(editUserErrors.phone)}
                  />
                  {editUserErrors.phone ? (
                    <p className="text-xs font-medium text-red-600">{editUserErrors.phone}</p>
                  ) : (
                    <p className="text-xs text-slate-500">Must start with 6, 7, 8, or 9</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label>Role <span className="text-red-500">*</span></Label>
                  <Select
                    value={isProtectedAdminEditRole ? editUserOriginalRoleName : editUserRoleName}
                    onValueChange={(value) => {
                      if (isProtectedAdminEditRole) return;
                      setEditUserRoleName(value);
                      setEditUserErrors((prev) => ({ ...prev, role: "" }));
                    }}
                    disabled={isProtectedAdminEditRole}
                  >
                    <SelectTrigger className="h-11 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:opacity-100" aria-invalid={Boolean(editUserErrors.role)}>
                      <SelectValue placeholder="Select role" />
                    </SelectTrigger>
                    <SelectContent>
                      {manageableRoles.map((roleItem) => (
                        <SelectItem key={roleItem.role_id} value={roleItem.role_name}>
                          {prettifyRoleName(roleItem.role_name)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {editUserErrors.role ? (
                    <p className="text-xs font-medium text-red-600">{editUserErrors.role}</p>
                  ) : isProtectedAdminEditRole ? (
                    <p className="flex items-center gap-1 text-xs text-amber-700"><LockKeyhole className="h-3 w-3" /> Admin role cannot be changed.</p>
                  ) : null}
                </div>

                <div className="space-y-1.5 min-[480px]:col-span-2">
                  <Label>Status <span className="text-red-500">*</span></Label>
                  <Select value={editUserIsActive ? "active" : "inactive"} onValueChange={(value) => setEditUserIsActive(value === "active")}>
                    <SelectTrigger className="h-11"><SelectValue placeholder="Select status" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="inactive">Inactive</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </section>

            <section className="rounded-xl border bg-white p-4 shadow-sm sm:rounded-2xl sm:p-5">
              <div className="mb-4">
                <h3 className="font-semibold text-slate-900">Professional details</h3>
                <p className="mt-0.5 text-xs text-slate-500">Optional workplace and qualification information</p>
              </div>
              <div className="grid gap-4 min-[480px]:grid-cols-2">
                {(isHospitalMode || showMoreEditDetails) && (
                  <>
                    <div className="space-y-1.5">
                      <Label htmlFor="edit-user-emp-code">Employee code</Label>
                      <div className="relative">
                        <Hash className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <Input
                          id="edit-user-emp-code"
                          value={editUserEmployeeCode}
                          onChange={(event) => setEditUserEmployeeCode(event.target.value)}
                          placeholder="e.g. EMP-101"
                          className="h-11 pl-9"
                        />
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <Label>Designation</Label>
                      <SearchableDropdown
                        value={editUserDesignationId}
                        options={designationOptions}
                        placeholder="Select designation"
                        searchPlaceholder="Search designation..."
                        icon={Briefcase}
                        onChange={(val) => setEditUserDesignationId(val)}
                      />
                    </div>
                  </>
                )}
                <div className="space-y-1.5">
                  <Label htmlFor="edit-user-department">Department {hasDoctorEditProfile && <span className="text-red-500">*</span>}</Label>
                  {departmentOptions.length > 0 ? (
                    <SearchableDropdown
                      value={editUserDepartmentId}
                      options={departmentOptions}
                      placeholder={editUserDepartment || "Select department"}
                      searchPlaceholder="Search department..."
                      icon={Layers}
                      invalid={Boolean(editUserErrors.department)}
                      onChange={(val) => {
                        setEditUserDepartmentId(val);
                        const matched = masterDepartments.find((d) => String(d.id) === val);
                        setEditUserDepartment(matched?.name || "");
                        if (editUserSpecialization) {
                          const currentSpec = masterSpecializations.find(
                            (s) => s.name === editUserSpecialization,
                          );
                          if (currentSpec?.department_id && String(currentSpec.department_id) !== val) {
                            setEditUserSpecialization("");
                          }
                        }
                        setEditUserErrors((prev) => ({ ...prev, department: "" }));
                      }}
                    />
                  ) : (
                    <Input id="edit-user-department" value={editUserDepartment} onChange={(event) => { setEditUserDepartment(event.target.value); setEditUserErrors((prev) => ({ ...prev, department: "" })); }} placeholder="e.g. Cardiology" className={cn("h-11", editUserErrors.department && "border-red-500 focus-visible:ring-red-200")} aria-invalid={Boolean(editUserErrors.department)} />
                  )}
                  {editUserErrors.department && <p className="text-xs font-medium text-red-600">{editUserErrors.department}</p>}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="edit-user-specialization">Specialization {hasDoctorEditProfile && <span className="text-red-500">*</span>}</Label>
                  {specializationOptions.length > 0 ? (
                    <SearchableDropdown
                      value={editUserSpecialization}
                      options={editSpecializationOptions}
                      placeholder="Select specialization"
                      searchPlaceholder="Search specialization..."
                      icon={Stethoscope}
                      invalid={Boolean(editUserErrors.specialization)}
                      onChange={(val) => {
                        setEditUserSpecialization(val);
                        const matchedSpec = masterSpecializations.find((s) => s.name === val);
                        if (matchedSpec?.department_id && !editUserDepartmentId) {
                          setEditUserDepartmentId(String(matchedSpec.department_id));
                          setEditUserDepartment(matchedSpec.department_name || "");
                          setEditUserErrors((prev) => ({ ...prev, department: "" }));
                        }
                        setEditUserErrors((prev) => ({ ...prev, specialization: "" }));
                      }}
                    />
                  ) : (
                    <Input id="edit-user-specialization" value={editUserSpecialization} onChange={(event) => { setEditUserSpecialization(event.target.value); setEditUserErrors((prev) => ({ ...prev, specialization: "" })); }} placeholder="e.g. General Medicine" className={cn("h-11", editUserErrors.specialization && "border-red-500 focus-visible:ring-red-200")} aria-invalid={Boolean(editUserErrors.specialization)} />
                  )}
                  {editUserErrors.specialization && <p className="text-xs font-medium text-red-600">{editUserErrors.specialization}</p>}
                </div>
                {(isHospitalMode || showMoreEditDetails) && departmentOptions.length > 0 && (
                  <div className="space-y-1.5 min-[480px]:col-span-2">
                    <Label>Allowed departments</Label>
                    <MultiSearchableDropdown
                      values={editUserDepartmentIds.map(String)}
                      options={departmentOptions}
                      placeholder="All departments (default)"
                      searchPlaceholder="Search departments..."
                      icon={Layers}
                      onChange={(vals) => setEditUserDepartmentIds(vals.map(Number).filter((n) => n > 0))}
                    />
                  </div>
                )}
                <div className="space-y-1.5">
                  <Label htmlFor="edit-user-qualification">Qualification {hasDoctorEditProfile && <span className="text-red-500">*</span>}</Label>
                  <Input id="edit-user-qualification" value={editUserQualification} onChange={(event) => { setEditUserQualification(event.target.value); setEditUserErrors((prev) => ({ ...prev, qualification: "" })); }} placeholder="e.g. MBBS, MD" className={cn("h-11", editUserErrors.qualification && "border-red-500 focus-visible:ring-red-200")} aria-invalid={Boolean(editUserErrors.qualification)} />
                  {editUserErrors.qualification && <p className="text-xs font-medium text-red-600">{editUserErrors.qualification}</p>}
                </div>
                {(hasDoctorEditProfile || isNurseEditRole) && (
                  <div className="space-y-1.5">
                    <Label htmlFor="edit-user-registration">Registration number {hasDoctorEditProfile && <span className="text-red-500">*</span>}</Label>
                    <Input id="edit-user-registration" value={editUserRegistrationNumber} onChange={(event) => { setEditUserRegistrationNumber(event.target.value); setEditUserErrors((prev) => ({ ...prev, registration_number: "" })); }} placeholder="Professional registration number" className={cn("h-11", editUserErrors.registration_number && "border-red-500 focus-visible:ring-red-200")} aria-invalid={Boolean(editUserErrors.registration_number)} />
                    {editUserErrors.registration_number && <p className="text-xs font-medium text-red-600">{editUserErrors.registration_number}</p>}
                  </div>
                )}
                <div className="space-y-1.5">
                  <Label htmlFor="edit-user-experience">Experience (years) {hasDoctorEditProfile && <span className="text-red-500">*</span>}</Label>
                  <Input
                    id="edit-user-experience"
                    value={editUserExperienceYears}
                    onChange={(event) => {
                      setEditUserExperienceYears(event.target.value);
                      setEditUserErrors((prev) => ({ ...prev, experience_years: "" }));
                    }}
                    placeholder="e.g. 5"
                    type="number"
                    min="0"
                    className={cn("h-11", editUserErrors.experience_years && "border-red-500 focus-visible:ring-red-200")}
                    aria-invalid={Boolean(editUserErrors.experience_years)}
                  />
                  {editUserErrors.experience_years && <p className="text-xs font-medium text-red-600">{editUserErrors.experience_years}</p>}
                </div>
                {hasDoctorEditProfile && (
                  <>
                    <div className="space-y-1.5">
                      <Label htmlFor="edit-user-fee">Consultation fee <span className="text-red-500">*</span></Label>
                      <Input
                        id="edit-user-fee"
                        value={editUserConsultationFee}
                        onChange={(event) => {
                          setEditUserConsultationFee(event.target.value);
                          setEditUserErrors((prev) => ({ ...prev, consultation_fee: "" }));
                        }}
                        placeholder="e.g. 500"
                        type="number"
                        min="0"
                        step="0.01"
                        className={cn("h-11", editUserErrors.consultation_fee && "border-red-500 focus-visible:ring-red-200")}
                        aria-invalid={Boolean(editUserErrors.consultation_fee)}
                      />
                      {editUserErrors.consultation_fee && <p className="text-xs font-medium text-red-600">{editUserErrors.consultation_fee}</p>}
                    </div>
                    <div className="space-y-1.5 min-[480px]:col-span-2">
                      <Label htmlFor="edit-user-days">Available days <span className="text-red-500">*</span></Label>
                      <Input id="edit-user-days" value={editUserAvailableDays} onChange={(event) => { setEditUserAvailableDays(event.target.value); setEditUserErrors((prev) => ({ ...prev, available_days: "" })); }} placeholder="e.g. Mon, Tue, Fri" className={cn("h-11", editUserErrors.available_days && "border-red-500 focus-visible:ring-red-200")} aria-invalid={Boolean(editUserErrors.available_days)} />
                      {editUserErrors.available_days && <p className="text-xs font-medium text-red-600">{editUserErrors.available_days}</p>}
                    </div>
                  </>
                )}
                <div className="space-y-1.5 min-[480px]:col-span-2">
                  <Label htmlFor="edit-user-address">Address</Label>
                  <Textarea id="edit-user-address" value={editUserAddress} onChange={(event) => setEditUserAddress(event.target.value)} placeholder="Enter complete address" className="min-h-24 resize-none" />
                </div>
              </div>
            </section>
            {hasDoctorEditProfile && editingUserId && (
              <>
                <DoctorConsultationFeesCard
                  doctorId={editingUserId}
                  clinicId={
                    users.find((u) => u.id === editingUserId)?.clinic_id ||
                    managedClinicId ||
                    null
                  }
                  baseFee={editUserConsultationFee}
                />
                {(isSuperAdmin || leavesAttendancePerm.canView) && (
                  <DoctorScheduleCard
                    doctorId={editingUserId}
                    clinicId={
                      users.find((u) => u.id === editingUserId)?.clinic_id ||
                      managedClinicId ||
                      null
                    }
                    isAdmin
                  />
                )}
              </>
            )}
          </div>

          <DialogFooter className="grid shrink-0 grid-cols-2 gap-2 border-t bg-white px-3 py-3 sm:flex sm:justify-between sm:px-7 sm:py-4">
            <div className="contents sm:flex sm:w-auto">
            {editUserIsActive ? (
              <Button
                variant="destructive"
                className="order-4 w-full sm:order-none sm:w-auto"
                onClick={() => void handleDeleteUser()}
                disabled={deletingUser || updatingUser}
              >
                {deletingUser && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Deactivate User
              </Button>
            ) : (
              <Button
                variant="default"
                className="order-4 w-full sm:order-none sm:w-auto"
                onClick={() => {
                  setEditUserIsActive(true);
                  void handleUpdateUser(true);
                }}
                disabled={updatingUser}
              >
                {updatingUser && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Activate User
              </Button>
            )}
            </div>
            <div className="contents sm:flex sm:w-auto sm:flex-row sm:gap-2">
            <Button
              className="order-3 w-full sm:order-none sm:w-auto"
              variant="outline"
              onClick={openResetPasswordDialog}
              disabled={resettingPassword || updatingUser}
            >
              {resettingPassword && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Reset Password
            </Button>
            <Button
              className="order-2 w-full sm:order-none sm:w-auto"
              variant="outline"
              onClick={() => setEditUserOpen(false)}
            >
              Cancel
            </Button>
            <Button
              className="order-1 w-full sm:order-none sm:w-auto"
              onClick={() => void handleUpdateUser()}
              disabled={updatingUser}
            >
              {updatingUser && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Update User
            </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={resetPasswordOpen}
        onOpenChange={(open) => {
          if (resettingPassword) return;
          setResetPasswordOpen(open);
          if (!open) setResetPasswordErrors({});
        }}
      >
        <DialogContent className="w-[calc(100vw-2rem)] max-w-md overflow-hidden border-0 p-0 shadow-2xl sm:rounded-3xl">
          <form
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              void handleResetUserPassword();
            }}
          >
            <DialogHeader className="border-b bg-gradient-to-br from-teal-50 via-white to-cyan-50 px-5 py-6 pr-12 text-left sm:px-7">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-teal-600 text-white shadow-lg shadow-teal-200/70">
                  <LockKeyhole className="h-6 w-6" />
                </div>
                <div className="min-w-0">
                  <DialogTitle className="text-xl font-bold text-slate-900 sm:text-2xl">
                    Reset Password
                  </DialogTitle>
                  <DialogDescription className="mt-1.5 text-sm leading-5 text-slate-600">
                    Set a secure temporary password for {users.find((user) => user.id === editingUserId)?.full_name || "this user"}.
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>

            <div className="space-y-5 bg-white px-5 py-6 sm:px-7">
              <div className="space-y-2">
                <Label htmlFor="admin-reset-password" className="font-semibold text-slate-800">
                  New password <span className="text-red-500">*</span>
                </Label>
                <div className="relative">
                  <Input
                    id="admin-reset-password"
                    type={showResetPassword ? "text" : "password"}
                    autoComplete="new-password"
                    autoFocus
                    value={resetPasswordValue}
                    onChange={(event) => {
                      setResetPasswordValue(event.target.value);
                      setResetPasswordErrors((previous) => ({
                        ...previous,
                        password: "",
                        confirm:
                          resetPasswordConfirm && resetPasswordConfirm !== event.target.value
                            ? previous.confirm
                            : "",
                      }));
                    }}
                    placeholder="Enter at least 8 characters"
                    aria-invalid={Boolean(resetPasswordErrors.password)}
                    className={cn(
                      "h-12 rounded-xl bg-slate-50 pr-12 transition-all focus:bg-white",
                      resetPasswordErrors.password &&
                        "border-red-500 ring-2 ring-red-100 focus-visible:ring-red-200",
                    )}
                  />
                  <button
                    type="button"
                    onClick={() => setShowResetPassword((visible) => !visible)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-200 hover:text-slate-800"
                    aria-label={showResetPassword ? "Hide new password" : "Show new password"}
                  >
                    {showResetPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {resetPasswordErrors.password ? (
                  <p className="animate-in slide-in-from-top-1 text-xs font-medium text-red-600">
                    {resetPasswordErrors.password}
                  </p>
                ) : null}

              </div>

              <div className="space-y-2">
                <Label htmlFor="admin-reset-password-confirm" className="font-semibold text-slate-800">
                  Confirm password <span className="text-red-500">*</span>
                </Label>
                <div className="relative">
                  <Input
                    id="admin-reset-password-confirm"
                    type={showResetPasswordConfirm ? "text" : "password"}
                    autoComplete="new-password"
                    value={resetPasswordConfirm}
                    onChange={(event) => {
                      setResetPasswordConfirm(event.target.value);
                      setResetPasswordErrors((previous) => ({ ...previous, confirm: "" }));
                    }}
                    placeholder="Re-enter the new password"
                    aria-invalid={Boolean(resetPasswordErrors.confirm)}
                    className={cn(
                      "h-12 rounded-xl bg-slate-50 pr-12 transition-all focus:bg-white",
                      resetPasswordErrors.confirm &&
                        "border-red-500 ring-2 ring-red-100 focus-visible:ring-red-200",
                    )}
                  />
                  <button
                    type="button"
                    onClick={() => setShowResetPasswordConfirm((visible) => !visible)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-200 hover:text-slate-800"
                    aria-label={showResetPasswordConfirm ? "Hide confirmed password" : "Show confirmed password"}
                  >
                    {showResetPasswordConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {resetPasswordErrors.confirm ? (
                  <p className="animate-in slide-in-from-top-1 text-xs font-medium text-red-600">
                    {resetPasswordErrors.confirm}
                  </p>
                ) : null}
              </div>
            </div>

            <DialogFooter className="grid grid-cols-2 gap-3 border-t bg-slate-50 px-5 py-4 sm:grid-cols-2 sm:px-7">
              <Button
                type="button"
                variant="outline"
                className="h-11 w-full rounded-xl"
                onClick={() => setResetPasswordOpen(false)}
                disabled={resettingPassword}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="h-11 w-full rounded-xl shadow-sm"
                disabled={resettingPassword}
              >
                {resettingPassword ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <LockKeyhole className="mr-2 h-4 w-4" />
                )}
                {resettingPassword ? "Resetting..." : "Reset Password"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={viewUserOpen} onOpenChange={setViewUserOpen}>
        <DialogContent className="flex max-h-[90dvh] w-[calc(100vw-2rem)] max-w-3xl flex-col gap-0 overflow-hidden border-0 p-0 shadow-2xl sm:rounded-2xl">
          <DialogHeader className="shrink-0 border-b bg-gradient-to-r from-teal-50 via-white to-cyan-50 px-5 py-5 pr-12 sm:px-7">
            <div className="flex items-start gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-teal-600 text-lg font-bold text-white shadow-sm shadow-teal-200">
                {String(viewingUser?.full_name || "U").trim().charAt(0).toUpperCase() || "U"}
              </div>
              <div className="min-w-0 flex-1">
                <DialogTitle className="truncate text-xl text-slate-900 sm:text-2xl">
                  {viewingUser?.full_name || "User Details"}
                </DialogTitle>
                <DialogDescription className="mt-1 break-all text-sm text-slate-600">
                  {viewingUser?.email || "Complete profile information"}
                </DialogDescription>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Badge className="bg-teal-100 text-teal-800 hover:bg-teal-100">
                    {viewingUser?.role ? prettifyRoleName(viewingUser.role) : "No role"}
                  </Badge>
                  <Badge variant={viewingUser?.is_active ? "default" : "secondary"}>
                    {viewingUser?.is_active ? "Active" : "Inactive"}
                  </Badge>
                  {Number(viewingUser?.is_doctor || 0) === 1 && (
                    <Badge variant="outline" className="border-cyan-200 bg-cyan-50 text-cyan-800">
                      <Stethoscope className="mr-1 h-3 w-3" /> Doctor profile
                    </Badge>
                  )}
                </div>
              </div>
            </div>
          </DialogHeader>

          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto bg-slate-50/70 p-4 sm:p-6">
            <section className="rounded-2xl border bg-white p-4 shadow-sm sm:p-5">
              <h3 className="mb-4 font-semibold text-slate-900">Account information</h3>
              <div className="grid gap-3 min-[520px]:grid-cols-2">
                <div className="flex gap-3 rounded-xl border bg-slate-50/60 p-3">
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
                  <div className="min-w-0"><p className="text-xs text-slate-500">Email address</p><p className="mt-0.5 break-all text-sm font-medium text-slate-900">{viewingUser?.email || "—"}</p></div>
                </div>
                <div className="flex gap-3 rounded-xl border bg-slate-50/60 p-3">
                  <Phone className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
                  <div className="min-w-0"><p className="text-xs text-slate-500">Phone number</p><p className="mt-0.5 break-words text-sm font-medium text-slate-900">{viewingUser?.phone || "—"}</p></div>
                </div>
                <div className="flex gap-3 rounded-xl border bg-slate-50/60 p-3">
                  <Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
                  <div className="min-w-0"><p className="text-xs text-slate-500">Created at</p><p className="mt-0.5 break-words text-sm font-medium text-slate-900">{viewingUser?.created_at ? new Date(viewingUser.created_at).toLocaleString() : "—"}</p></div>
                </div>
              </div>
            </section>

            <section className="rounded-2xl border bg-white p-4 shadow-sm sm:p-5">
              <h3 className="mb-4 font-semibold text-slate-900">Professional details</h3>
              <div className="grid gap-3 min-[520px]:grid-cols-2 lg:grid-cols-3">
                {[
                  { label: "Employee code", value: viewingUser?.employee_code || "—", icon: Hash },
                  { label: "Department", value: viewingUser?.department_name || viewingUser?.department || "—", icon: Building2 },
                  { label: "Designation", value: viewingUser?.designation_name || "—", icon: Briefcase },
                  { label: "Specialization", value: viewingUser?.specialization || "—", icon: Stethoscope },
                  { label: "Qualification", value: viewingUser?.qualification || "—", icon: GraduationCap },
                  { label: "Registration number", value: viewingUser?.registration_number || "—", icon: BadgeCheck },
                  { label: "Experience", value: viewingUser?.experience_years != null ? `${viewingUser.experience_years} years` : "—", icon: Clock3 },
                  { label: "Consultation fee", value: viewingUser?.consultation_fee != null ? `₹${Number(viewingUser.consultation_fee).toFixed(2)}` : "—", icon: IndianRupee },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <div key={item.label} className="flex gap-3 rounded-xl border bg-slate-50/60 p-3">
                      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
                      <div className="min-w-0"><p className="text-xs text-slate-500">{item.label}</p><p className="mt-0.5 break-words text-sm font-medium text-slate-900">{item.value}</p></div>
                    </div>
                  );
                })}
                <div className="flex gap-3 rounded-xl border bg-slate-50/60 p-3 min-[520px]:col-span-2 lg:col-span-3">
                  <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
                  <div className="min-w-0"><p className="text-xs text-slate-500">Available days</p><p className="mt-0.5 break-words text-sm font-medium text-slate-900">{viewingUser?.available_days || "—"}</p></div>
                </div>
              </div>
            </section>

            <section className="rounded-2xl border bg-white p-4 shadow-sm sm:p-5">
              <div className="flex gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
                <div className="min-w-0"><p className="text-xs text-slate-500">Address</p><p className="mt-1 whitespace-pre-wrap break-words text-sm font-medium text-slate-900">{viewingUser?.address || "No address provided"}</p></div>
              </div>
            </section>
          </div>

          <DialogFooter className="shrink-0 border-t bg-white px-4 py-4 sm:px-7">
            <Button type="button" className="w-full sm:w-auto" variant="outline" onClick={() => setViewUserOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={roleDialogOpen} onOpenChange={setRoleDialogOpen}>
        <DialogContent className="flex max-h-[calc(100dvh-1.5rem)] w-[calc(100vw-1.5rem)] max-w-none flex-col gap-0 overflow-hidden rounded-md border border-slate-200 border-t-4 border-t-teal-500 p-0 shadow-2xl sm:w-[calc(100vw-2rem)] sm:max-w-[520px]">
          <DialogHeader className="shrink-0 border-b border-slate-200 bg-white px-4 py-4 pr-12 text-left sm:px-6 sm:py-5 sm:pr-14">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-teal-600 text-white shadow-sm sm:h-11 sm:w-11">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <DialogTitle className="text-lg text-slate-950 sm:text-xl">
                  {roleMode === "create" ? "Create Role" : "Edit Role"}
                </DialogTitle>
                <DialogDescription className="mt-1 truncate text-sm">
                  {roleMode === "create"
                    ? "Add a new user role."
                    : "Update the role name."}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain bg-white px-4 py-5 sm:px-6 sm:py-6">
            {roleMode === "create" && canChooseClinicForCreate ? (
              <Select
                value={selectedPermissionClinicId}
                onValueChange={setSelectedPermissionClinicId}
                disabled={clinicOptions.length === 0}
              >
                <SelectTrigger className="clinic-select-trigger h-11 border-slate-300 bg-white text-base sm:text-sm">
                  <SelectValue placeholder="Select clinic" />
                </SelectTrigger>
                <SelectContent>
                  {clinicOptions.map((clinic) => (
                    <SelectItem key={clinic.id} value={clinic.id}>
                      {clinic.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : null}
            <Input
              value={roleName}
              onChange={(event) => setRoleName(event.target.value)}
              placeholder="Role name"
              className="h-11 border-slate-300 bg-white text-base sm:text-sm"
            />
          </div>

          <DialogFooter className="shrink-0 flex-row gap-2 border-t border-slate-200 bg-white px-4 py-3 sm:px-6 sm:py-4 sm:space-x-0">
            <Button type="button" variant="outline" className="h-11 flex-1 border-slate-300 sm:flex-none sm:min-w-28" onClick={() => setRoleDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              className="h-11 flex-1 bg-teal-600 text-white hover:bg-teal-700 sm:flex-none sm:min-w-32"
              onClick={() => void handleSaveRole()}
              disabled={submittingRole}
            >
              {submittingRole && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Save Role
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={objectDialogOpen} onOpenChange={setObjectDialogOpen}>
        <DialogContent className="w-[95vw] sm:max-w-[560px]">
          <DialogHeader>
            <DialogTitle>
              {objectMode === "create"
                ? "Create System Object"
                : "Edit System Object"}
            </DialogTitle>
            <DialogDescription>
              {objectMode === "create"
                ? "Add a new object that can be used in role permissions."
                : "Update display name and description."}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <Input
              value={objectDisplayName}
              onChange={(event) => setObjectDisplayName(event.target.value)}
              placeholder="Display name (example: Admin Dashboard)"
            />
            <Input
              value={generatedObjectName}
              readOnly
              placeholder="Object name (auto)"
            />
            <Input
              value={objectModule}
              onChange={(event) => setObjectModule(event.target.value)}
              placeholder="Module (example: admin, clinical, billing)"
            />
            <Input
              value={objectDescription}
              onChange={(event) => setObjectDescription(event.target.value)}
              placeholder="Description (optional)"
            />
          </div>
          <DialogFooter className="flex-col-reverse sm:flex-row gap-2">
            <Button
              variant="outline"
              onClick={() => setObjectDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              className="w-full sm:w-auto"
              onClick={() => void handleSaveSystemObject()}
              disabled={submittingObject}
            >
              {submittingObject && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              {objectMode === "create" ? "Create" : "Update"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
