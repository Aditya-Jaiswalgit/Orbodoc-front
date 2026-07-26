import { Edit, Mail, MoreVertical, Phone, Trash2, UserCog, Users } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { roleConfig } from "@/features/admin/users/constants";
import type { UiUser } from "@/features/admin/users/types";
import { cn } from "@/lib/utils";
import { TableLoadingState } from "@/components/loading/BrandedLoaders";
import { ListPagination } from "@/components/ui/list-pagination";
import { useClientPagination } from "@/hooks/useClientPagination";

type UsersTableCardProps = {
  loading: boolean;
  paginationTotal: number;
  users: UiUser[];
};

const renderFee = (value?: number | string | null) =>
  value !== undefined && value !== null && String(value) !== ""
    ? `₹${Number(value).toLocaleString("en-IN")}`
    : "-";

const statusClass = (status: string) =>
  cn(
    status === "Active"
      ? "bg-green-100 text-green-700 hover:bg-green-100 dark:bg-green-900/30 dark:text-green-400"
      : "bg-gray-100 text-gray-600 hover:bg-gray-100 dark:bg-gray-800 dark:text-gray-400",
  );

export function UsersTableCard({ loading, paginationTotal, users }: UsersTableCardProps) {
  const userPagination = useClientPagination(users);

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Users className="h-5 w-5" />
          All Users ({users.length} of {paginationTotal})
        </CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <TableLoadingState label="Loading users..." />
        ) : (
          <>
            <div className="hidden overflow-x-auto rounded-lg border md:block">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead>User</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead className="hidden md:table-cell">Contact</TableHead>
                    <TableHead className="hidden lg:table-cell">Department</TableHead>
                    <TableHead className="hidden lg:table-cell">Consultation Fee</TableHead>
                    <TableHead className="hidden lg:table-cell">Created</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="w-12"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {userPagination.paginatedItems.map((user) => {
                    const roleInfo = roleConfig[user.role];
                    const RoleIcon = roleInfo.icon;
                    return (
                      <TableRow key={user.id} className="hover:bg-muted/50">
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                              <span className="text-sm font-semibold text-primary">
                                {user.full_name.charAt(0)}
                              </span>
                            </div>
                            <div>
                              <p className="font-medium text-foreground">{user.full_name}</p>
                              <p className="text-sm text-muted-foreground">{user.email}</p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <div
                              className={cn(
                                "flex h-8 w-8 items-center justify-center rounded-lg",
                                roleInfo.color,
                              )}
                            >
                              <RoleIcon className="h-4 w-4" />
                            </div>
                            <div>
                              <p className="text-sm font-medium">{roleInfo.label}</p>
                              <p className="hidden text-xs text-muted-foreground xl:block">
                                {roleInfo.description}
                              </p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="hidden md:table-cell">
                          <div className="flex flex-col gap-1">
                            <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                              <Mail className="h-3.5 w-3.5" />
                              <span className="max-w-32 truncate">{user.email}</span>
                            </div>
                            <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                              <Phone className="h-3.5 w-3.5" />
                              {user.phone}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="hidden lg:table-cell">{user.department || "-"}</TableCell>
                        <TableCell className="hidden lg:table-cell">{renderFee(user.consultation_fee)}</TableCell>
                        <TableCell className="hidden lg:table-cell">{user.created_at}</TableCell>
                        <TableCell>
                          <Badge variant={user.status === "Active" ? "default" : "secondary"} className={statusClass(user.status)}>
                            {user.status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-8 w-8">
                                <MoreVertical className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem className="gap-2">
                                <Edit className="h-4 w-4" />
                                Edit User
                              </DropdownMenuItem>
                              <DropdownMenuItem className="gap-2">
                                <UserCog className="h-4 w-4" />
                                Change Role
                              </DropdownMenuItem>
                              <DropdownMenuItem className="gap-2 text-destructive">
                                <Trash2 className="h-4 w-4" />
                                Delete User
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>

            <div className="space-y-3 md:hidden">
              {userPagination.paginatedItems.map((user) => {
                const roleInfo = roleConfig[user.role];
                const RoleIcon = roleInfo.icon;
                return (
                  <div key={user.id} className="space-y-3 rounded-lg border p-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-2">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10">
                          <span className="text-sm font-semibold text-primary">
                            {user.full_name.charAt(0)}
                          </span>
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-medium">{user.full_name}</p>
                          <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                        </div>
                      </div>
                      <Badge variant={user.status === "Active" ? "default" : "secondary"} className={statusClass(user.status)}>
                        {user.status}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-2">
                      <div
                        className={cn(
                          "flex h-7 w-7 items-center justify-center rounded-md",
                          roleInfo.color,
                        )}
                      >
                        <RoleIcon className="h-4 w-4" />
                      </div>
                      <p className="text-sm font-medium">{roleInfo.label}</p>
                    </div>
                    <div className="space-y-1 text-xs text-muted-foreground">
                      <p className="flex items-center gap-1">
                        <Phone className="h-3 w-3" /> {user.phone}
                      </p>
                      <p>Department: {user.department || "-"}</p>
                      <p>Consultation Fee: {renderFee(user.consultation_fee)}</p>
                      <p>Created: {user.created_at}</p>
                    </div>
                  </div>
                );
              })}
            </div>
            <ListPagination
              currentPage={userPagination.currentPage}
              itemLabel="users"
              onPageChange={userPagination.setCurrentPage}
              onPageSizeChange={userPagination.setPageSize}
              pageSize={userPagination.pageSize}
              totalItems={users.length}
            />

            {users.length === 0 && (
              <div className="py-12 text-center">
                <Users className="mx-auto mb-4 h-12 w-12 text-muted-foreground/50" />
                <p className="text-muted-foreground">No users found matching your criteria</p>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
