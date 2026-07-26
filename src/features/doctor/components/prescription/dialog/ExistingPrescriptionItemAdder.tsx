import { Loader2, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Medicine } from "@/features/doctor/types/prescription";
import type { PrescriptionForm } from "@/features/doctor/types/prescription";

type ExistingPrescriptionItemAdderProps = {
  editLoading: boolean;
  form: PrescriptionForm;
  medicines: Medicine[];
  onAdd: () => void;
  onPickMedicine: (rowId: string, name: string) => void;
  onUpdate: (id: string, key: any, value: string | number) => void;
};

export function ExistingPrescriptionItemAdder({
  editLoading,
  form,
  medicines,
  onAdd,
  onPickMedicine,
  onUpdate,
}: ExistingPrescriptionItemAdderProps) {
  const medicine = form.medicines[0];
  if (!medicine) return null;

  return (
    <div className="space-y-3 border-t pt-4">
      <p className="text-sm font-semibold">Add Items to Existing Prescription</p>
      <div className="space-y-3 rounded-lg border bg-muted/50 p-4">
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          <Input
            list="medicine-options-new"
            placeholder="Medicine name"
            value={medicine.medicine_name || ""}
            onChange={(event) => onPickMedicine(medicine.id!, event.target.value)}
          />
          <datalist id="medicine-options-new">
            {medicines.map((item) => (
              <option key={item.id} value={item.name}>
                {item.name}
              </option>
            ))}
          </datalist>
          <Input
            placeholder="Dosage"
            value={medicine.dosage || ""}
            onChange={(event) => onUpdate(medicine.id!, "dosage", event.target.value)}
          />
          <Input
            placeholder="Frequency"
            value={medicine.frequency || ""}
            onChange={(event) => onUpdate(medicine.id!, "frequency", event.target.value)}
          />
          <Input
            placeholder="Duration"
            value={medicine.duration || ""}
            onChange={(event) => onUpdate(medicine.id!, "duration", event.target.value)}
          />
          <Input
            type="number"
            min="1"
            placeholder="Quantity"
            value={medicine.quantity || 1}
            onChange={(event) =>
              onUpdate(medicine.id!, "quantity", parseInt(event.target.value, 10) || 1)
            }
          />
        </div>
        <Button onClick={onAdd} disabled={editLoading} className="w-full gap-2">
          {editLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
          Add Item to Prescription
        </Button>
      </div>
    </div>
  );
}
