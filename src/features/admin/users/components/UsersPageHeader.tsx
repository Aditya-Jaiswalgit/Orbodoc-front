import { UserPlus } from "lucide-react";

import { Button } from "@/components/ui/button";

type UsersPageHeaderProps = {
  onAddUser: () => void;
};

export function UsersPageHeader({ onAddUser }: UsersPageHeaderProps) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="text-2xl font-bold text-foreground">User Management</h1>
        <p className="text-muted-foreground">
          Manage all users and their roles in the system
        </p>
      </div>
      <Button className="w-full gap-2 sm:w-auto" onClick={onAddUser}>
        <UserPlus className="h-4 w-4" />
        Add New User
      </Button>
    </div>
  );
}
