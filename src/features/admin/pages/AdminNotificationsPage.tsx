import { Fragment, useEffect, useMemo, useState } from "react";
import { Bell, CheckCircle2, Loader2, Search, Trash2 } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { useObjectPermission } from "@/features/permissions/useObjectPermission";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { RefreshButton } from "@/components/common/RefreshButton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { fetchUserRoles, prettifyRoleName, type UserRoleRecord } from "@/features/admin/services/roleManagementApi";
import { getNotificationDestination } from "@/features/admin/services/notificationNavigation";
import {
  clearMyNotifications,
  fetchMyClinicOptions,
  fetchMyNotifications,
  fetchNotificationCategories,
  fetchNotificationLogs,
  fetchNotificationSubscriptions,
  fetchUnreadCount,
  markAllNotificationsAsRead,
  markNotificationAsRead,
  updateNotificationSubscriptions,
  type NotificationCategoryItem,
  type NotificationClinicOption,
  type NotificationInboxItem,
  type NotificationLogItem,
  type NotificationSubscriptionItem,
} from "@/features/admin/services/notificationApi";

const formatDateTime = (value?: string) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString();
};

const boolFromApi = (value: number | boolean | undefined) => value === 1 || value === true;
const SUBSCRIPTION_USERS_PAGE_SIZE = 5;
const SUBSCRIPTION_MESSAGES_PAGE_SIZE = 8;

type SubscriptionUserGroup = {
  key: string;
  userName: string;
  userType: string;
  clinicName: string;
  rows: NotificationSubscriptionItem[];
  activeCount: number;
};

type SubscriptionCategoryGroup = {
  categoryName: string;
  rows: Array<{
    item: NotificationSubscriptionItem;
    index: number;
  }>;
};

const getSubscriptionRowKey = (item: NotificationSubscriptionItem, index: number) =>
  String(item.not_sub_id ?? `${item.user_type || "user"}-${item.user_id ?? "unknown"}-${item.not_cat_id}-${item.not_id ?? index}`);

const getSubscriptionMessage = (item: NotificationSubscriptionItem) =>
  String(item.message || "").trim() ||
  String(item.description || "").trim() ||
  "-";

const getClinicFilterValue = (clinicId?: string | number | null, clinicName?: string | null) =>
  String(clinicId ?? clinicName ?? "").trim();

