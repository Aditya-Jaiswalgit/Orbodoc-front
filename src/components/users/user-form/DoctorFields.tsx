import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type DoctorFieldsProps = {
  control: any;
};

export function DoctorFields({ control }: DoctorFieldsProps) {
  return (
    <div className="space-y-4">
      <h3 className="font-semibold text-foreground">Doctor Information</h3>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField
          control={control}
          name="specialization"
          render={({ field }: any) => (
            <FormItem>
              <FormLabel>Specialization</FormLabel>
              <Select onValueChange={field.onChange} value={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select specialization" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {[
                    ["general", "General Medicine"],
                    ["cardiology", "Cardiology"],
                    ["dermatology", "Dermatology"],
                    ["neurology", "Neurology"],
                    ["orthopedics", "Orthopedics"],
                    ["pediatrics", "Pediatrics"],
                    ["psychiatry", "Psychiatry"],
                    ["gynecology", "Gynecology"],
                  ].map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={control}
          name="qualification"
          render={({ field }: any) => (
            <FormItem>
              <FormLabel>Qualification</FormLabel>
              <FormControl>
                <Input placeholder="e.g., MBBS, MD" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={control}
          name="consultation_fee"
          render={({ field }: any) => (
            <FormItem>
              <FormLabel>Consultation Fee</FormLabel>
              <FormControl>
                <Input type="number" placeholder="e.g., 500" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>
    </div>
  );
}
