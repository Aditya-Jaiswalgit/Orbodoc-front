import { ChevronDown, ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";

import { cn } from "@/lib/utils";
import {
  isNavGroup,
  type NavGroup,
  type NavItem,
} from "@/features/navigation/roleNavigation";

type SidebarNavProps = {
  expandedGroups: string[];
  items: Array<NavItem | NavGroup>;
  isActive: (href: string) => boolean;
  isGroupActive: (items: NavItem[]) => boolean;
  onNavClick: () => void;
  toggleGroup: (label: string) => void;
};

function SidebarNavItem({
  item,
  isActive,
  onNavClick,
}: {
  item: NavItem;
  isActive: (href: string) => boolean;
  onNavClick: () => void;
}) {
  const Icon = item.icon;
  const active = isActive(item.href);
  return (
    <Link
      to={item.href}
      onClick={onNavClick}
      className={cn("sidebar-item", active && "sidebar-item-active")}
    >
      <Icon className="h-5 w-5 flex-shrink-0" />
      <span className="truncate">{item.label}</span>
    </Link>
  );
}

function SidebarNavGroup({
  expandedGroups,
  group,
  isActive,
  isGroupActive,
  onNavClick,
  toggleGroup,
}: {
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
        onClick={() => toggleGroup(group.label)}
        className={cn(
          "sidebar-item w-full justify-between",
          groupActive && "text-sidebar-primary",
        )}
      >
        <div className="flex min-w-0 items-center gap-3">
          <Icon className="h-5 w-5 flex-shrink-0" />
          <span className="truncate">{group.label}</span>
        </div>
        {expanded ? (
          <ChevronDown className="h-4 w-4 flex-shrink-0" />
        ) : (
          <ChevronRight className="h-4 w-4 flex-shrink-0" />
        )}
      </button>

      {expanded ? (
        <div className="ml-4 mt-1 space-y-0.5 border-l border-sidebar-border pl-3">
          {group.items.map((item) => {
            const ItemIcon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                to={item.href}
                onClick={onNavClick}
                className={cn(
                  "sidebar-item py-2 text-sm",
                  active && "sidebar-item-active",
                )}
              >
                <ItemIcon className="h-4 w-4 flex-shrink-0" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

export function SidebarNav(props: SidebarNavProps) {
  return (
    <nav className="space-y-0.5 p-3 lg:p-4">
      {props.items.map((item) =>
        isNavGroup(item) ? (
          <SidebarNavGroup
            key={item.label}
            expandedGroups={props.expandedGroups}
            group={item}
            isActive={props.isActive}
            isGroupActive={props.isGroupActive}
            onNavClick={props.onNavClick}
            toggleGroup={props.toggleGroup}
          />
        ) : (
          <SidebarNavItem
            key={item.href}
            item={item}
            isActive={props.isActive}
            onNavClick={props.onNavClick}
          />
        ),
      )}
    </nav>
  );
}
