import { useState } from "react";
import type { UseFormReturn } from "react-hook-form";
import { Check, ChevronsUpDown } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Textarea } from "@/components/ui/textarea";
import type { IndiaCity, IndiaState, PatientFormValues } from "@/components/patients/add-patient/schema";
import { cn } from "@/lib/utils";

type ContactInfoSectionProps = {
  citiesLoading: boolean;
  form: UseFormReturn<PatientFormValues>;
  handleCityChange: (cityId: string) => void;
  handleStateChange: (stateId: string) => void;
  indiaCities: IndiaCity[];
  indiaStates: IndiaState[];
  selectedCityName?: string;
  selectedCityId: string;
  selectedStateName?: string;
  selectedStateId: string;
  statesLoading: boolean;
};

type LocationComboboxOption = {
  label: string;
  searchValue?: string;
  value: string;
};

type LocationComboboxProps = {
  disabled?: boolean;
  emptyMessage: string;
  loading?: boolean;
  loadingLabel: string;
  invalid?: boolean;
  onChange: (value: string) => void;
  options: LocationComboboxOption[];
  placeholder: string;
  searchPlaceholder: string;
  selectedLabel?: string;
  value: string;
};

function LocationCombobox({
  disabled,
  emptyMessage,
  loading,
  loadingLabel,
  invalid,
  onChange,
  options,
  placeholder,
  searchPlaceholder,
  selectedLabel,
  value,
}: LocationComboboxProps) {
  const [open, setOpen] = useState(false);
  const selectedOption = options.find((option) => option.value === value);
  const displayLabel = selectedOption?.label || selectedLabel?.trim();

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          disabled={disabled || loading}
          aria-invalid={invalid}
          className={cn(
            "h-10 w-full justify-between font-normal aria-[invalid=true]:border-destructive aria-[invalid=true]:ring-1 aria-[invalid=true]:ring-destructive/20",
            !displayLabel && "text-muted-foreground",
          )}
        >
          <span className="truncate">
            {loading && !displayLabel ? loadingLabel : displayLabel || placeholder}
          </span>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
        <Command>
          <CommandInput placeholder={searchPlaceholder} />
          <CommandList className="max-h-64">
            <CommandEmpty>{emptyMessage}</CommandEmpty>
            {options.map((option) => (
              <CommandItem
                key={option.value}
                value={option.searchValue || option.label}
                onSelect={() => {
                  onChange(option.value);
                  setOpen(false);
                }}
              >
                <Check className={cn("mr-2 h-4 w-4", value === option.value ? "opacity-100" : "opacity-0")} />
                <span className="truncate">{option.label}</span>
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

export function ContactInfoSection(props: ContactInfoSectionProps) {
  const stateOptions = props.indiaStates.map((state) => ({
    label: state.state_name,
    searchValue: `${state.state_name} ${state.state_code}`,
    value: String(state.id),
  }));
  const cityOptions = props.indiaCities.map((city) => ({
    label: city.city_name,
    value: String(city.id),
  }));

  return (
    <div className="space-y-4">
      <h3 className="border-b pb-2 text-sm font-medium text-muted-foreground">Contact Information</h3>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 [&>*]:min-w-0">
        <FormField
          control={props.form.control}
          name="phone"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Phone <span className="text-destructive">*</span></FormLabel>
              <FormControl>
                <Input
                  placeholder="9876543210"
                  inputMode="numeric"
                  maxLength={10}
                  {...field}
                  onChange={(event) => field.onChange(event.target.value.replace(/\D/g, "").slice(0, 10))}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={props.form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl>
                <Input placeholder="email@example.com" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={props.form.control}
          name="state"
          render={({ fieldState }) => (
            <FormItem>
              <FormLabel>State <span className="text-destructive">*</span></FormLabel>
              <FormControl>
                <LocationCombobox
                  emptyMessage="No state found."
                  loading={props.statesLoading}
                  loadingLabel="Loading states..."
                  invalid={Boolean(fieldState.error)}
                  onChange={props.handleStateChange}
                  options={stateOptions}
                  placeholder="Select state"
                  searchPlaceholder="Search state..."
                  selectedLabel={props.selectedStateName}
                  value={props.selectedStateId}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={props.form.control}
          name="city"
          render={({ fieldState }) => (
            <FormItem>
              <FormLabel>City <span className="text-destructive">*</span></FormLabel>
              <FormControl>
                <LocationCombobox
                  disabled={!props.selectedStateId}
                  emptyMessage={props.selectedStateId ? "No city found." : "Select a state first."}
                  loading={props.citiesLoading}
                  loadingLabel="Loading cities..."
                  invalid={Boolean(fieldState.error)}
                  onChange={props.handleCityChange}
                  options={cityOptions}
                  placeholder={props.selectedStateId ? "Select city" : "Select state first"}
                  searchPlaceholder="Search city..."
                  selectedLabel={props.selectedCityName}
                  value={String(props.selectedCityId)}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={props.form.control}
          name="address"
          render={({ field }) => (
            <FormItem className="col-span-1 sm:col-span-2 lg:col-span-3">
              <FormLabel>Address</FormLabel>
              <FormControl>
                <Textarea rows={3} placeholder="Enter address" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>
    </div>
  );
}
