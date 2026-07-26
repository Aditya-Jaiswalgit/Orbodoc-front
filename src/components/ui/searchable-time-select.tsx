import { Check, ChevronsUpDown, Clock } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export type TimeSelectOption = {
  disabled?: boolean;
  label: string;
  value: string;
};

type SearchableTimeSelectProps = {
  value: string;
  onValueChange: (value: string) => void;
  options: Array<string | TimeSelectOption>;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  disabled?: boolean;
  className?: string;
};

export function createTimeOptions(intervalMinutes = 30): TimeSelectOption[] {
  return Array.from({ length: Math.ceil((24 * 60) / intervalMinutes) }, (_, index) => {
    const totalMinutes = index * intervalMinutes;
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    const value = `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
    const period = hours >= 12 ? "PM" : "AM";
    const displayHour = ((hours + 11) % 12) + 1;
    return {
      value,
      label: `${String(displayHour).padStart(2, "0")}:${String(minutes).padStart(2, "0")} ${period}`,
    };
  });
}

export function SearchableTimeSelect({
  value,
  onValueChange,
  options,
  placeholder = "Select time",
  searchPlaceholder = "Search time...",
  emptyText = "No time found.",
  disabled,
  className,
}: SearchableTimeSelectProps) {
  const [open, setOpen] = useState(false);
  const normalizedOptions = options.map<TimeSelectOption>((option) =>
    typeof option === "string" ? { value: option, label: option } : option,
  );
  const selectedOption = normalizedOptions.find((option) => option.value === value);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          role="combobox"
          disabled={disabled}
          className={cn("h-10 w-full justify-between px-3 font-normal", !value && "text-muted-foreground", className)}
        >
          <span className="flex min-w-0 items-center gap-2">
            <Clock className="h-4 w-4 shrink-0 opacity-60" />
            <span className="truncate">{selectedOption?.label ?? (value || placeholder)}</span>
          </span>
          <ChevronsUpDown className="h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start" collisionPadding={12}>
        <Command>
          <CommandInput placeholder={searchPlaceholder} />
          <CommandList
            className="max-h-56 touch-pan-y overflow-y-scroll overscroll-contain [scrollbar-width:thin]"
            onWheel={(event) => event.stopPropagation()}
            onTouchMove={(event) => event.stopPropagation()}
            style={{ WebkitOverflowScrolling: "touch" }}
          >
            <CommandEmpty>{emptyText}</CommandEmpty>
            {normalizedOptions.map((option) => (
              <CommandItem
                key={option.value}
                value={`${option.label} ${option.value}`}
                disabled={option.disabled}
                onSelect={() => {
                  onValueChange(option.value);
                  setOpen(false);
                }}
              >
                <Check className={cn("mr-2 h-4 w-4", option.value === value ? "opacity-100" : "opacity-0")} />
                {option.label}
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
