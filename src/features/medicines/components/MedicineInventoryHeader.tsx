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
    <div className="responsive-page-header flex min-w-0 flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
      <div className="min-w-0">
        <h1 className="flex items-center gap-2 text-xl font-bold text-foreground sm:text-2xl">
          <Pill className="h-6 w-6" />
          Medicine Inventory
        </h1>
        <p className="text-muted-foreground">
          Manage medicines inventory and stock
        </p>
      </div>

      <div className="responsive-page-actions grid w-full min-w-0 grid-cols-1 gap-2 min-[480px]:grid-cols-2 sm:grid-cols-3 xl:flex xl:w-auto xl:max-w-full">
        {clinicOptions.length > 0 && (
          <Select
            value={String(clinicId)}
            onValueChange={(value) => onClinicChange(Number(value) || 1)}
          >
            <SelectTrigger className="clinic-select-trigger col-span-1 !w-full min-w-0 min-[480px]:col-span-2 sm:col-span-1">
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

        <Button variant="outline" className="min-w-0 gap-2" onClick={onImportClick}>
          <Upload className="h-4 w-4" />
          Import Excel
        </Button>
        <Button className="min-w-0 gap-2" onClick={onAddClick}>
          <Plus className="h-4 w-4" />
          Add Medicine
        </Button>
      </div>
    </div>
  );
}
