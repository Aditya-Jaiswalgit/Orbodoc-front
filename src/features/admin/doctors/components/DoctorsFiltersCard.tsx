import { Search } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type DoctorsFiltersCardProps = {
  searchQuery: string;
  selectedSpecialization: string;
  selectedStatus: string;
  setSearchQuery: (value: string) => void;
  setSelectedSpecialization: (value: string) => void;
  setSelectedStatus: (value: string) => void;
  specializations: string[];
};

export function DoctorsFiltersCard(props: DoctorsFiltersCardProps) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex flex-col gap-4 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search doctors by name, email, or specialization..."
              value={props.searchQuery}
              onChange={(event) => props.setSearchQuery(event.target.value)}
              className="pl-10"
            />
          </div>
          <Select
            value={props.selectedSpecialization}
            onValueChange={props.setSelectedSpecialization}
          >
            <SelectTrigger className="w-full sm:w-52">
              <SelectValue placeholder="Specialization" />
            </SelectTrigger>
            <SelectContent>
              {props.specializations.map((spec) => (
                <SelectItem key={spec} value={spec}>
                  {spec}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={props.selectedStatus} onValueChange={props.setSelectedStatus}>
            <SelectTrigger className="w-full sm:w-40">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="Available">Available</SelectItem>
              <SelectItem value="Unavailable">Unavailable</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </CardContent>
    </Card>
  );
}
