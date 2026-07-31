import { FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import type { UseFormReturn } from "react-hook-form";

import type { PatientFormValues } from "@/components/patients/add-patient/schema";

export function EmergencyContactSection({
  form,
}: {
  form: UseFormReturn<PatientFormValues>;
}) {
  return (
    <div className="space-y-4">
      <h3 className="border-b pb-2 text-sm font-medium text-muted-foreground">Emergency Contact</h3>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 [&>*]:min-w-0">
        {[
          ["emergencyContactName", "Contact Name", "Enter emergency contact name"],
          ["emergencyRelation", "Relation", "Enter relation"],
          ["emergencyContact", "Phone", "9876543210"],
        ].map(([name, label, placeholder]) => (
          <FormField
            key={name}
            control={form.control}
            name={name as keyof PatientFormValues}
            render={({ field }) => (
              <FormItem>
                <FormLabel>{label}</FormLabel>
                <FormControl>
                  <Input
                    placeholder={placeholder}
                    {...field}
                    type={name === "emergencyContact" ? "tel" : "text"}
                    {...(name === "emergencyContact"
                      ? {
                          inputMode: "numeric" as const,
                          maxLength: 10,
                          onChange: (event: React.ChangeEvent<HTMLInputElement>) =>
                            field.onChange(event.target.value.replace(/\D/g, "").slice(0, 10)),
                        }
                      : {})}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        ))}
      </div>
    </div>
  );
}
