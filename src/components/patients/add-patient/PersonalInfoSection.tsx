import { useState } from "react";
import { differenceInYears, format } from "date-fns";
import { CalendarIcon, User } from "lucide-react";
import type { UseFormReturn } from "react-hook-form";

import { Calendar } from "@/components/ui/calendar";
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import type { PatientFormValues } from "@/components/patients/add-patient/schema";
import { bloodGroups } from "@/data/mockPatientData";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type PersonalInfoSectionProps = {
  dobInput: string;
  form: UseFormReturn<PatientFormValues>;
  setDobInput: (value: string) => void;
};

export function PersonalInfoSection({ dobInput, form, setDobInput }: PersonalInfoSectionProps) {
  const [dobCalendarOpen, setDobCalendarOpen] = useState(false);
  const dateOfBirth = form.watch("dateOfBirth");
  const age = dateOfBirth ? differenceInYears(new Date(), dateOfBirth) : null;

  return (
    <div className="space-y-4">
      <h3 className="flex items-center gap-2 border-b pb-2 text-sm font-medium text-muted-foreground">
        <User className="h-4 w-4" />
        Personal Information
      </h3>
      <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2 lg:grid-cols-3 [&>*]:min-w-0">
        <FormField
          control={form.control}
          name="firstName"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Name <span className="text-destructive">*</span></FormLabel>
              <FormControl>
                <Input placeholder="Enter patient name" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="dateOfBirth"
          render={({ field, fieldState }) => (
            <FormItem>
              <FormLabel>Date of Birth <span className="text-destructive">*</span></FormLabel>
              <Popover open={dobCalendarOpen} onOpenChange={setDobCalendarOpen}>
                <PopoverTrigger asChild>
                  <FormControl>
                    <div className="relative">
                      <Input
                        type="text"
                        placeholder="DD/MM/YYYY"
                        value={dobInput}
                        aria-invalid={Boolean(fieldState.error)}
                        onChange={(event) => {
                          const value = event.target.value;
                          setDobInput(value);
                          field.onChange(undefined);
                          const match = value.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
                          if (!match) return;
                          const [, day, month, year] = match;
                          const parsedDate = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
                          const isExactDate =
                            parsedDate.getFullYear() === parseInt(year) &&
                            parsedDate.getMonth() === parseInt(month) - 1 &&
                            parsedDate.getDate() === parseInt(day);
                          if (isExactDate && parsedDate <= new Date() && parsedDate >= new Date("1900-01-01")) {
                            field.onChange(parsedDate);
                          }
                        }}
                        className="pr-10"
                      />
                      <CalendarIcon className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 opacity-50" />
                    </div>
                  </FormControl>
                </PopoverTrigger>
                <PopoverContent
                  align="start"
                  className="w-[20rem] max-w-[calc(100vw-2rem)] rounded-xl p-0"
                  collisionPadding={12}
                  sideOffset={6}
                >
                  <Calendar
                    mode="single"
                    selected={field.value}
                    onSelect={(date) => {
                      field.onChange(date);
                      if (date) setDobInput(format(date, "dd/MM/yyyy"));
                      if (date) setDobCalendarOpen(false);
                    }}
                    captionLayout="dropdown"
                    fromYear={1900}
                    toYear={new Date().getFullYear()}
                    defaultMonth={field.value ?? new Date(2000, 0, 1)}
                    disabled={(date) => date > new Date() || date < new Date("1900-01-01")}
                    classNames={{
                      caption_dropdowns: "flex w-full items-center justify-center gap-3 px-2",
                      caption_label: "sr-only",
                      cell: "relative h-9 w-9 p-0 text-center text-sm focus-within:relative focus-within:z-20 [&:has([aria-selected])]:rounded-md",
                      day: "h-9 w-9 p-0 font-normal aria-selected:opacity-100",
                      dropdown: "h-10 rounded-lg border border-input bg-background px-3 text-sm leading-none outline-none focus:ring-2 focus:ring-primary/30",
                      dropdown_month: "min-w-[8.5rem]",
                      dropdown_year: "min-w-[6rem]",
                      head_cell: "w-9 rounded-md text-[0.8rem] font-normal text-muted-foreground",
                      month: "w-full space-y-4",
                      row: "mt-2 flex w-full justify-between",
                      table: "w-full border-collapse",
                    }}
                    initialFocus
                    numberOfMonths={1}
                    className="pointer-events-auto w-full p-4"
                  />
                </PopoverContent>
              </Popover>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormItem>
          <FormLabel>Age</FormLabel>
          <FormControl>
            <Input value={age !== null ? `${age} years` : "-"} disabled className="bg-muted" />
          </FormControl>
        </FormItem>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 [&>*]:min-w-0">
        <FormField
          control={form.control}
          name="gender"
          render={({ field }) => (
            <FormItem className="space-y-2 lg:col-span-2">
              <FormLabel>Gender <span className="text-destructive">*</span></FormLabel>
              <FormControl>
                <RadioGroup onValueChange={field.onChange} value={field.value} className="flex min-h-10 flex-wrap items-center gap-3 rounded-md border border-transparent px-1 aria-[invalid=true]:border-destructive aria-[invalid=true]:bg-destructive/5">
                  {["Male", "Female", "Other"].map((gender) => (
                    <div key={gender} className="flex items-center space-x-2">
                      <RadioGroupItem value={gender} id={gender.toLowerCase()} />
                      <label htmlFor={gender.toLowerCase()} className="cursor-pointer text-sm">
                        {gender}
                      </label>
                    </div>
                  ))}
                </RadioGroup>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="bloodGroup"
          render={({ field }) => (
            <FormItem className="min-w-0">
              <FormLabel>Blood Group</FormLabel>
              <Select onValueChange={field.onChange} value={field.value}>
                <FormControl>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select blood group" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {bloodGroups.map((group) => (
                    <SelectItem key={group} value={group}>
                      {group}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>
    </div>
  );
}
