import * as React from "react";
import { Check, ChevronLeft, ChevronRight, ChevronsUpDown } from "lucide-react";
import { DayPicker, type DropdownProps } from "react-day-picker";

import { cn } from "@/lib/utils";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

export type CalendarProps = React.ComponentProps<typeof DayPicker>;

type CalendarDropdownOption = {
  disabled?: boolean;
  label: React.ReactNode;
  value: string;
};

function SearchableCalendarDropdown({
  "aria-label": ariaLabel,
  caption,
  children,
  onChange,
  value,
}: DropdownProps) {
  const [open, setOpen] = React.useState(false);
  const options = React.Children.toArray(children).flatMap<CalendarDropdownOption>((child) => {
    if (!React.isValidElement<{ disabled?: boolean; value?: string | number; children?: React.ReactNode }>(child)) {
      return [];
    }

    return [{
      disabled: child.props.disabled,
      label: child.props.children,
      value: String(child.props.value ?? ""),
    }];
  });
  const selectedValue = String(value ?? "");
  const selectedOption = options.find((option) => option.value === selectedValue);
  const isMonth = ariaLabel?.toLowerCase().includes("month") ?? false;
  const typeLabel = isMonth ? "month" : "year";

  const selectOption = (nextValue: string) => {
    onChange?.({ target: { value: nextValue } } as React.ChangeEvent<HTMLSelectElement>);
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          aria-label={ariaLabel}
          className={cn(
            "h-10 justify-between gap-2 rounded-lg px-3 font-normal",
            isMonth ? "min-w-[8.5rem]" : "min-w-[6rem]",
          )}
        >
          <span className="truncate">{selectedOption?.label ?? caption}</span>
          <ChevronsUpDown className="h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className={cn("p-0", isMonth ? "w-52" : "w-40")}
        collisionPadding={12}
      >
        <Command>
          <CommandInput placeholder={`Search ${typeLabel}...`} />
          <CommandList
            className="max-h-52 touch-pan-y overflow-y-scroll overscroll-contain [scrollbar-width:thin]"
            onWheel={(event) => event.stopPropagation()}
            onTouchMove={(event) => event.stopPropagation()}
            style={{ WebkitOverflowScrolling: "touch" }}
          >
            <CommandEmpty>No {typeLabel} found.</CommandEmpty>
            {options.map((option) => (
              <CommandItem
                key={option.value}
                value={`${String(option.label)} ${option.value}`}
                disabled={option.disabled}
                onSelect={() => selectOption(option.value)}
              >
                <Check
                  className={cn(
                    "mr-2 h-4 w-4",
                    option.value === selectedValue ? "opacity-100" : "opacity-0",
                  )}
                />
                {option.label}
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

function Calendar({
  captionLayout = "dropdown-buttons",
  className,
  classNames,
  components,
  fromYear = new Date().getFullYear() - 100,
  showOutsideDays = true,
  toYear = new Date().getFullYear() + 10,
  ...props
}: CalendarProps) {
  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      captionLayout={captionLayout}
      fromYear={fromYear}
      toYear={toYear}
      className={cn("p-3", className)}
      classNames={{
        months: "flex flex-col sm:flex-row space-y-4 sm:space-x-4 sm:space-y-0",
        month: "space-y-4",
        caption: "relative flex justify-center pt-1 items-center",
        caption_label: "text-sm font-medium",
        caption_dropdowns: "flex w-full items-center justify-center gap-2 px-8",
        dropdown:
          "h-10 shrink-0 rounded-md border border-input bg-background px-3 text-sm leading-none",
        dropdown_month:
          "min-w-[9rem] shrink-0",
        dropdown_year:
          "min-w-[5.5rem] shrink-0",
        vhidden: "sr-only",
        nav: "space-x-1 flex items-center",
        nav_button: cn(
          buttonVariants({ variant: "outline" }),
          "h-7 w-7 bg-transparent p-0 opacity-50 hover:opacity-100",
        ),
        nav_button_previous: "absolute left-1",
        nav_button_next: "absolute right-1",
        table: "w-full border-collapse space-y-1",
        head_row: "flex",
        head_cell: "text-muted-foreground rounded-md w-9 font-normal text-[0.8rem]",
        row: "flex w-full mt-2",
        cell: "h-9 w-9 text-center text-sm p-0 relative [&:has([aria-selected].day-range-end)]:rounded-r-md [&:has([aria-selected].day-outside)]:bg-accent/50 [&:has([aria-selected])]:bg-accent first:[&:has([aria-selected])]:rounded-l-md last:[&:has([aria-selected])]:rounded-r-md focus-within:relative focus-within:z-20",
        day: cn(buttonVariants({ variant: "ghost" }), "h-9 w-9 p-0 font-normal aria-selected:opacity-100"),
        day_range_end: "day-range-end",
        day_selected:
          "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground focus:bg-primary focus:text-primary-foreground",
        day_today: "bg-accent text-accent-foreground",
        day_outside:
          "day-outside text-muted-foreground opacity-50 aria-selected:bg-accent/50 aria-selected:text-muted-foreground aria-selected:opacity-30",
        day_disabled: "text-muted-foreground opacity-50",
        day_range_middle: "aria-selected:bg-accent aria-selected:text-accent-foreground",
        day_hidden: "invisible",
        ...classNames,
      }}
      components={{
        IconLeft: ({ ..._props }) => <ChevronLeft className="h-4 w-4" />,
        IconRight: ({ ..._props }) => <ChevronRight className="h-4 w-4" />,
        Dropdown: SearchableCalendarDropdown,
        ...components,
      }}
      {...props}
    />
  );
}
Calendar.displayName = "Calendar";

export { Calendar };
