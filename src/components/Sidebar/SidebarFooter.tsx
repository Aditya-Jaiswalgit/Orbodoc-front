import { KeyRound, LogOut, User } from "lucide-react";
import { Link } from "react-router-dom";

type SidebarFooterProps = {
  canChangePassword: boolean;
  canViewProfile: boolean;
  collapsed?: boolean;
  normalizedRole: string;
  onLogout: () => Promise<void>;
  onNavClick: () => void;
};

export function SidebarFooter({
  canChangePassword,
  canViewProfile,
  collapsed = false,
  normalizedRole,
  onLogout,
  onNavClick,
}: SidebarFooterProps) {
  return (
    <div className={collapsed ? "sidebar-footer space-y-0.5 border-t border-sidebar-border p-3" : "sidebar-footer space-y-0.5 border-t border-sidebar-border py-3 pl-3 pr-5"}>
      {normalizedRole !== "super_admin" && canViewProfile ? (
        <Link
          to="/profile"
          onClick={onNavClick}
          className={`sidebar-item ${collapsed ? "justify-center px-2" : ""}`}
          title={collapsed ? "My Profile" : undefined}
        >
          <span className="sidebar-nav-icon"><User className="h-5 w-5 flex-shrink-0" /></span>
          {!collapsed ? <span>My Profile</span> : null}
        </Link>
      ) : null}
      {normalizedRole !== "super_admin" && canChangePassword ? (
        <Link
          to="/profile/password"
          onClick={onNavClick}
          className={`sidebar-item ${collapsed ? "justify-center px-2" : ""}`}
          title={collapsed ? "Change Password" : undefined}
        >
          <span className="sidebar-nav-icon"><KeyRound className="h-5 w-5 flex-shrink-0" /></span>
          {!collapsed ? <span>Change Password</span> : null}
        </Link>
      ) : null}
      <button
        type="button"
        onClick={() => void onLogout()}
        className={`sidebar-item w-full text-left hover:text-destructive ${collapsed ? "justify-center px-2" : ""}`}
        title={collapsed ? "Logout" : undefined}
      >
        <span className="sidebar-nav-icon"><LogOut className="h-5 w-5 flex-shrink-0" /></span>
        {!collapsed ? <span>Logout</span> : null}
      </button>
    </div>
  );
}
