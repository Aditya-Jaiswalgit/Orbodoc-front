import { ClipboardPlus, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";

type PrescriptionHeaderProps = {
  onAdd: () => void;
};

export function PrescriptionHeader({ onAdd }: PrescriptionHeaderProps) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-foreground">
          <ClipboardPlus className="h-6 w-6" />
          Prescriptions
        </h1>
        <p className="text-muted-foreground">
          Create, manage, and share prescriptions with patients
        </p>
      </div>
      <Button onClick={onAdd} className="gap-2">
        <Plus className="h-4 w-4" />
        Add Prescription
      </Button>
    </div>
  );
}
