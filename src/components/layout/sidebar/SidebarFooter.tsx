import { KeyRound, LogOut, User } from "lucide-react";
import { Link } from "react-router-dom";

type SidebarFooterProps = {
  canChangePassword: boolean;
  canViewProfile: boolean;
  normalizedRole: string;
  onLogout: () => Promise<void>;
  onNavClick: () => void;
  userNameJumpPath: string;
};

export function SidebarFooter({
  canChangePassword,
  canViewProfile,
  normalizedRole,
  onLogout,
  onNavClick,
}: SidebarFooterProps) {
  return (
    <div className="space-y-1 border-t border-sidebar-border p-4">
      {normalizedRole !== "super_admin" && canViewProfile ? (
        <Link to="/profile" onClick={onNavClick} className="sidebar-item">
          <User className="h-5 w-5 flex-shrink-0" />
          <span>My Profile</span>
        </Link>
      ) : null}
      {normalizedRole !== "super_admin" && canChangePassword ? (
        <Link to="/profile/password" onClick={onNavClick} className="sidebar-item">
          <KeyRound className="h-5 w-5 flex-shrink-0" />
          <span>Change Password</span>
        </Link>
      ) : null}
      <button
        onClick={() => void onLogout()}
        className="sidebar-item w-full text-left hover:text-destructive"
      >
        <LogOut className="h-5 w-5 flex-shrink-0" />
        <span>Logout</span>
      </button>
    </div>
  );
}
