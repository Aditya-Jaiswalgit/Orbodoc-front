import { Pill } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { SearchInput } from "@/features/doctor/components/prescription/SearchInput";
import type { Medicine } from "@/features/doctor/types/prescription";
import { InlineLoadingState } from "@/components/loading/BrandedLoaders";

type MedicineSearchCardProps = {
  medicineLoading: boolean;
  medicineSearch: string;
  medicines: Medicine[];
  onSearchChange: (value: string) => void;
};

export function MedicineSearchCard({
  medicineLoading,
  medicineSearch,
  medicines,
  onSearchChange,
}: MedicineSearchCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Pill className="h-5 w-5" />
          Medicine Search
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <SearchInput
          placeholder="Search medicine by name or generic name"
          value={medicineSearch}
          onChange={onSearchChange}
        />

        <ScrollArea className="h-[200px] pr-2">
          <div className="space-y-2">
            {medicineLoading ? (
              <InlineLoadingState
                icon={<Pill className="h-4 w-4 text-primary" />}
                label="Loading medicines..."
              />
            ) : medicines.length === 0 ? (
              <p className="text-sm text-muted-foreground">No medicines found.</p>
            ) : (
              medicines.slice(0, 25).map((medicine) => (
                <div key={medicine.id} className="rounded-md border p-2 text-sm">
                  <p className="font-medium">{medicine.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {medicine.generic_name || "-"} | Stock: {medicine.stock_quantity ?? "-"}
                  </p>
                </div>
              ))
            )}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
