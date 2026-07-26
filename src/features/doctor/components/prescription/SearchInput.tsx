import { X } from "lucide-react";

import { Input } from "@/components/ui/input";

type SearchInputProps = {
  onChange: (value: string) => void;
  placeholder: string;
  value: string;
};

export function SearchInput({ onChange, placeholder, value }: SearchInputProps) {
  return (
    <div className="relative">
      <Input
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={value ? "pr-10" : ""}
      />
      {value && (
        <button
          type="button"
          aria-label="Clear search"
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
          onClick={() => onChange("")}
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
