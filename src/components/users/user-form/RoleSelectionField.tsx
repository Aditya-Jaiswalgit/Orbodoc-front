import { FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { cn } from "@/lib/utils";
import { roleConfig } from "@/components/users/user-form/constants";

type RoleSelectionFieldProps = {
  control: any;
  selectedRole: keyof typeof roleConfig;
};

export function RoleSelectionField({ control, selectedRole }: RoleSelectionFieldProps) {
  return (
    <FormField
      control={control}
      name="role"
      render={({ field }) => (
        <FormItem>
          <FormLabel className="text-base font-semibold">Select Role</FormLabel>
          <FormDescription>
            Choose the role that defines the user's permissions and access
          </FormDescription>
          <FormControl>
            <RadioGroup
              onValueChange={field.onChange}
              value={field.value}
              className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-2 lg:grid-cols-4"
            >
              {Object.entries(roleConfig)
                .filter(([role]) => role !== "patient")
                .map(([role, config]) => {
                  const Icon = config.icon;
                  const isSelected = field.value === role;
                  return (
                    <Label
                      key={role}
                      htmlFor={role}
                      className={cn(
                        "flex cursor-pointer flex-col items-center gap-2 rounded-lg border-2 p-3 transition-all",
                        isSelected
                          ? `${config.color} border-current`
                          : "border-border hover:border-muted-foreground/50",
                      )}
                    >
                      <RadioGroupItem value={role} id={role} className="sr-only" />
                      <Icon className={cn("h-6 w-6", isSelected ? "text-current" : "text-muted-foreground")} />
                      <span className={cn("text-center text-xs font-medium", isSelected ? "text-current" : "text-muted-foreground")}>
                        {config.label}
                      </span>
                    </Label>
                  );
                })}
            </RadioGroup>
          </FormControl>
          <p className="mt-2 text-sm text-muted-foreground">{roleConfig[selectedRole].description}</p>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}
