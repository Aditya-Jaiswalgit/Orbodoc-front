import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { UserRole } from "@/types/clinic";
import {
  UserPlus,
  Calendar,
  Pill,
  TestTube,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface QuickAction {
  label: string;
  href: string;
  icon: React.ElementType;
  color: string;
}

const roleQuickActions: Record<UserRole, QuickAction[]> = {
  super_admin: [
    { label: "Clinic Management", href: "/clinics", icon: UserPlus, color: "bg-success/10 text-success" },
  ],
  clinic_admin: [
    {
      label: "Add Doctor",
      href: "/doctors",
      icon: UserPlus,
      color: "bg-primary/10 text-primary",
    },
    { label: "Manage Labs", href: "/lab/tests", icon: TestTube, color: "bg-warning/10 text-warning" },
  ],
  doctor: [
    {
      label: "View Schedule",
      href: "/appointments",
      icon: Calendar,
      color: "bg-warning/10 text-warning",
    },
  ],
  receptionist: [
    {
      label: "Register Patient",
      href: "/patients",
      icon: UserPlus,
      color: "bg-primary/10 text-primary",
    },
    {
      label: "Book Appointment",
      href: "/appointments",
      icon: Calendar,
      color: "bg-success/10 text-success",
    },
    { label: "Open Medicines", href: "/medicines", icon: Pill, color: "bg-warning/10 text-warning" },
  ],
  pharmacist: [
    {
      label: "Manage Medicines",
      href: "/medicines",
      icon: Pill,
      color: "bg-primary/10 text-primary",
    },
  ],
  lab_technician: [
    {
      label: "New Test",
      href: "/lab/tests",
      icon: TestTube,
      color: "bg-primary/10 text-primary",
    },
    { label: "Open Lab Tests", href: "/lab/tests", icon: TestTube, color: "bg-success/10 text-success" },
  ],
  accountant: [
    { label: "Open Medicines", href: "/medicines", icon: Pill, color: "bg-primary/10 text-primary" },
    { label: "Manage Labs", href: "/lab/tests", icon: TestTube, color: "bg-success/10 text-success" },
  ],
  patient: [
    {
      label: "Book Appointment",
      href: "/appointments",
      icon: Calendar,
      color: "bg-primary/10 text-primary",
    },
    { label: "My Records", href: "/dashboard", icon: Pill, color: "bg-success/10 text-success" },
  ],
};

export function QuickActions() {
  const { role } = useAuth();

  if (!role) return null;

  const actions = roleQuickActions[role];

  return (
    <div className="card-elevated p-6">
      <h3 className="text-lg font-semibold text-foreground mb-4">
        Quick Actions
      </h3>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {actions.map((action) => {
          const Icon = action.icon;
          return (
            <Link
              key={action.href}
              to={action.href}
              className="flex flex-col items-center gap-2 p-4 rounded-xl bg-secondary/50 hover:bg-secondary transition-colors duration-200 group"
            >
              <div
                className={cn(
                  "w-12 h-12 rounded-xl flex items-center justify-center transition-transform group-hover:scale-110",
                  action.color,
                )}
              >
                <Icon className="w-6 h-6" />
              </div>
              <span className="text-sm font-medium text-foreground text-center">
                {action.label}
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
