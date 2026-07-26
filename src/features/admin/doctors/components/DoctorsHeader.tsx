import { Stethoscope, UserPlus } from "lucide-react";

import { Button } from "@/components/ui/button";

type DoctorsHeaderProps = {
  onAdd: () => void;
};

export function DoctorsHeader({ onAdd }: DoctorsHeaderProps) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-foreground">
          <Stethoscope className="h-6 w-6" />
          Doctors
        </h1>
        <p className="text-muted-foreground">Manage doctors and their schedules</p>
      </div>
      <Button className="gap-2" onClick={onAdd}>
        <UserPlus className="h-4 w-4" />
        Add Doctor
      </Button>
    </div>
  );
}
