import { Pill, Plus, Upload } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import type { ClinicOption } from "@/features/medicines/types";

type MedicineInventoryHeaderProps = {
  clinicId: number;
  clinicOptions: ClinicOption[];
  onAddClick: () => void;
  onClinicChange: (clinicId: number) => void;
  onImportClick: () => void;
};

export function MedicineInventoryHeader({
  clinicId,
  clinicOptions,
  onAddClick,
  onClinicChange,
  onImportClick,
}: MedicineInventoryHeaderProps) {
  return (
    <div className="responsive-page-header flex min-w-0 flex-col gap-4">
      <div className="min-w-0">
        <h1 className="flex items-center gap-2 text-xl font-bold text-foreground sm:text-2xl">
          <Pill className="h-6 w-6" />
          Medicine Inventory
        </h1>
        <p className="text-muted-foreground">
          Manage medicines inventory and stock
        </p>
      </div>

      <div className="responsive-page-actions flex w-full min-w-0 flex-col gap-2 sm:w-auto sm:max-w-full sm:flex-row sm:flex-wrap sm:self-end sm:justify-end">
        {clinicOptions.length > 0 && (
          <Select
            value={String(clinicId)}
            onValueChange={(value) => onClinicChange(Number(value) || 1)}
          >
            <SelectTrigger className="clinic-select-trigger !w-full min-w-0 sm:!w-80">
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
        )}

        <Button variant="outline" className="w-full min-w-0 shrink-0 gap-2 whitespace-nowrap sm:w-auto" onClick={onImportClick}>
          <Upload className="h-4 w-4" />
          Import Excel
        </Button>
        <Button className="w-full min-w-0 shrink-0 gap-2 whitespace-nowrap sm:w-auto" onClick={onAddClick}>
          <Plus className="h-4 w-4" />
          Add Medicine
        </Button>
      </div>
    </div>
  );
}
