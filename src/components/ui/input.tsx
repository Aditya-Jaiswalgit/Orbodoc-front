import * as React from "react";

import { cn } from "@/lib/utils";
import { normalizePhoneInput } from "@/utils/phoneValidation";

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  (
    {
      className,
      id,
      inputMode,
      maxLength,
      name,
      onChange,
      pattern,
      type,
      ...props
    },
    ref,
  ) => {
    const fieldIdentity = `${id || ""} ${name || ""}`.toLowerCase();
    const compactFieldIdentity = fieldIdentity.replace(/[^a-z0-9]/g, "");
    const isContactTextField =
      /(?:emergency)?contactname/.test(compactFieldIdentity) ||
      /(?:emergency)?contactrelation/.test(compactFieldIdentity);
    const isPhoneField =
      type === "tel" ||
      (!isContactTextField &&
        /(phone|mobile|contact.?number|emergency.?contact|whatsapp)/.test(
          fieldIdentity,
        ));

    const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
      if (isPhoneField) {
        event.currentTarget.value = normalizePhoneInput(
          event.currentTarget.value,
        );
      }
      onChange?.(event);
    };

    return (
      <input
        id={id}
        name={name}
        type={isPhoneField ? "tel" : type}
        inputMode={isPhoneField ? "numeric" : inputMode}
        maxLength={isPhoneField ? 10 : maxLength}
        pattern={isPhoneField ? undefined : pattern}
        onChange={handleChange}
        className={cn(
          "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 aria-[invalid=true]:border-destructive aria-[invalid=true]:ring-1 aria-[invalid=true]:ring-destructive/20 aria-[invalid=true]:focus-visible:ring-destructive/25 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
          className,
        )}
        ref={ref}
        {...props}
      />
    );
  },
);
Input.displayName = "Input";

export { Input };
