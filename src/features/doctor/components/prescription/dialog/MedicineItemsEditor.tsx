import { Pill, Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type {
  Medicine,
  MedicineItem,
} from "@/features/doctor/types/prescription";
import { createMedicine } from "@/features/doctor/utils/prescriptionHelpers";

type MedicineItemsEditorProps = {
  items: MedicineItem[];
  medicines: Medicine[];
  onChange: React.Dispatch<
    React.SetStateAction<{
      medicines: MedicineItem[];
    } & Record<string, any>>
  >;
  onPickMedicine: (rowId: string, name: string) => void;
  onUpdate: (id: string, key: keyof MedicineItem, value: string | number) => void;
};

export function MedicineItemsEditor({
  items,
  medicines,
  onChange,
  onPickMedicine,
  onUpdate,
}: MedicineItemsEditorProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Pill className="h-5 w-5" /> Medicines
        </CardTitle>
        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            onChange((prev) => ({ ...prev, medicines: [...prev.medicines, createMedicine()] }))
          }
        >
          <Plus className="mr-2 h-4 w-4" /> Add Medicine
        </Button>
      </CardHeader>
      <CardContent className="space-y-3">
        {items.map((medicine, index) => (
          <div key={medicine.id} className="space-y-3 rounded-lg border p-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold">Medicine {index + 1}</p>
              <Button
                variant="ghost"
                size="icon"
                disabled={items.length === 1}
                onClick={() =>
                  onChange((prev) => ({
                    ...prev,
                    medicines: prev.medicines.filter((item) => item.id !== medicine.id),
                  }))
                }
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              <Input
                list={`medicine-options-${medicine.id}`}
                placeholder="Medicine name"
                value={medicine.medicine_name}
                onChange={(event) => onPickMedicine(medicine.id!, event.target.value)}
              />
              <datalist id={`medicine-options-${medicine.id}`}>
                {medicines.map((item) => (
                  <option key={item.id} value={item.name}>
                    {`${item.generic_name || ""} | Stock: ${item.stock_quantity ?? "-"}`}
                  </option>
                ))}
              </datalist>
              <Input
                placeholder="Dosage"
                value={medicine.dosage}
                onChange={(event) => onUpdate(medicine.id!, "dosage", event.target.value)}
              />
              <Input
                placeholder="Frequency"
                value={medicine.frequency}
                onChange={(event) => onUpdate(medicine.id!, "frequency", event.target.value)}
              />
              <Input
                placeholder="Duration"
                value={medicine.duration}
                onChange={(event) => onUpdate(medicine.id!, "duration", event.target.value)}
              />
              <Input
                type="number"
                min="1"
                placeholder="Quantity"
                value={medicine.quantity}
                onChange={(event) =>
                  onUpdate(medicine.id!, "quantity", parseInt(event.target.value, 10) || 1)
                }
              />
              <Input
                placeholder="Instructions"
                className="md:col-span-2 lg:col-span-1"
                value={medicine.instruction}
                onChange={(event) => onUpdate(medicine.id!, "instruction", event.target.value)}
              />
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
