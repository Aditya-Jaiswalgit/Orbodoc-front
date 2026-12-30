import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { ScrollArea } from "@/components/ui/scroll-area";
import { SidebarBrand } from "@/components/Sidebar/SidebarBrand";
import { SidebarDrawer } from "@/components/Sidebar/SidebarDrawer";
import { SidebarFooter } from "@/components/Sidebar/SidebarFooter";
import { SidebarSections } from "@/components/Sidebar/SidebarSections";
import { useClinicBranding } from "@/components/layout/sidebar/useClinicBranding";
import { useSidebarNavigation } from "@/components/layout/sidebar/useSidebarNavigation";
import { useAuth } from "@/contexts/AuthContext";
import { usePermissionContext } from "@/features/permissions/PermissionContext";
import { useSidebarToggle } from "@/hooks/useSidebarToggle";
import { getFacilityLabels } from "@/utils/facilityHelper";

function SidebarContent({
  clinicLogoPreviewUrl,
  clinicName,
  displayTitle,
  entityType,
  expandedGroups,
  isActive,
  isGroupActive,
  menuSections,
  normalizedRole,
  onClose,
  onLogout,
  onLogoError,
  onNavClick,
  onToggle,
  sidebarExpanded,
  toggleGroup,
}: ReturnType<typeof useSidebarNavigation> & {
  clinicLogoPreviewUrl: string;
  clinicName: string;
  displayTitle: string;
  entityType?: string | null;
  onClose: () => void;
  onLogout: () => void;
  onLogoError: () => void;
  onNavClick: () => void;
  onToggle?: () => void;
  sidebarExpanded?: boolean;
}) {
  return (
    <>
      <SidebarBrand
        clinicLogoPreviewUrl={clinicLogoPreviewUrl}
        clinicName={clinicName}
        displayTitle={displayTitle}
        entityType={entityType}
        normalizedRole={normalizedRole}
        onClose={onClose}
        onLogoError={onLogoError}
        onToggle={onToggle}
        sidebarExpanded={sidebarExpanded}
      />

      <ScrollArea className="min-h-0 flex-1">
        <div className="min-h-full">
          <SidebarSections
            collapsed={sidebarExpanded === false}
            expandedGroups={expandedGroups}
            sections={menuSections}
            isActive={isActive}
            isGroupActive={isGroupActive}
            onNavClick={onNavClick}
            toggleGroup={toggleGroup}
          />
        </div>
      </ScrollArea>

      <div className="mt-auto shrink-0">
        <SidebarFooter
          canChangePassword={false}
          canViewProfile={false}
          normalizedRole={normalizedRole}
          onLogout={onLogout}
          onNavClick={onNavClick}
          collapsed={sidebarExpanded === false}
        />
      </div>
    </>
  );
}

export function AppSidebar() {
  const { closeSidebar, isSidebarOpen, toggleSidebar } = useSidebarToggle();
  const {
    user,
    role,
    logout,
    activeClinic,
    activeClinicId,
    assignedClinics,
  } = useAuth();
  const permissions = usePermissionContext();
  const navigate = useNavigate();

  const normalizedUser = useMemo(
    () => (user as Record<string, unknown> | null) ?? null,
    [user],
  );

  const activeEntityType = useMemo(() => {
    const selectedClinic =
      activeClinic ??
      assignedClinics.find(
        (clinic) => Number(clinic.id) === Number(activeClinicId),
      ) ??
      (assignedClinics.length === 1 ? assignedClinics[0] : null);

    return (
      selectedClinic?.entity_type ??
      (normalizedUser?.entity_type as string | null | undefined) ??
      (normalizedUser?.clinic_entity_type as string | null | undefined) ??
      null
    );
  }, [activeClinic, activeClinicId, assignedClinics, normalizedUser]);

  const navigation = useSidebarNavigation(role, permissions, activeEntityType);
  const facilityLabels = useMemo(
    () => getFacilityLabels(activeEntityType, navigation.normalizedRole),
    [activeEntityType, navigation.normalizedRole],
  );
  const localizedMenuSections = useMemo(
    () =>
      navigation.menuSections.map((section) => ({
        ...section,
        items: section.items.map((item) =>
          item.label === "Clinic Management"
            ? { ...item, label: facilityLabels.management }
            : item,
        ),
      })),
    [facilityLabels.management, navigation.menuSections],
  );
  const branding = useClinicBranding({
    activeClinic:
      (activeClinic as {
        id?: string | number | null;
        name?: string | null;
        logo_url?: string | null;
        logo?: string | null;
        clinic_logo_url?: string | null;
      } | null) ??
      null,
    activeClinicId,
    normalizedRole: navigation.normalizedRole,
    user: normalizedUser,
  });
  const displayTitle = useMemo(() => {
    if (navigation.normalizedRole === "patient") {
      return String(
        normalizedUser?.full_name ??
          normalizedUser?.name ??
          normalizedUser?.patient_name ??
          "Patient",
      ).trim();
    }
    if (navigation.normalizedRole === "super_admin") {
      return "Facility Management";
    }
    if (navigation.normalizedRole === "doctor") {
      return String(
        normalizedUser?.full_name ??
          normalizedUser?.fullName ??
          normalizedUser?.name ??
          "Doctor",
      ).trim();
    }
    return branding.clinicName;
  }, [branding.clinicName, navigation.normalizedRole, normalizedUser]);
  const sidebarLogo = branding.clinicLogoPreviewUrl;

  const handleNavClick = () => {
    if (window.innerWidth < 1024) {
      closeSidebar();
    }
  };

  const handleLogout = () => {
    logout();
    handleNavClick();
    navigate("/", { replace: true });
  };

  return (
    <>
      <SidebarDrawer
        open={isSidebarOpen}
        onClose={closeSidebar}
        panelId="app-sidebar-drawer"
        ariaLabel={`${navigation.normalizedRole || "app"} navigation sidebar`}
        className="app-modern-sidebar"
      >
        <SidebarContent
          {...navigation}
          clinicLogoPreviewUrl={sidebarLogo}
          clinicName={branding.clinicName}
          menuSections={localizedMenuSections}
          displayTitle={displayTitle}
          entityType={activeEntityType}
          onClose={closeSidebar}
          onLogoError={() => branding.setClinicLogoPreviewUrl("")}
          onLogout={handleLogout}
          onNavClick={handleNavClick}
          sidebarExpanded
        />
      </SidebarDrawer>

      <aside
        className={`app-modern-sidebar dashboard-sidebar fixed left-0 top-0 z-30 hidden h-screen flex-col border-r transition-[width] duration-300 ease-in-out lg:flex ${
          isSidebarOpen
            ? "dashboard-sidebar--expanded w-[280px]"
            : "dashboard-sidebar--collapsed w-[88px]"
        } ${isSidebarOpen ? "" : "app-modern-sidebar--collapsed"}`}
      >
        <SidebarContent
          {...navigation}
          clinicLogoPreviewUrl={sidebarLogo}
          clinicName={branding.clinicName}
          menuSections={localizedMenuSections}
          displayTitle={displayTitle}
          entityType={activeEntityType}
          onClose={closeSidebar}
          onLogoError={() => branding.setClinicLogoPreviewUrl("")}
          onLogout={handleLogout}
          onNavClick={handleNavClick}
          onToggle={toggleSidebar}
          sidebarExpanded={isSidebarOpen}
        />
      </aside>
    </>
  );
}
