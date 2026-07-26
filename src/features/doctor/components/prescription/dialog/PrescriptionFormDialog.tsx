import { Loader2, Save } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import type {
  Medicine,
  Patient,
  PrescriptionForm,
  TestItem,
} from "@/features/doctor/types/prescription";
import { ExistingPrescriptionItemAdder } from "@/features/doctor/components/prescription/dialog/ExistingPrescriptionItemAdder";
import { MedicineItemsEditor } from "@/features/doctor/components/prescription/dialog/MedicineItemsEditor";
import { PatientSelectorField } from "@/features/doctor/components/prescription/dialog/PatientSelectorField";
import { PrescriptionBasicsForm } from "@/features/doctor/components/prescription/dialog/PrescriptionBasicsForm";
import { TestItemsEditor } from "@/features/doctor/components/prescription/dialog/TestItemsEditor";

type PrescriptionFormDialogProps = {
  editLoading: boolean;
  editingPrescriptionId: string | null;
  form: PrescriptionForm;
  isOpen: boolean;
  medicines: Medicine[];
  onAddMedicineItem: () => void;
  onClose: () => void;
  onOpenChange: (value: boolean) => void;
  onPickMedicine: (rowId: string, name: string) => void;
  onSave: () => void;
  onSelectPatient: (value: string) => void;
  onSetForm: React.Dispatch<React.SetStateAction<PrescriptionForm>>;
  onUpdateMedicine: (id: string, key: any, value: string | number) => void;
  onUpdateTest: (id: string, key: keyof TestItem, value: string) => void;
  patientSelectionInput: string;
  patients: Patient[];
  saveLoading: boolean;
  selectedPatient: Patient | null;
};

export function PrescriptionFormDialog({
  editLoading,
  editingPrescriptionId,
  form,
  isOpen,
  medicines,
  onAddMedicineItem,
  onClose,
  onOpenChange,
  onPickMedicine,
  onSave,
  onSelectPatient,
  onSetForm,
  onUpdateMedicine,
  onUpdateTest,
  patientSelectionInput,
  patients,
  saveLoading,
  selectedPatient,
}: PrescriptionFormDialogProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-6xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {editingPrescriptionId ? "Edit Prescription" : "Add New Prescription"}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-5">
          <PatientSelectorField
            value={patientSelectionInput}
            patients={patients}
            onChange={onSelectPatient}
          />

          <PrescriptionBasicsForm
            form={form}
            onChange={onSetForm}
            selectedPatient={selectedPatient}
          />

          <MedicineItemsEditor
            items={form.medicines}
            medicines={medicines}
            onChange={onSetForm as any}
            onPickMedicine={onPickMedicine}
            onUpdate={onUpdateMedicine}
          />

          <TestItemsEditor
            items={form.tests}
            onChange={onSetForm as any}
            onUpdate={onUpdateTest}
          />

          <div className="flex items-center justify-end gap-2 border-t pt-4">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={onSave} disabled={saveLoading || !form.patient_id} className="gap-2">
              {saveLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              {editingPrescriptionId ? "Update" : "Save"} Prescription
            </Button>
          </div>

          {editingPrescriptionId && (
            <ExistingPrescriptionItemAdder
              editLoading={editLoading}
              form={form}
              medicines={medicines}
              onAdd={onAddMedicineItem}
              onPickMedicine={onPickMedicine}
              onUpdate={onUpdateMedicine}
            />
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
