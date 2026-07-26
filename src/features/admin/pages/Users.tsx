import { useCallback, useEffect, useMemo, useState } from "react";

import { API_ROOT } from "@/config/api";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { toast } from "sonner";
import { roleConfig, transformApiUser } from "@/features/admin/users/constants";
import { CreateUserDialog } from "@/features/admin/users/components/CreateUserDialog";
import { RoleSummaryGrid } from "@/features/admin/users/components/RoleSummaryGrid";
import { UsersFiltersCard } from "@/features/admin/users/components/UsersFiltersCard";
import { UsersPageHeader } from "@/features/admin/users/components/UsersPageHeader";
import { UsersTableCard } from "@/features/admin/users/components/UsersTableCard";
import type {
  AddUserFormValues,
  ApiResponse,
  ApiUser,
} from "@/features/admin/users/types";
import { DEFAULT_PAGE_SIZE } from "@/config/pagination";

export default function UsersPage() {
  const token = sessionStorage.getItem("token");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedRole, setSelectedRole] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [isAddUserOpen, setIsAddUserOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [users, setUsers] = useState<ApiUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState({
    limit: DEFAULT_PAGE_SIZE,
    page: 1,
    pages: 1,
    total: 0,
  });

  const fetchUsersByRole = useCallback(
    async (role?: string) => {
      setLoading(true);
      try {
        if (!role || role === "all") {
          const rolesToFetch = [
            "patient",
            "doctor",
            "lab_technician",
            "pharmacist",
            "accountant",
            "receptionist",
            "super_admin",
            "clinic_admin",
          ];

          const results = await Promise.all(
            rolesToFetch.map(async (roleName) => {
              const response = await fetch(`${API_ROOT}/clinic-admin/users/${roleName}`, {
                headers: {
                  "Content-Type": "application/json",
                  Authorization: `Bearer ${token}`,
                },
              });
              if (!response.ok) return [];
              const data: ApiResponse = await response.json();
              return data.data;
            }),
          );

          const allUsers = results.flat();
          setUsers(allUsers);
          setPagination({ limit: allUsers.length, page: 1, pages: 1, total: allUsers.length });
          return;
        }

        const response = await fetch(`${API_ROOT}/clinic-admin/users/${role}`, {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        });
        if (!response.ok) {
          throw new Error(`Failed to fetch users: ${response.status}`);
        }
        const data: ApiResponse = await response.json();
        setUsers(data.data);
        setPagination(data.pagination);
      } catch (error) {
        console.error("Error fetching users:", error);
        toast.error("Failed to load users");
      } finally {
        setLoading(false);
      }
    },
    [token],
  );

  const handleAddUser = async (data: AddUserFormValues) => {
    setIsSubmitting(true);
    try {
      const response = await fetch(`${API_ROOT}/clinic-admin/users`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(data),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.message || "Failed to create user");
      }
      toast.success(`User "${data.full_name}" created successfully!`);
      setIsAddUserOpen(false);
      await fetchUsersByRole(selectedRole !== "all" ? selectedRole : undefined);
    } catch (error) {
      console.error("Error creating user:", error);
      toast.error(error instanceof Error ? error.message : "Failed to create user");
    } finally {
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    void fetchUsersByRole(selectedRole !== "all" ? selectedRole : undefined);
  }, [fetchUsersByRole, selectedRole]);

  const filteredUsers = useMemo(
    () =>
      users.map(transformApiUser).filter((user) => {
        const matchesSearch =
          user.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          user.email.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesStatus = selectedStatus === "all" || user.status === selectedStatus;
        return matchesSearch && matchesStatus;
      }),
    [searchQuery, selectedStatus, users],
  );

  const userCountByRole = useMemo(
    () =>
      users.reduce(
        (accumulator, user) => {
          accumulator[user.role] = (accumulator[user.role] || 0) + 1;
          return accumulator;
        },
        {} as Record<string, number>,
      ),
    [users],
  );

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <UsersPageHeader onAddUser={() => setIsAddUserOpen(true)} />
        <RoleSummaryGrid
          counts={userCountByRole}
          selectedRole={selectedRole}
          setSelectedRole={setSelectedRole}
        />
        <UsersFiltersCard
          searchQuery={searchQuery}
          selectedRole={selectedRole}
          selectedStatus={selectedStatus}
          setSearchQuery={setSearchQuery}
          setSelectedRole={setSelectedRole}
          setSelectedStatus={setSelectedStatus}
        />
        <UsersTableCard
          loading={loading}
          paginationTotal={pagination.total}
          users={filteredUsers}
        />
      </div>

      <CreateUserDialog
        isOpen={isAddUserOpen}
        isSubmitting={isSubmitting}
        onOpenChange={setIsAddUserOpen}
        onSubmit={handleAddUser}
      />
    </DashboardLayout>
  );
}
