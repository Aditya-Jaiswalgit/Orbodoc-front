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

type BasicUserFieldsProps = {
  control: any;
  showStatus?: boolean;
};

export function BasicUserFields({ control, showStatus = true }: BasicUserFieldsProps) {
  return (
    <div className="space-y-4">
      <h3 className="font-semibold text-foreground">Basic Information</h3>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {[
          ["full_name", "Full Name *", "Enter full name", "text"],
          ["email", "Email Address *", "email@example.com", "email"],
          ["phone", "Phone Number *", "+1 234 567 8900", "tel"],
        ].map(([name, label, placeholder, type]) => (
          <FormField
            key={name}
            control={control}
            name={name}
            render={({ field }: any) => (
              <FormItem>
                <FormLabel>{label}</FormLabel>
                <FormControl>
                  <Input type={type} placeholder={placeholder} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        ))}

        {showStatus ? (
          <FormField
            control={control}
            name="status"
            render={({ field }: any) => (
              <FormItem>
                <FormLabel>Status</FormLabel>
                <Select onValueChange={field.onChange} value={field.value} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="Active">Active</SelectItem>
                    <SelectItem value="Inactive">Inactive</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        ) : null}
      </div>
    </div>
  );
}
