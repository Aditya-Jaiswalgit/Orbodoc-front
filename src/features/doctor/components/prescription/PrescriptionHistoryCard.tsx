import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { SearchInput } from "@/features/doctor/components/prescription/SearchInput";
import type {
  Patient,
  PrescriptionListItem,
} from "@/features/doctor/types/prescription";
import { InlineLoadingState } from "@/components/loading/BrandedLoaders";
import { FileText } from "lucide-react";

type PrescriptionHistoryCardProps = {
  listLoading: boolean;
  onSearchChange: (value: string) => void;
  onSelect: (id: string) => void;
  prescriptionList: PrescriptionListItem[];
  prescriptionSearch: string;
  selectedPatient: Patient | null;
  selectedPrescriptionId: string;
};

export function PrescriptionHistoryCard({
  listLoading,
  onSearchChange,
  onSelect,
  prescriptionList,
  prescriptionSearch,
  selectedPatient,
  selectedPrescriptionId,
}: PrescriptionHistoryCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">
          Prescription History {selectedPatient ? `- ${selectedPatient.full_name}` : ""}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <SearchInput
          placeholder="Search history by patient, phone, or prescription id"
          value={prescriptionSearch}
          onChange={onSearchChange}
        />

        <ScrollArea className="h-[320px] pr-2">
          <div className="space-y-2">
            {listLoading ? (
              <InlineLoadingState
                icon={<FileText className="h-4 w-4 text-primary" />}
                label="Loading history..."
              />
            ) : prescriptionList.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No prescription history found.
              </p>
            ) : (
              prescriptionList.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelect(item.id)}
                  className={`w-full rounded-md border p-3 text-left transition-colors ${
                    selectedPrescriptionId === item.id
                      ? "border-primary bg-primary/5"
                      : "hover:bg-muted"
                  }`}
                >
                  <p className="font-medium">{item.patient_name}</p>
                  <p className="text-xs text-muted-foreground">{item.id}</p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(item.created_at).toLocaleString()} | Meds: {item.medicine_count} |
                    {" "}Tests: {item.test_count}
                  </p>
                </button>
              ))
            )}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
