import React from "react";
import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Building2,
  Users,
  UserRound,
  CalendarDays,
  FileText,
  FlaskConical,
  Pill,
  ReceiptText,
  Landmark,
  ScrollText,
  Bell,
} from "lucide-react";
import { usePermission } from "@/context/PermissionContext";

const menuItems = [
  { label: "Dashboard", path: "/dashboard", object: "dashboard", icon: LayoutDashboard },
  { label: "Clinics", path: "/clinics", object: "clinics", icon: Building2 },
  { label: "Staff", path: "/staff", object: "staff_users", icon: Users },
  { label: "Patients", path: "/patients", object: "patients", icon: UserRound },
  { label: "Appointments", path: "/appointments", object: "appointments", icon: CalendarDays },
  { label: "Prescriptions", path: "/prescriptions", object: "prescriptions", icon: FileText },
  { label: "Lab Reports", path: "/lab-reports", object: "lab_reports", icon: FlaskConical },
  { label: "Medicines", path: "/medicines", object: "medicines", icon: Pill },
  { label: "Medicine Bills", path: "/medicine-bills", object: "medicine_bills", icon: ReceiptText },
  { label: "Treatment Bills", path: "/treatment-bills", object: "treatment_bills", icon: Landmark },
  { label: "Audit Logs", path: "/audit-logs", object: "audit_logs", icon: ScrollText },
  { label: "Notifications", path: "/notifications", object: "notifications", icon: Bell },
];

function SidebarItem({ item }) {
  const canView = usePermission(item.object, "can_view");
  if (!canView) return null;

  const Icon = item.icon;
  return (
    <NavLink
      to={item.path}
      className={({ isActive }) =>
        `flex items-center gap-2 rounded-md px-3 py-2 text-sm ${
          isActive ? "bg-slate-200 font-semibold" : "hover:bg-slate-100"
        }`
      }
    >
      <Icon size={16} />
      <span>{item.label}</span>
    </NavLink>
  );
}

export default function Sidebar() {
  return (
    <aside className="w-64 border-r border-slate-200 bg-white p-3">
      <nav className="space-y-1">
        {menuItems.map((item) => (
          <SidebarItem key={item.path} item={item} />
        ))}
      </nav>
    </aside>
  );
}

