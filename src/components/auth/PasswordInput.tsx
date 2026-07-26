import { Eye, EyeOff } from "lucide-react";

export function PasswordInput({
  isVisible,
  onToggle,
  className = "",
  ...props
}: Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> & {
  isVisible: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="relative">
      <input
        {...props}
        type={isVisible ? "text" : "password"}
        className={`${className} pr-12`}
      />
      <button
        type="button"
        onClick={onToggle}
        aria-label={isVisible ? "Hide password" : "Show password"}
        title={isVisible ? "Hide password" : "Show password"}
        className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-[#6b7a8d] transition hover:bg-[#eef6f2] hover:text-[#059669] focus:outline-none focus:ring-2 focus:ring-[#059669]/30"
      >
        {isVisible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}
