import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { Search, CalendarIcon, FilterX, X } from "lucide-react";
import { bloodGroups } from "@/data/mockPatientData";
import { DateRange } from "react-day-picker";

interface PatientFiltersProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  selectedGender: string;
  onGenderChange: (value: string) => void;
  selectedBloodGroup: string;
  onBloodGroupChange: (value: string) => void;
  selectedStatus: string;
  onStatusChange: (value: string) => void;
  dateRange: DateRange | undefined;
  onDateRangeChange: (range: DateRange | undefined) => void;
  onClearFilters: () => void;
}

export function PatientFilters({
  searchQuery,
  onSearchChange,
  selectedGender,
  onGenderChange,
  selectedBloodGroup,
  onBloodGroupChange,
  selectedStatus,
  onStatusChange,
  dateRange,
  onDateRangeChange,
  onClearFilters,
}: PatientFiltersProps) {
  const [isDateOpen, setIsDateOpen] = useState(false);

  const hasActiveFilters =
    searchQuery ||
    selectedGender !== "all" ||
    selectedBloodGroup !== "all" ||
    selectedStatus !== "all" ||
    dateRange?.from;

  return (
    <div className="space-y-4">
      {/* Search Input - Full width */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          type="text"
          placeholder="Search by patient code, name, or phone..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          className="h-9 w-full pl-10 pr-10 text-sm sm:h-10 sm:text-base"
        />
        {searchQuery ? (
          <button
            type="button"
            onClick={() => onSearchChange("")}
            aria-label="Clear patient search"
            className="absolute right-2 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
          >
            <X className="h-4 w-4" />
          </button>
        ) : null}
      </div>

      {/* Filters - Using CSS Grid for perfect alignment */}
      <div className="grid gap-2.5 sm:gap-3 lg:grid-cols-[minmax(10rem,1fr)_minmax(12rem,1fr)_minmax(10rem,1fr)_minmax(14rem,1fr)_auto] lg:items-center">
        <div className="grid grid-cols-1 gap-2.5 min-[380px]:grid-cols-[minmax(0,0.78fr)_minmax(0,1.22fr)] sm:gap-3 lg:contents">
          {/* Gender */}
          <Select value={selectedGender} onValueChange={onGenderChange}>
            <SelectTrigger className="h-9 w-full text-sm sm:h-10 sm:text-base">
              <SelectValue placeholder="All Genders" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Genders</SelectItem>
              <SelectItem value="Male">Male</SelectItem>
              <SelectItem value="Female">Female</SelectItem>
              <SelectItem value="Other">Other</SelectItem>
            </SelectContent>
          </Select>

          {/* Blood Group */}
          <Select value={selectedBloodGroup} onValueChange={onBloodGroupChange}>
            <SelectTrigger className="h-9 w-full text-sm sm:h-10 sm:text-base">
              <SelectValue placeholder="All Blood Groups" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Blood Groups</SelectItem>
              {bloodGroups.map((bg) => (
                <SelectItem key={bg} value={bg}>
                  {bg}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="grid grid-cols-1 gap-2.5 min-[380px]:grid-cols-[minmax(0,0.65fr)_minmax(0,1.35fr)] sm:gap-3 lg:contents">
          {/* Status */}
          <Select value={selectedStatus} onValueChange={onStatusChange}>
            <SelectTrigger className="h-9 w-full text-sm sm:h-10 sm:text-base">
              <SelectValue placeholder="All Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="Active">Active</SelectItem>
              <SelectItem value="Inactive">Inactive</SelectItem>
            </SelectContent>
          </Select>

          {/* Date Range */}
          <Popover open={isDateOpen} onOpenChange={setIsDateOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className={cn(
                "h-9 w-full justify-start text-left text-sm font-normal sm:h-10 sm:text-base",
                !dateRange?.from && "text-muted-foreground",
              )}
            >
              <CalendarIcon className="mr-2 h-4 w-4 shrink-0" />
              <span className="truncate flex-1">
                {dateRange?.from
                  ? dateRange.to
                    ? `${format(dateRange.from, "MMM d")} - ${format(dateRange.to, "MMM d, yyyy")}`
                    : format(dateRange.from, "MMM d, yyyy")
                  : "Registration Date"}
              </span>
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="end">
            <Calendar
              initialFocus
              mode="range"
              defaultMonth={dateRange?.from}
              selected={dateRange}
              onSelect={onDateRangeChange}
              numberOfMonths={1}
              captionLayout="dropdown-buttons"
              fromYear={2000}
              toYear={new Date().getFullYear()}
              className="pointer-events-auto rounded-xl border-0 bg-background shadow-none"
              classNames={{
                caption_label: "hidden",
                nav: "hidden",
                caption_dropdowns: "flex w-full items-center justify-center gap-2",
                dropdown: "h-10 rounded-lg border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-primary/30",
                dropdown_month: "min-w-[8rem]",
                dropdown_year: "min-w-[6rem]",
              }}
            />
          </PopoverContent>
          </Popover>
        </div>

        {/* Compact clear-all filter control */}
        <Button
          variant={hasActiveFilters ? "default" : "outline"}
          onClick={onClearFilters}
          size="icon"
          className="h-9 w-9 justify-self-start rounded-full sm:h-10 sm:w-10 lg:justify-self-end"
          disabled={!hasActiveFilters}
          aria-label="Clear all patient filters"
          title="Clear all filters"
        >
          <FilterX className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
