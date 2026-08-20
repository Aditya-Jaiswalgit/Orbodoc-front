import type { NavGroup, NavItem } from "@/features/navigation/roleNavigation";
import { SidebarNav } from "@/components/Sidebar/SidebarNav";
import type { RoleMenuSection } from "@/utils/roleMenuMapper";

type SidebarSectionsProps = {
  collapsed?: boolean;
  expandedGroups: string[];
  isActive: (href: string) => boolean;
  isGroupActive: (items: NavItem[]) => boolean;
  onNavClick: () => void;
  sections: RoleMenuSection[];
  toggleGroup: (label: string) => void;
};

export function SidebarSections({
  collapsed = false,
  expandedGroups,
  isActive,
  isGroupActive,
  onNavClick,
  sections,
  toggleGroup,
}: SidebarSectionsProps) {
  return (
    <div className="sidebar-sections space-y-3 py-3 pl-3 pr-5">
      {sections.map((section) => (
        <section key={section.id} aria-label={`${section.label} navigation`}>
          {!collapsed ? (
            <h2 className="px-3 pb-2 text-[11px] font-bold uppercase tracking-[0.2em] text-sidebar-foreground/50">
              {section.label}
            </h2>
          ) : null}
          <SidebarNav
            collapsed={collapsed}
            expandedGroups={expandedGroups}
            items={section.items as Array<NavItem | NavGroup>}
            isActive={isActive}
            isGroupActive={isGroupActive}
            onNavClick={onNavClick}
            toggleGroup={toggleGroup}
          />
        </section>
      ))}
    </div>
  );
}