export default function AdminNotificationsPage() {
  const { role, user } = useAuth();
  const navigate = useNavigate();
  const notificationPermission = useObjectPermission("notifications");
  const [searchParams, setSearchParams] = useSearchParams();
  const isSuperAdmin = role === "super_admin";
  const currentUserId = user?.user_id ?? user?.userId ?? user?.id;
  const canManageNotificationAdmin = role === "super_admin" || role === "clinic_admin";

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [history, setHistory] = useState<NotificationInboxItem[]>([]);
  const [logs, setLogs] = useState<NotificationLogItem[]>([]);
  const [categories, setCategories] = useState<NotificationCategoryItem[]>([]);
  const [roles, setRoles] = useState<UserRoleRecord[]>([]);
  const [clinicOptions, setClinicOptions] = useState<NotificationClinicOption[]>([]);
  const [subscriptions, setSubscriptions] = useState<NotificationSubscriptionItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const [searchText, setSearchText] = useState("");
  const [activeTab, setActiveTab] = useState(() =>
    searchParams.get("tab") === "history" ? "history" : "subscriptions",
  );
  const [statusFilter, setStatusFilter] = useState<"all" | "read" | "unread">("all");
  const [historyRoleFilter, setHistoryRoleFilter] = useState("all");
  const [roleFilter, setRoleFilter] = useState("all");
  const [subscriptionSearch, setSubscriptionSearch] = useState("");
  const [subscriptionClinicFilter, setSubscriptionClinicFilter] = useState("all");
  const [subscriptionRoleFilter, setSubscriptionRoleFilter] = useState("all");
  const [selectedSubscriptionUserKey, setSelectedSubscriptionUserKey] = useState<string | null>(null);
  const [subscriptionDraft, setSubscriptionDraft] = useState<Record<string, boolean>>({});
  const [subscriptionPage, setSubscriptionPage] = useState(1);
  const [modalSubscriptionPage, setModalSubscriptionPage] = useState(1);

  useEffect(() => {
    const requestedTab = searchParams.get("tab");
    if (
      requestedTab === "history" ||
      requestedTab === "subscriptions" ||
      (requestedTab === "category" && canManageNotificationAdmin)
    ) {
      setActiveTab(requestedTab);
    }
  }, [canManageNotificationAdmin, searchParams]);

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    setSearchParams({ tab }, { replace: true });
  };


  const loadData = async () => {
    setLoading(true);
    try {
      const clinicsResult = await fetchMyClinicOptions()
        .then((value) => ({ status: "fulfilled", value }) as const)
        .catch((reason) => ({ status: "rejected", reason }) as const);
      const nextClinicOptions =
        clinicsResult.status === "fulfilled" ? clinicsResult.value || [] : [];
      setClinicOptions(nextClinicOptions);

      const baseResults = await Promise.allSettled([
        fetchMyNotifications(),
        fetchUserRoles(),
        fetchSubscriptionsForClinicFilter(subscriptionClinicFilter, nextClinicOptions),
        fetchUnreadCount(),
      ]);

      const adminResults = canManageNotificationAdmin
        ? await Promise.allSettled([
            fetchNotificationCategories(),
            fetchNotificationLogs(),
          ])
        : [];

      const [historyRes, rolesRes, subscriptionsRes, unreadRes] = baseResults;
      const [categoriesRes, logsRes] = adminResults;

      if (historyRes.status === "fulfilled") {
        setHistory(historyRes.value.data || []);
      } else {
        setHistory([]);
      }

      if (categoriesRes && categoriesRes.status === "fulfilled") {
        setCategories(categoriesRes.value || []);
      } else {
        setCategories([]);
      }

      if (rolesRes.status === "fulfilled") {
        setRoles(rolesRes.value || []);
      } else {
        setRoles([]);
      }

      if (subscriptionsRes.status === "fulfilled") {
        setSubscriptions(subscriptionsRes.value || []);
      } else {
        setSubscriptions([]);
      }

      if (logsRes && logsRes.status === "fulfilled") {
        setLogs(logsRes.value.data || []);
      } else {
        setLogs([]);
      }

      if (unreadRes.status === "fulfilled") {
        setUnreadCount(Number(unreadRes.value.count || 0));
      } else {
        setUnreadCount(0);
      }

    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to load notification data");
    } finally {
      setLoading(false);
    }
  };

  const fetchSubscriptionsForClinicFilter = async (
    clinicId = subscriptionClinicFilter,
    clinics = clinicOptions,
  ) => {
    if (clinicId !== "all") {
      return fetchNotificationSubscriptions({ clinicId });
    }

    if (!clinics.length) {
      return fetchNotificationSubscriptions();
    }

    const results = await Promise.allSettled(
      clinics.map((clinic) => fetchNotificationSubscriptions({ clinicId: clinic.id })),
    );

    return results.flatMap((result) =>
      result.status === "fulfilled" ? result.value || [] : [],
    );
  };

  const loadSubscriptions = async (clinicId = subscriptionClinicFilter) => {
    try {
      const rows = await fetchSubscriptionsForClinicFilter(clinicId);
      setSubscriptions(rows || []);
    } catch (error) {
      setSubscriptions([]);
      toast.error(error instanceof Error ? error.message : "Failed to load subscriptions");
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  useEffect(() => {
    if (!loading && activeTab === "subscriptions") {
      void loadSubscriptions(subscriptionClinicFilter);
    }
  }, [subscriptionClinicFilter]);

  useEffect(() => {
    setSubscriptionPage(1);
  }, [subscriptionClinicFilter, subscriptionRoleFilter, subscriptionSearch]);

  useEffect(() => {
    setModalSubscriptionPage(1);
  }, [selectedSubscriptionUserKey]);

  const filteredHistory = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return history.filter((item) => {
      const read = boolFromApi(item.is_read);
      const statusMatch =
        statusFilter === "all" ||
        (statusFilter === "read" && read) ||
        (statusFilter === "unread" && !read);

      const itemRoleId = String(item.role_id ?? "").trim();
      const itemRoleName = String(item.role_name ?? "").trim().toLowerCase();
      const roleMatch =
        historyRoleFilter === "all" ||
        itemRoleId === historyRoleFilter ||
        itemRoleName === historyRoleFilter.toLowerCase();

      const textMatch =
        !q ||
        item.message?.toLowerCase().includes(q) ||
        item.not_cat_name?.toLowerCase().includes(q) ||
        item.recipient_name?.toLowerCase().includes(q) ||
        item.role_name?.toLowerCase().includes(q);

      return statusMatch && roleMatch && textMatch;
    });
  }, [history, historyRoleFilter, searchText, statusFilter]);

  const filteredLogs = useMemo(() => {
    if (roleFilter === "all") return logs;
    return logs.filter((item) => {
      const logRoleId = String((item as { role_id?: string | number })?.role_id ?? "").trim();
      const logRoleName = String((item as { role_name?: string })?.role_name ?? "")
        .trim()
        .toLowerCase();
      return logRoleId === roleFilter || logRoleName === roleFilter.toLowerCase();
    });
  }, [logs, roleFilter]);

  const subscriptionUsers = useMemo<SubscriptionUserGroup[]>(() => {
    const grouped = new Map<string, SubscriptionUserGroup>();

    subscriptions.forEach((item) => {
      const key = `${item.user_type || "user"}:${item.user_id ?? item.user_name ?? "unknown"}:${item.clinic_id ?? item.clinic_name ?? "clinic"}`;
      const existing = grouped.get(key);
      const rowActive = boolFromApi(item.is_subscribed) ? 1 : 0;

      if (existing) {
        existing.rows.push(item);
        existing.activeCount += rowActive;
        return;
      }

      grouped.set(key, {
        key,
        userName: item.user_name || `${item.user_type || "User"} #${item.user_id ?? "-"}`,
        userType: item.user_type || "-",
        clinicName: item.clinic_name || "-",
        rows: [item],
        activeCount: rowActive,
      });
    });

    return Array.from(grouped.values());
  }, [subscriptions]);

  useEffect(() => {
    if (
      subscriptionClinicFilter !== "all" &&
      !clinicOptions.some((clinic) => clinic.id === subscriptionClinicFilter)
    ) {
      setSubscriptionClinicFilter("all");
    }
  }, [clinicOptions, subscriptionClinicFilter]);

  const filteredSubscriptionUsers = useMemo(() => {
    const query = subscriptionSearch.trim().toLowerCase();

    return subscriptionUsers.filter((item) => {
      const clinicMatch =
        subscriptionClinicFilter === "all" ||
        item.rows.some(
          (row) =>
            getClinicFilterValue(row.clinic_id, row.clinic_name) === subscriptionClinicFilter,
        );

      const roleMatch =
        subscriptionRoleFilter === "all" ||
        item.userType.toLowerCase() === subscriptionRoleFilter.toLowerCase();

      const textMatch =
        !query ||
        item.userName.toLowerCase().includes(query) ||
        item.clinicName.toLowerCase().includes(query) ||
        item.userType.toLowerCase().includes(query);

      return clinicMatch && roleMatch && textMatch;
    });
  }, [subscriptionClinicFilter, subscriptionRoleFilter, subscriptionSearch, subscriptionUsers]);

  const selectedSubscriptionUser = useMemo(
    () => subscriptionUsers.find((item) => item.key === selectedSubscriptionUserKey) || null,
    [selectedSubscriptionUserKey, subscriptionUsers],
  );

  const subscriptionTotalPages = Math.max(
    1,
    Math.ceil(filteredSubscriptionUsers.length / SUBSCRIPTION_USERS_PAGE_SIZE),
  );

  const paginatedSubscriptionUsers = useMemo(() => {
    const start = (subscriptionPage - 1) * SUBSCRIPTION_USERS_PAGE_SIZE;
    return filteredSubscriptionUsers.slice(start, start + SUBSCRIPTION_USERS_PAGE_SIZE);
  }, [filteredSubscriptionUsers, subscriptionPage]);

  useEffect(() => {
    if (subscriptionPage > subscriptionTotalPages) {
      setSubscriptionPage(subscriptionTotalPages);
    }
  }, [subscriptionPage, subscriptionTotalPages]);

  const selectedSubscriptionRows = useMemo(() => {
    if (!selectedSubscriptionUser) return [];
    return selectedSubscriptionUser.rows.map((item, index) => ({ item, index }));
  }, [selectedSubscriptionUser]);

  const modalSubscriptionTotalPages = Math.max(
    1,
    Math.ceil(selectedSubscriptionRows.length / SUBSCRIPTION_MESSAGES_PAGE_SIZE),
  );

  const paginatedSelectedSubscriptionRows = useMemo(() => {
    const start = (modalSubscriptionPage - 1) * SUBSCRIPTION_MESSAGES_PAGE_SIZE;
    return selectedSubscriptionRows.slice(start, start + SUBSCRIPTION_MESSAGES_PAGE_SIZE);
  }, [modalSubscriptionPage, selectedSubscriptionRows]);

  useEffect(() => {
    if (modalSubscriptionPage > modalSubscriptionTotalPages) {
      setModalSubscriptionPage(modalSubscriptionTotalPages);
    }
  }, [modalSubscriptionPage, modalSubscriptionTotalPages]);

  const selectedSubscriptionCategories = useMemo<SubscriptionCategoryGroup[]>(() => {
    if (!selectedSubscriptionUser) return [];

    const grouped = new Map<string, SubscriptionCategoryGroup>();
    paginatedSelectedSubscriptionRows.forEach(({ item, index }) => {
      const categoryName = item.not_cat_name || "Uncategorized";
      const existing = grouped.get(categoryName);

      if (existing) {
        existing.rows.push({ item, index });
        return;
      }

      grouped.set(categoryName, {
        categoryName,
        rows: [{ item, index }],
      });
    });

    return Array.from(grouped.values());
  }, [paginatedSelectedSubscriptionRows, selectedSubscriptionUser]);

  const handleMarkRead = async (receiverId: number) => {
    try {
      setSaving(true);
      await markNotificationAsRead(receiverId);
      await loadData();
      toast.success("Notification marked as read");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to mark notification");
    } finally {
      setSaving(false);
    }
  };

  const handleNotificationOpen = async (item: NotificationInboxItem) => {
    if (!boolFromApi(item.is_read) && notificationPermission.canEdit) {
      try {
        await markNotificationAsRead(item.not_rec_id);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Failed to mark notification");
      }
    }
    navigate(getNotificationDestination(item, { role, currentUserId }));
  };

  const handleMarkAllRead = async () => {
    try {
      setSaving(true);
      await markAllNotificationsAsRead();
      await loadData();
      toast.success("All notifications marked as read");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to mark all as read");
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSubscriptions = async () => {
    try {
      setSaving(true);
      await updateNotificationSubscriptions(
        subscriptions.map((item) => ({
          not_sub_id: item.not_sub_id,
          user_type: item.user_type,
          user_id: item.user_id,
          not_cat_id: Number(item.not_cat_id),
          clinic_id: item.clinic_id,
          not_id: item.not_id,
          is_subscribed: boolFromApi(item.is_subscribed) ? 1 : 0,
        })),
      );
      await loadData();
      toast.success("Subscriptions updated");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to update subscriptions");
    } finally {
      setSaving(false);
    }
  };

  const handleClearHistory = async () => {
    try {
      setSaving(true);
      await clearMyNotifications();
      await loadData();
      toast.success("Notification history cleared");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to clear notification history");
    } finally {
      setSaving(false);
    }
  };

  const openSubscriptionModal = (group: SubscriptionUserGroup) => {
    const draft = group.rows.reduce<Record<string, boolean>>((acc, item, index) => {
      acc[getSubscriptionRowKey(item, index)] = boolFromApi(item.is_subscribed);
      return acc;
    }, {});

    setSubscriptionDraft(draft);
    setSelectedSubscriptionUserKey(group.key);
  };

  const handleUpdateSubscriptionModal = async () => {
    if (!selectedSubscriptionUser) return;

    const selectedKeys = new Set(
      selectedSubscriptionUser.rows.map((item, index) => getSubscriptionRowKey(item, index)),
    );

    setSubscriptions((prev) =>
      prev.map((item, index) => {
        const key = getSubscriptionRowKey(item, index);
        if (!selectedKeys.has(key)) return item;
        return {
          ...item,
          is_subscribed: subscriptionDraft[key] ? 1 : 0,
        };
      }),
    );

    try {
      setSaving(true);
      await updateNotificationSubscriptions(
        selectedSubscriptionUser.rows.map((item, index) => ({
          not_sub_id: item.not_sub_id,
          user_type: item.user_type,
          user_id: item.user_id,
          not_cat_id: Number(item.not_cat_id),
          clinic_id: item.clinic_id,
          not_id: item.not_id,
          is_subscribed: subscriptionDraft[getSubscriptionRowKey(item, index)] ? 1 : 0,
        })),
      );
      await loadData();
      setSelectedSubscriptionUserKey(null);
      toast.success("Subscriptions updated");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to update subscriptions");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex min-h-[300px] items-center justify-center">
          <Loader2 className="h-5 w-5 animate-spin" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="min-w-0 max-w-full space-y-4 overflow-x-hidden">
        <div>
          <h1 className="break-words text-2xl font-black tracking-tight text-slate-900 sm:text-3xl lg:text-4xl">Notification Management</h1>
          <p className="mt-2 text-sm text-slate-600 sm:text-base">Manage history, categories, templates and user subscriptions.</p>
        </div>

        <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-4">
          <div className="w-full">
            <TabsList className={`grid h-auto w-full grid-cols-1 gap-1 bg-slate-300/80 p-1 sm:grid-cols-2 ${canManageNotificationAdmin ? "lg:grid-cols-3" : "lg:grid-cols-2"}`}>
              <TabsTrigger className="whitespace-normal px-3 py-2 text-center text-xs sm:text-sm" value="history">Notification History</TabsTrigger>
              {canManageNotificationAdmin && <TabsTrigger className="whitespace-normal px-3 py-2 text-center text-xs sm:text-sm" value="category">Notification Category</TabsTrigger>}
              <TabsTrigger className="whitespace-normal px-3 py-2 text-center text-xs sm:text-sm" value="subscriptions">User Subscriptions</TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="history" className="space-y-4">
            <Card>
              <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <CardTitle className="text-2xl sm:text-3xl">Notification History</CardTitle>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <Badge variant="secondary">Unread: {unreadCount}</Badge>
                  <Button className="w-full sm:w-auto" variant="outline" disabled={saving} onClick={() => void handleMarkAllRead()}>
                    <CheckCircle2 className="mr-2 h-4 w-4" /> Mark All Read
                  </Button>
                  {notificationPermission.canDelete ? (
                    <Button className="w-full border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700 sm:w-auto" variant="outline" disabled={saving || history.length === 0} onClick={() => void handleClearHistory()}>
                      <Trash2 className="mr-2 h-4 w-4" /> Clear History
                    </Button>
                  ) : null}
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-2 md:grid-cols-[minmax(0,1fr)_180px_180px] lg:grid-cols-[minmax(0,1fr)_220px_220px]">
                  <div className="relative">
                    <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                    <Input className="pl-9" placeholder="Search..." value={searchText} onChange={(e) => setSearchText(e.target.value)} />
                  </div>
                  <Select value={historyRoleFilter} onValueChange={setHistoryRoleFilter}>
                    <SelectTrigger>
                      <SelectValue placeholder="All Roles" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Roles</SelectItem>
                      {roles.map((roleItem) => (
                        <SelectItem key={`history-role-${roleItem.role_id}`} value={String(roleItem.role_id)}>
                          {prettifyRoleName(roleItem.role_name)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Select value={statusFilter} onValueChange={(value) => setStatusFilter(value as "all" | "read" | "unread")}>
                    <SelectTrigger>
                      <SelectValue placeholder="All Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Status</SelectItem>
                      <SelectItem value="read">Read</SelectItem>
                      <SelectItem value="unread">Unread</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-3 md:hidden">
                  {filteredHistory.map((item) => {
                    const read = boolFromApi(item.is_read);
                    return (
                      <article
                        key={`mobile-history-${item.not_rec_id}`}
                        role="button"
                        tabIndex={0}
                        onClick={() => void handleNotificationOpen(item)}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            void handleNotificationOpen(item);
                          }
                        }}
                        className={`rounded-xl border p-4 shadow-sm ${
                          read
                            ? "border-slate-200 bg-white"
                            : "border-cyan-200 bg-cyan-50/60"
                        } cursor-pointer transition hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="break-words font-semibold text-slate-950">
                              {item.not_cat_name || "Notification"}
                            </p>
                            <p className="mt-1 break-words text-xs text-slate-500">
                              {formatDateTime(item.sent_at || item.created_at)}
                            </p>
                          </div>
                          <Badge
                            variant={read ? "secondary" : "outline"}
                            className="shrink-0"
                          >
                            {read ? "Read" : "Unread"}
                          </Badge>
                        </div>
                        <p className="mt-3 break-words text-sm leading-6 text-slate-700">
                          {item.message || "-"}
                        </p>
                        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-200/80 pt-3">
                          <span className="text-xs text-slate-500">
                            To:{" "}
                            <span className="font-medium text-slate-700">
                              {item.recipient_name || "-"}
                            </span>
                          </span>
                          <Badge variant="outline" className="max-w-full">
                            <span className="truncate">
                              {item.role_name
                                ? prettifyRoleName(String(item.role_name))
                                : "-"}
                            </span>
                          </Badge>
                        </div>
                      </article>
                    );
                  })}
                  {filteredHistory.length === 0 && (
                    <div className="rounded-xl border border-dashed py-10 text-center text-sm text-slate-500">
                      No notifications found.
                    </div>
                  )}
                </div>

                <div className="hidden overflow-x-auto rounded-md border md:block">
                  <Table className="min-w-[760px]">
                    <TableHeader>
                      <TableRow className="bg-slate-200/90">
                        <TableHead>Category</TableHead>
                        <TableHead>Recipient</TableHead>
                        <TableHead>Role</TableHead>
                        <TableHead>Message</TableHead>
                        <TableHead>Sent At</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredHistory.map((item) => {
                        const read = boolFromApi(item.is_read);
                        return (
                          <TableRow
                            key={item.not_rec_id}
                            role="button"
                            tabIndex={0}
                            onClick={() => void handleNotificationOpen(item)}
                            onKeyDown={(event) => {
                              if (event.key === "Enter" || event.key === " ") {
                                event.preventDefault();
                                void handleNotificationOpen(item);
                              }
                            }}
                            className="cursor-pointer transition-colors hover:bg-teal-50/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-teal-500"
                          >
                            <TableCell className="font-semibold">{item.not_cat_name || "-"}</TableCell>
                            <TableCell>{item.recipient_name || "-"}</TableCell>
                            <TableCell>
                              <Badge variant="outline">
                                {item.role_name ? prettifyRoleName(String(item.role_name)) : "-"}
                              </Badge>
                            </TableCell>
                            <TableCell>{item.message || "-"}</TableCell>
                            <TableCell>{formatDateTime(item.sent_at || item.created_at)}</TableCell>
                            <TableCell>
                              <Badge variant={read ? "secondary" : "outline"}>{read ? "Read" : "Unread"}</Badge>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                      {filteredHistory.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={6} className="py-8 text-center text-sm text-slate-500">
                            No notifications found.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {canManageNotificationAdmin && (
          <TabsContent value="category" className="space-y-4">
            <div>
              <Card>
                <CardHeader>
                  <CardTitle className="text-2xl sm:text-3xl">Notification Categories</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2 md:hidden">
                    {categories.map((item) => (
                      <div key={`mobile-category-${item.not_cat_id}`} className="rounded-md border bg-slate-50 p-3">
                        <div className="text-sm">
                          <span className="font-semibold text-slate-700">Category:</span>{" "}
                          {item.not_cat_name || "-"}
                        </div>
                        <div className="mt-2 text-sm break-words">
                          <span className="font-semibold text-slate-700">Description:</span> {item.description || "-"}
                        </div>
                      </div>
                    ))}
                    {categories.length === 0 && (
                      <div className="rounded-md border py-8 text-center text-sm text-slate-500">
                        No notification categories available.
                      </div>
                    )}
                  </div>
                  <div className="hidden overflow-x-auto rounded-md border md:block">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-slate-200/90">
                          <TableHead>Category</TableHead>
                          <TableHead>Description</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {categories.map((item) => (
                          <TableRow key={item.not_cat_id}>
                            <TableCell className="font-semibold">{item.not_cat_name || "-"}</TableCell>
                            <TableCell>{item.description || "-"}</TableCell>
                          </TableRow>
                        ))}
                        {categories.length === 0 && (
                          <TableRow>
                            <TableCell colSpan={2} className="py-8 text-center text-sm text-slate-500">
                              No notification categories available.
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </div>
                </CardContent>
              </Card>

            </div>
          </TabsContent>
          )}

          <TabsContent value="subscriptions" className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h2 className="flex items-center gap-3 text-2xl font-black tracking-tight text-slate-950 sm:text-3xl">
                  <Bell className="h-6 w-6" />
                  User Subscriptions
                </h2>
                <p className="mt-1 text-sm text-slate-500 sm:text-base">
                  Manage user notification preferences and subscriptions
                </p>
              </div>
              <RefreshButton onRefresh={loadData} loading={loading} />
            </div>

            <Card className="rounded-md border-slate-200 shadow-sm">
              <CardContent className="space-y-6 p-4 sm:p-6">
                <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_240px_220px]">
                  <div className="relative">
                    <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                    <Input
                      className="h-12 rounded-md border-slate-200 pl-11 text-base"
                      placeholder="Search by name..."
                      value={subscriptionSearch}
                      onChange={(event) => setSubscriptionSearch(event.target.value)}
                    />
                  </div>
                  <Select value={subscriptionClinicFilter} onValueChange={setSubscriptionClinicFilter}>
                    <SelectTrigger className="clinic-select-trigger h-12 rounded-md border-slate-200 text-base">
                      <SelectValue placeholder="All Clinics" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Clinics</SelectItem>
                      {clinicOptions.map((clinic) => (
                        <SelectItem key={clinic.id} value={clinic.id}>
                          {clinic.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Select value={subscriptionRoleFilter} onValueChange={setSubscriptionRoleFilter}>
                    <SelectTrigger className="h-12 rounded-md border-slate-200 text-base">
                      <SelectValue placeholder="All Roles" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Roles</SelectItem>
                      <SelectItem value="staff">Staff</SelectItem>
                      <SelectItem value="patient">Patient</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-3 lg:hidden">
                  {paginatedSubscriptionUsers.map((item) => (
                    <article
                      key={`mobile-subscription-${item.key}`}
                      className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="break-words font-semibold text-slate-950">
                            {item.userName}
                          </p>
                          <p className="mt-1 break-words text-sm text-slate-500">
                            {item.clinicName}
                          </p>
                        </div>
                        <Badge
                          variant="outline"
                          className="shrink-0 rounded-full capitalize"
                        >
                          {item.userType}
                        </Badge>
                      </div>
                      <div className="mt-4 space-y-3 border-t border-slate-100 pt-4">
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                            Categories
                          </p>
                          <p className="mt-1 break-words text-sm leading-6 text-slate-700">
                            {Array.from(
                              new Set(
                                item.rows
                                  .map((row) => row.not_cat_name)
                                  .filter(Boolean),
                              ),
                            ).join(", ") || "-"}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge className="rounded-full bg-slate-800 text-white hover:bg-slate-800">
                            {item.rows.length} System
                          </Badge>
                          <Badge
                            variant="outline"
                            className="rounded-full border-emerald-100 text-emerald-700"
                          >
                            <Bell className="mr-1 h-3.5 w-3.5" />
                            {item.activeCount} Active
                          </Badge>
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          className="h-11 w-full font-semibold"
                          onClick={() => openSubscriptionModal(item)}
                        >
                          Manage Subscriptions
                        </Button>
                      </div>
                    </article>
                  ))}
                  {filteredSubscriptionUsers.length === 0 && (
                    <div className="rounded-xl border border-dashed py-10 text-center text-sm text-slate-500">
                      No subscriptions available.
                    </div>
                  )}
                </div>

                <div className="hidden overflow-x-auto lg:block">
                  <Table className="min-w-[860px]">
                    <TableHeader>
                      <TableRow className="border-0 bg-slate-100 hover:bg-slate-100">
                        <TableHead className="h-14 text-base font-semibold text-slate-600">User</TableHead>
                        <TableHead className="h-14 text-base font-semibold text-slate-600">Role</TableHead>
                        <TableHead className="h-14 text-base font-semibold text-slate-600">Categories</TableHead>
                        <TableHead className="h-14 text-base font-semibold text-slate-600">Active Channels</TableHead>
                        <TableHead className="h-14 text-right text-base font-semibold text-slate-600">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {paginatedSubscriptionUsers.map((item) => (
                        <TableRow key={item.key} className="border-slate-200">
                          <TableCell className="py-5">
                            <div className="space-y-1">
                              <div className="font-semibold text-slate-950">{item.userName}</div>
                              <div className="text-sm text-slate-500">{item.clinicName}</div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className="rounded-full px-3 py-1 text-sm font-medium capitalize">
                              {item.userType}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="max-w-[360px] text-sm text-slate-600">
                              {Array.from(new Set(item.rows.map((row) => row.not_cat_name).filter(Boolean))).join(", ") || "-"}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-wrap items-center gap-2">
                              <Badge className="rounded-full bg-slate-800 px-3 py-1 text-sm text-white hover:bg-slate-800">
                                {item.rows.length} System
                              </Badge>
                              <Badge variant="outline" className="rounded-full border-emerald-100 px-3 py-1 text-sm text-emerald-700">
                                <Bell className="mr-1 h-3.5 w-3.5" />
                                {item.activeCount}
                              </Badge>
                            </div>
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              type="button"
                              variant="outline"
                              className="h-12 rounded-md px-5 text-base font-semibold"
                              onClick={() => openSubscriptionModal(item)}
                            >
                              Manage Subscriptions
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                      {filteredSubscriptionUsers.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={5} className="py-10 text-center text-sm text-slate-500">
                            No subscriptions available.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
                <div className="flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm text-slate-500">
                    Showing{" "}
                    {filteredSubscriptionUsers.length
                      ? (subscriptionPage - 1) * SUBSCRIPTION_USERS_PAGE_SIZE + 1
                      : 0}
                    -
                    {Math.min(
                      subscriptionPage * SUBSCRIPTION_USERS_PAGE_SIZE,
                      filteredSubscriptionUsers.length,
                    )}{" "}
                    of {filteredSubscriptionUsers.length} users
                  </p>
                  <div className="flex items-center justify-between gap-2 sm:justify-end">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={subscriptionPage <= 1}
                      onClick={() => setSubscriptionPage((page) => Math.max(1, page - 1))}
                    >
                      Previous
                    </Button>
                    <span className="min-w-20 text-center text-sm font-medium text-slate-600">
                      Page {subscriptionPage} / {subscriptionTotalPages}
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={subscriptionPage >= subscriptionTotalPages}
                      onClick={() =>
                        setSubscriptionPage((page) => Math.min(subscriptionTotalPages, page + 1))
                      }
                    >
                      Next
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Dialog
              open={Boolean(selectedSubscriptionUser)}
              onOpenChange={(open) => {
                if (!open) setSelectedSubscriptionUserKey(null);
              }}
            >
              <DialogContent className="max-h-[calc(100vh-2rem)] w-[calc(100vw-1rem)] max-w-[960px] overflow-hidden rounded-lg p-0 sm:w-[calc(100vw-2rem)]">
                {selectedSubscriptionUser && (
                  <div className="flex max-h-[calc(100vh-2rem)] flex-col">
                    <DialogHeader className="shrink-0 space-y-2 border-b border-slate-100 p-4 pr-12 sm:p-6 sm:pr-14">
                      <DialogTitle className="text-xl font-bold leading-snug text-slate-950 sm:text-2xl">
                        Manage Subscriptions - {selectedSubscriptionUser.userName}
                      </DialogTitle>
                      <div className="text-sm text-slate-500 sm:text-base">
                        {selectedSubscriptionUser.clinicName} <span className="mx-3">-</span>{" "}
                        <span className="capitalize">{selectedSubscriptionUser.userType}</span>
                      </div>
                    </DialogHeader>

                    <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
                      <div className="space-y-4 sm:hidden">
                        {selectedSubscriptionCategories.map((category) => (
                          <section
                            key={`mobile-category-${category.categoryName}`}
                            className="overflow-hidden rounded-xl border border-slate-200 bg-white"
                          >
                            <h3 className="break-words bg-slate-100 px-4 py-3 font-bold text-slate-950">
                              {category.categoryName}
                            </h3>
                            <div className="divide-y divide-slate-100">
                              {category.rows.map(({ item, index }) => {
                                const key = getSubscriptionRowKey(item, index);
                                return (
                                  <div
                                    key={`mobile-${key}`}
                                    className="flex items-start justify-between gap-4 p-4"
                                  >
                                    <p className="min-w-0 break-words text-sm leading-6 text-slate-600">
                                      {getSubscriptionMessage(item)}
                                    </p>
                                    <Switch
                                      checked={Boolean(subscriptionDraft[key])}
                                      onCheckedChange={(checked) =>
                                        setSubscriptionDraft((prev) => ({
                                          ...prev,
                                          [key]: checked,
                                        }))
                                      }
                                      className="mt-0.5 shrink-0 data-[state=checked]:bg-slate-900"
                                      aria-label={`Toggle ${getSubscriptionMessage(item)}`}
                                    />
                                  </div>
                                );
                              })}
                            </div>
                          </section>
                        ))}
                      </div>

                      <div className="hidden overflow-x-auto rounded-md border border-slate-200 sm:block">
                      <Table className="min-w-[560px]">
                        <TableHeader>
                          <TableRow className="sticky top-0 z-10 bg-slate-100 hover:bg-slate-100">
                            <TableHead className="h-14 text-base font-semibold text-slate-800">Message Category wise</TableHead>
                            <TableHead className="h-14 w-28 text-center text-base font-semibold text-slate-800 sm:w-44">System</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {selectedSubscriptionCategories.map((category) => (
                            <Fragment key={category.categoryName}>
                              <TableRow key={`category-${category.categoryName}`} className="bg-slate-50 hover:bg-slate-50">
                                <TableCell colSpan={2} className="border-b border-slate-200 py-3 text-base font-bold text-slate-950 sm:py-4">
                                  {category.categoryName}
                                </TableCell>
                              </TableRow>
                              {category.rows.map(({ item, index }) => {
                                const key = getSubscriptionRowKey(item, index);
                                return (
                                  <TableRow key={key} className="border-slate-200">
                                    <TableCell className="py-3 text-sm text-slate-600 sm:py-4 sm:text-base">
                                      {getSubscriptionMessage(item)}
                                    </TableCell>
                                    <TableCell className="text-center">
                                      <Switch
                                        checked={Boolean(subscriptionDraft[key])}
                                        onCheckedChange={(checked) =>
                                          setSubscriptionDraft((prev) => ({
                                            ...prev,
                                            [key]: checked,
                                          }))
                                        }
                                        className="data-[state=checked]:bg-slate-900"
                                      />
                                    </TableCell>
                                  </TableRow>
                                );
                              })}
                            </Fragment>
                          ))}
                        </TableBody>
                      </Table>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-col gap-3 border-t border-slate-100 bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                      <p className="text-sm text-slate-500">
                        Showing{" "}
                        {selectedSubscriptionRows.length
                          ? (modalSubscriptionPage - 1) * SUBSCRIPTION_MESSAGES_PAGE_SIZE + 1
                          : 0}
                        -
                        {Math.min(
                          modalSubscriptionPage * SUBSCRIPTION_MESSAGES_PAGE_SIZE,
                          selectedSubscriptionRows.length,
                        )}{" "}
                        of {selectedSubscriptionRows.length} messages
                      </p>
                      <div className="flex items-center justify-between gap-2 sm:justify-end">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={modalSubscriptionPage <= 1}
                          onClick={() =>
                            setModalSubscriptionPage((page) => Math.max(1, page - 1))
                          }
                        >
                          Previous
                        </Button>
                        <span className="min-w-20 text-center text-sm font-medium text-slate-600">
                          Page {modalSubscriptionPage} / {modalSubscriptionTotalPages}
                        </span>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={modalSubscriptionPage >= modalSubscriptionTotalPages}
                          onClick={() =>
                            setModalSubscriptionPage((page) =>
                              Math.min(modalSubscriptionTotalPages, page + 1),
                            )
                          }
                        >
                          Next
                        </Button>
                      </div>
                    </div>

                    <DialogFooter className="shrink-0 gap-3 border-t border-slate-100 bg-white p-4 sm:p-6 sm:space-x-0">
                      <Button
                        type="button"
                        variant="outline"
                        className="h-11 rounded-md px-5 text-sm font-semibold sm:h-12 sm:px-6 sm:text-base"
                        onClick={() => setSelectedSubscriptionUserKey(null)}
                      >
                        Cancel
                      </Button>
                      <Button
                        type="button"
                        className="h-11 rounded-md bg-slate-900 px-5 text-sm font-semibold hover:bg-slate-800 sm:h-12 sm:px-6 sm:text-base"
                        disabled={saving}
                        onClick={() => void handleUpdateSubscriptionModal()}
                      >
                        Update Subscription
                      </Button>
                    </DialogFooter>
                  </div>
                )}
              </DialogContent>
            </Dialog>

            {canManageNotificationAdmin && (
            <Card>
              <CardHeader>
                <CardTitle className="text-2xl sm:text-3xl">Delivery Logs</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="w-full sm:max-w-xs">
                  <Select value={roleFilter} onValueChange={setRoleFilter}>
                    <SelectTrigger>
                      <SelectValue placeholder="All Roles" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Roles</SelectItem>
                      {roles.map((roleItem) => (
                        <SelectItem key={`log-role-${roleItem.role_id}`} value={String(roleItem.role_id)}>
                          {prettifyRoleName(roleItem.role_name)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-3 md:hidden">
                  {filteredLogs.map((item) => (
                    <article
                      key={`mobile-delivery-${item.not_log_id}`}
                      className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="break-words font-semibold text-slate-950">
                            {item.role_name
                              ? prettifyRoleName(String(item.role_name))
                              : item.user_type || "Recipient"}
                          </p>
                          <p className="mt-1 break-words text-xs text-slate-500">
                            {formatDateTime(item.sent_at)}
                          </p>
                        </div>
                        <Badge variant="outline" className="shrink-0 capitalize">
                          {item.status || "-"}
                        </Badge>
                      </div>
                      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-slate-100 pt-4 text-sm">
                        <div className="min-w-0">
                          <dt className="text-xs text-slate-500">Role ID</dt>
                          <dd className="mt-1 break-words font-medium text-slate-700">
                            {item.role_id ?? "-"}
                          </dd>
                        </div>
                        <div className="min-w-0">
                          <dt className="text-xs text-slate-500">User ID</dt>
                          <dd className="mt-1 break-words font-medium text-slate-700">
                            {item.user_id || "-"}
                          </dd>
                        </div>
                        <div className="min-w-0">
                          <dt className="text-xs text-slate-500">User Type</dt>
                          <dd className="mt-1 break-words font-medium capitalize text-slate-700">
                            {item.user_type || "-"}
                          </dd>
                        </div>
                        <div className="min-w-0">
                          <dt className="text-xs text-slate-500">Channel</dt>
                          <dd className="mt-1 break-words font-medium capitalize text-slate-700">
                            {item.channel || "-"}
                          </dd>
                        </div>
                      </dl>
                    </article>
                  ))}
                  {filteredLogs.length === 0 && (
                    <div className="rounded-xl border border-dashed py-10 text-center text-sm text-slate-500">
                      No delivery logs found.
                    </div>
                  )}
                </div>

                <div className="hidden overflow-x-auto rounded-md border md:block">
                  <Table className="min-w-[860px]">
                    <TableHeader>
                      <TableRow className="bg-slate-200/90">
                        <TableHead>Role</TableHead>
                        <TableHead>Role ID</TableHead>
                        <TableHead>User Type</TableHead>
                        <TableHead>User ID</TableHead>
                        <TableHead>Channel</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Sent At</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredLogs.map((item) => (
                        <TableRow key={item.not_log_id}>
                          <TableCell>{item.role_name ? prettifyRoleName(String(item.role_name)) : "-"}</TableCell>
                          <TableCell>{item.role_id ?? "-"}</TableCell>
                          <TableCell>{item.user_type || "-"}</TableCell>
                          <TableCell>{item.user_id || "-"}</TableCell>
                          <TableCell>{item.channel || "-"}</TableCell>
                          <TableCell>{item.status || "-"}</TableCell>
                          <TableCell>{formatDateTime(item.sent_at)}</TableCell>
                        </TableRow>
                      ))}
                      {filteredLogs.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={7} className="py-8 text-center text-sm text-slate-500">
                            No delivery logs found.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
