import { CalendarDays } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

type SearchableDatePickerProps = {
  id?: string;
  value: string;
  onValueChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  invalid?: boolean;
  required?: boolean;
  className?: string;
  fromYear?: number;
  toYear?: number;
  minDate?: Date;
  maxDate?: Date;
};

function parseLocalDate(value: string) {
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return undefined;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return Number.isNaN(date.getTime()) ? undefined : date;
}

function toInputDate(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function SearchableDatePicker({
  id,
  value,
  onValueChange,
  placeholder = "Pick a date",
  disabled,
  invalid,
  required,
  className,
  fromYear = new Date().getFullYear() - 100,
  toYear = new Date().getFullYear() + 10,
  minDate,
  maxDate,
}: SearchableDatePickerProps) {
  const [open, setOpen] = useState(false);
  const selectedDate = parseLocalDate(value);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          disabled={disabled}
          aria-invalid={invalid}
          aria-required={required}
          className={cn(
            "h-10 w-full justify-start gap-2 px-3 text-left font-normal",
            !selectedDate && "text-muted-foreground",
            invalid && "border-destructive focus-visible:ring-destructive",
            className,
          )}
        >
          <CalendarDays className="h-4 w-4 shrink-0 opacity-60" />
          <span className="truncate">
            {selectedDate
              ? new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", year: "numeric" }).format(selectedDate)
              : placeholder}
          </span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto max-w-[calc(100vw-1.5rem)] p-0" align="start" collisionPadding={12}>
        <Calendar
          mode="single"
          selected={selectedDate}
          defaultMonth={selectedDate ?? minDate ?? new Date()}
          onSelect={(date) => {
            if (!date) return;
            onValueChange(toInputDate(date));
            setOpen(false);
          }}
          captionLayout="dropdown"
          fromYear={fromYear}
          toYear={toYear}
          disabled={(date) => Boolean((minDate && date < minDate) || (maxDate && date > maxDate))}
          initialFocus
        />
      </PopoverContent>
    </Popover>
  );
}
