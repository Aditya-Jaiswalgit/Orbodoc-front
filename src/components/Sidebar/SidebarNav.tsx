import { ChevronDown, ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";
import {
  isNavGroup,
  type NavGroup,
  type NavItem,
} from "@/features/navigation/roleNavigation";

type SidebarNavProps = {
  collapsed?: boolean;
  expandedGroups: string[];
  isActive: (href: string) => boolean;
  isGroupActive: (items: NavItem[]) => boolean;
  items: Array<NavItem | NavGroup>;
  onNavClick: () => void;
  toggleGroup: (label: string) => void;
};

function SidebarNavItem({
  collapsed,
  isActive,
  item,
  onNavClick,
}: {
  collapsed?: boolean;
  isActive: (href: string) => boolean;
  item: NavItem;
  onNavClick: () => void;
}) {
  const Icon = item.icon;
  const active = isActive(item.href);

  return (
    <Link
      to={item.href}
      onClick={onNavClick}
      className={cn(
        "sidebar-item",
        collapsed && "justify-center px-2",
        active && "sidebar-item-active",
      )}
      title={collapsed ? item.label : undefined}
    >
      <span className="sidebar-nav-icon"><Icon className="h-5 w-5 flex-shrink-0" /></span>
      {!collapsed ? <span className="truncate">{item.label}</span> : null}
    </Link>
  );
}

function SidebarNavGroupItem({
  collapsed,
  expandedGroups,
  group,
  isActive,
  isGroupActive,
  onNavClick,
  toggleGroup,
}: {
  collapsed?: boolean;
  expandedGroups: string[];
  group: NavGroup;
  isActive: (href: string) => boolean;
  isGroupActive: (items: NavItem[]) => boolean;
  onNavClick: () => void;
  toggleGroup: (label: string) => void;
}) {
  const Icon = group.icon;
  const expanded =
    expandedGroups.includes(group.label) || isGroupActive(group.items);
  const groupActive = isGroupActive(group.items);

  return (
    <div>
      <button
        type="button"
        onClick={() => toggleGroup(group.label)}
        aria-expanded={expanded}
        aria-label={`${group.label} menu`}
        className={cn(
          "sidebar-item w-full justify-between",
          collapsed && "justify-center px-2",
          groupActive && "sidebar-group-active",
        )}
        title={collapsed ? group.label : undefined}
      >
        <div className="flex min-w-0 items-center gap-3">
          <span className="sidebar-nav-icon"><Icon className="h-5 w-5 flex-shrink-0" /></span>
          {!collapsed ? (
            <span className="min-w-0 whitespace-normal break-words text-left leading-tight">
              {group.label}
            </span>
          ) : null}
        </div>
        {!collapsed ? (
          expanded ? (
            <ChevronDown className="h-4 w-4 flex-shrink-0" />
          ) : (
            <ChevronRight className="h-4 w-4 flex-shrink-0" />
          )
        ) : null}
      </button>

      {expanded && !collapsed ? (
        <div className="ml-5 mt-1 space-y-0.5 border-l border-sidebar-border pl-3">
          {group.items.map((item) => {
            const IconChild = item.icon;
            const active = isActive(item.href);

            return (
              <Link
                key={`${item.href}-${item.label}`}
                to={item.href}
                onClick={onNavClick}
                className={cn(
                  "sidebar-item py-2 text-sm",
                  active && "sidebar-item-active",
                )}
              >
                <span className="sidebar-nav-icon sidebar-nav-icon--small"><IconChild className="h-4 w-4 flex-shrink-0" /></span>
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

export function SidebarNav({
  collapsed = false,
  expandedGroups,
  isActive,
  isGroupActive,
  items,
  onNavClick,
  toggleGroup,
}: SidebarNavProps) {
  return (
    <nav className="space-y-0.5">
      {items.map((item) =>
        isNavGroup(item) ? (
          <SidebarNavGroupItem
            key={item.label}
            collapsed={collapsed}
            expandedGroups={expandedGroups}
            group={item}
            isActive={isActive}
            isGroupActive={isGroupActive}
            onNavClick={onNavClick}
            toggleGroup={toggleGroup}
          />
        ) : (
          <SidebarNavItem
            key={`${item.href}-${item.label}`}
            collapsed={collapsed}
            item={item}
            isActive={isActive}
            onNavClick={onNavClick}
          />
        ),
      )}
    </nav>
  );
}
