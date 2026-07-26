import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type {
  Patient,
  PrescriptionForm,
} from "@/features/doctor/types/prescription";
import { calculateAge } from "@/features/doctor/utils/prescriptionHelpers";

type PrescriptionBasicsFormProps = {
  form: PrescriptionForm;
  onChange: React.Dispatch<React.SetStateAction<PrescriptionForm>>;
  selectedPatient: Patient | null;
};

export function PrescriptionBasicsForm({
  form,
  onChange,
  selectedPatient,
}: PrescriptionBasicsFormProps) {
  return (
    <>
      <div className="rounded-md border p-3 text-sm">
        <p>
          <span className="font-semibold">Patient:</span> {selectedPatient?.full_name || "-"}
        </p>
        <p>
          <span className="font-semibold">Phone:</span> {selectedPatient?.phone || "-"}
        </p>
        <p>
          <span className="font-semibold">Age:</span>{" "}
          {selectedPatient ? calculateAge(selectedPatient.date_of_birth) : "-"} yrs
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label>Symptoms</Label>
          <Textarea
            rows={3}
            placeholder="Enter symptoms"
            value={form.symptoms || ""}
            onChange={(event) =>
              onChange((prev) => ({ ...prev, symptoms: event.target.value }))
            }
          />
        </div>
        <div className="space-y-2">
          <Label>Diagnosis *</Label>
          <Textarea
            rows={3}
            placeholder="Enter diagnosis"
            value={form.diagnosis}
            onChange={(event) =>
              onChange((prev) => ({ ...prev, diagnosis: event.target.value }))
            }
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label>Advice</Label>
        <Textarea
          rows={3}
          placeholder="Enter medical advice"
          value={form.advice}
          onChange={(event) =>
            onChange((prev) => ({ ...prev, advice: event.target.value }))
          }
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label>Follow-up Days</Label>
          <Input
            type="number"
            min="0"
            placeholder="Follow-up in days"
            value={form.follow_up_days || ""}
            onChange={(event) =>
              onChange((prev) => ({
                ...prev,
                follow_up_days: parseInt(event.target.value, 10) || 0,
              }))
            }
          />
        </div>
        <div className="space-y-2">
          <Label>Status</Label>
          <Select
            value={form.status}
            onValueChange={(value) => onChange((prev) => ({ ...prev, status: value }))}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="draft">Draft</SelectItem>
              <SelectItem value="final">Final</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
    </>
  );
}
