import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Building2, ChevronDown, FlaskConical, Menu, Sparkles, Stethoscope, UserRound, Video, WalletCards, X } from "lucide-react";
import { navItems } from "@/constants/landing";
import { SidebarDrawer } from "@/components/Sidebar/SidebarDrawer";

type NavTarget = (typeof navItems)[number]["target"];
type NavIconComponent = React.ComponentType<{ className?: string }>;

const navIconClassName = "h-4 w-4 shrink-0";

function HomeTablerIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M5 12l7-7 7 7" />
      <path d="M6 10.5V20h12v-9.5" />
    </svg>
  );
}

function VideoTablerIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <rect x="3" y="6" width="13" height="12" rx="2" />
      <path d="M16 10l5-3v10l-5-3z" />
    </svg>
  );
}

function TestTubeTablerIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M9 3h6" />
      <path d="M10 3v6.4l-4.7 7.9a3 3 0 0 0 2.6 4.6h7.2a3 3 0 0 0 2.6-4.6L13 9.4V3" />
      <path d="M9.2 14h5.6" />
    </svg>
  );
}

function TagTablerIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M20 13.5 13.5 20a2 2 0 0 1-2.8 0L4 13.3V4h9.3L20 10.7a2 2 0 0 1 0 2.8Z" />
      <circle cx="8.5" cy="8.5" r="1.5" />
    </svg>
  );
}

function SparklesTablerIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M12 3l1.9 4.4L18 9.3l-4.1 1.9L12 15l-1.9-3.8L6 9.3l4.1-1.9L12 3Z" />
      <path d="M19 14l.9 2.1L22 17l-2.1.9L19 20l-.9-2.1L16 17l2.1-.9L19 14Z" />
    </svg>
  );
}

function ContactTablerIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3 7 9 6 9-6" />
    </svg>
  );
}

const navIconByTarget: Record<NavTarget, NavIconComponent> = {
  home: HomeTablerIcon,
  "video-consultation": VideoTablerIcon,
  "symptom-search": TestTubeTablerIcon,
  pricing: TagTablerIcon,
  features: SparklesTablerIcon,
  contact: ContactTablerIcon,
};

const serviceNavItems = navItems.filter(
  (item) =>
    item.target === "video-consultation" || item.target === "symptom-search",
);
const standaloneNavItems = navItems.filter(
  (item) =>
    item.target !== "video-consultation" && item.target !== "symptom-search",
);
const isServiceTarget = (target: NavTarget) =>
  target === "video-consultation" || target === "symptom-search";

function LandingMenuPill({
  onScroll,
}: {
  onScroll: (target: string) => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const servicesTriggerRef = useRef<HTMLButtonElement | null>(null);
  const servicesMenuRef = useRef<HTMLDivElement | null>(null);
  const servicesWrapperRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<Partial<Record<NavTarget, HTMLButtonElement | null>>>({});
  const [activeTarget, setActiveTarget] = useState<NavTarget>(navItems[0].target);
  const [hoveredTarget, setHoveredTarget] = useState<NavTarget | null>(null);
  const [servicesOpen, setServicesOpen] = useState(false);
  const [indicator, setIndicator] = useState({ left: 4, width: 72 });
  const manualSelectionRef = useRef<NavTarget | null>(null);
  const manualSelectionReleaseRef = useRef<number | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const openedByHoverRef = useRef(false);
  const servicesMenuId = "landing-desktop-services-menu";
  const servicesTriggerId = "landing-desktop-services-trigger";

  const clearCloseTimer = useCallback(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const scheduleCloseServices = useCallback(() => {
    clearCloseTimer();
    closeTimerRef.current = window.setTimeout(() => {
      setServicesOpen(false);
      setHoveredTarget(null);
      openedByHoverRef.current = false;
      closeTimerRef.current = null;
    }, 180);
  }, [clearCloseTimer]);

  const closeServicesNow = useCallback(() => {
    clearCloseTimer();
    setServicesOpen(false);
    openedByHoverRef.current = false;
  }, [clearCloseTimer]);

  useEffect(() => () => clearCloseTimer(), [clearCloseTimer]);

  useEffect(() => {
    if (!servicesOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (!servicesWrapperRef.current?.contains(event.target as Node)) {
        closeServicesNow();
        setHoveredTarget(null);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeServicesNow();
        setHoveredTarget(null);
        servicesTriggerRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [closeServicesNow, servicesOpen]);

  const handleServicesKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      clearCloseTimer();
      openedByHoverRef.current = false;
      setServicesOpen(true);
      setHoveredTarget("video-consultation");
      window.requestAnimationFrame(() => {
        const buttons = Array.from(
          servicesMenuRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? [],
        );
        if (!buttons.length) return;
        (event.key === "ArrowUp" ? buttons[buttons.length - 1] : buttons[0]).focus();
      });
    }
  };

  const handleMenuItemKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    const buttons = Array.from(
      servicesMenuRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? [],
    );
    if (!buttons.length) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      buttons[(index + 1) % buttons.length].focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      buttons[(index - 1 + buttons.length) % buttons.length].focus();
    } else if (event.key === "Home") {
      event.preventDefault();
      buttons[0].focus();
    } else if (event.key === "End") {
      event.preventDefault();
      buttons[buttons.length - 1].focus();
    } else if (event.key === "Tab") {
      closeServicesNow();
      setHoveredTarget(null);
    }
  };

  const currentTarget = hoveredTarget ?? activeTarget;

  const updateIndicator = useCallback((target: NavTarget) => {
    const container = containerRef.current;
    const item = itemRefs.current[target];
    if (!container || !item) return;

    const containerRect = container.getBoundingClientRect();
    const itemRect = item.getBoundingClientRect();

    setIndicator({
      left: itemRect.left - containerRect.left,
      width: itemRect.width,
    });
  }, []);

  useLayoutEffect(() => {
    updateIndicator(currentTarget);
    // Keep the pill aligned if fonts or layout shift after first paint.
  }, [currentTarget, updateIndicator]);

  useEffect(() => {
    updateIndicator(currentTarget);
    const onResize = () => updateIndicator(currentTarget);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [currentTarget, updateIndicator]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const updateActiveSection = () => {
      if (manualSelectionRef.current) return;

      const sections = navItems
        .map((item) => ({
          target: item.target,
          element: document.getElementById(item.target),
        }))
        .filter(
          (item): item is { target: NavTarget; element: HTMLElement } =>
            Boolean(item.element),
        );

      if (!sections.length) return;

      const headerOffset = 130;
      const probeLine = window.scrollY + headerOffset + window.innerHeight * 0.2;

      let nextTarget = sections[0].target;

      for (const section of sections) {
        const top = section.element.offsetTop;
        if (probeLine >= top) {
          nextTarget = section.target;
        } else {
          break;
        }
      }

      setActiveTarget((current) =>
        current === nextTarget ? current : nextTarget,
      );
    };

    updateActiveSection();
    window.addEventListener("scroll", updateActiveSection, { passive: true });
    window.addEventListener("resize", updateActiveSection);

    return () => {
      window.removeEventListener("scroll", updateActiveSection);
      window.removeEventListener("resize", updateActiveSection);
      if (manualSelectionReleaseRef.current !== null) {
        window.clearTimeout(manualSelectionReleaseRef.current);
      }
    };
  }, []);

  const handleItemClick = (target: NavTarget) => {
    closeServicesNow();
    setActiveTarget(target);
    manualSelectionRef.current = target;

    if (manualSelectionReleaseRef.current !== null) {
      window.clearTimeout(manualSelectionReleaseRef.current);
    }

    manualSelectionReleaseRef.current = window.setTimeout(() => {
      manualSelectionRef.current = null;
      manualSelectionReleaseRef.current = null;
    }, 1200);

    onScroll(target);
  };

  return (
    <nav
      ref={containerRef}
      className="landing-desktop-nav relative hidden rounded-full bg-white p-1 shadow-[0_0_0_1px_rgba(0,0,0,0.06)] xl:flex"
      onMouseEnter={clearCloseTimer}
      onMouseLeave={scheduleCloseServices}
    >
      <div
        aria-hidden="true"
        className="absolute top-1 z-0 h-[calc(100%-8px)] rounded-full bg-[#0f6e56] transition-[left,width] duration-300 ease-in-out"
        style={{
          left: indicator.left,
          width: indicator.width,
          willChange: "left, width",
        }}
      />
      <div className="relative z-10 flex items-center gap-1">
        {standaloneNavItems.slice(0, 1).map((item) => {
          const Icon = navIconByTarget[item.target];
          const isActive = currentTarget === item.target;

          return (
            <button
              key={item.target}
              ref={(node) => {
                itemRefs.current[item.target] = node;
              }}
              type="button"
              onClick={() => handleItemClick(item.target)}
              onMouseEnter={() => {
                closeServicesNow();
                setHoveredTarget(item.target);
              }}
              onFocus={() => setHoveredTarget(item.target)}
              onBlur={() => {
                window.requestAnimationFrame(() => {
                  if (!containerRef.current?.contains(document.activeElement)) {
                    setHoveredTarget(null);
                  }
                });
              }}
              aria-current={activeTarget === item.target ? "page" : undefined}
              className={`group relative z-10 inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold transition-colors duration-300 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f6e56]/30 ${
                isActive ? "text-white" : "text-[#29424b]"
              }`}
            >
              <Icon className={`${navIconClassName} transition-colors duration-300 ease-out ${isActive ? "text-white" : "text-[#5d7480] group-hover:text-white group-focus-visible:text-white"}`} />
              <span className="whitespace-nowrap">{item.label}</span>
            </button>
          );
        })}

        <div
          ref={servicesWrapperRef}
          className="relative"
          onMouseEnter={() => {
            clearCloseTimer();
            if (!servicesOpen) {
              openedByHoverRef.current = true;
              setServicesOpen(true);
            }
            setHoveredTarget("video-consultation");
          }}
          onMouseLeave={scheduleCloseServices}
        >
          <button
            id={servicesTriggerId}
            ref={(node) => {
              servicesTriggerRef.current = node;
              itemRefs.current["video-consultation"] = node;
              itemRefs.current["symptom-search"] = node;
            }}
            type="button"
            onClick={() => {
              clearCloseTimer();
              if (servicesOpen && openedByHoverRef.current) {
                openedByHoverRef.current = false;
                setHoveredTarget("video-consultation");
                return;
              }
              openedByHoverRef.current = false;
              setServicesOpen((open) => !open);
              setHoveredTarget("video-consultation");
            }}
            onKeyDown={handleServicesKeyDown}
            onFocus={() => setHoveredTarget("video-consultation")}
            onBlur={() => {
              window.requestAnimationFrame(() => {
                if (!servicesWrapperRef.current?.contains(document.activeElement)) {
                  closeServicesNow();
                  setHoveredTarget(null);
                }
              });
            }}
            aria-expanded={servicesOpen}
            aria-controls={servicesMenuId}
            aria-haspopup="menu"
            aria-current={isServiceTarget(activeTarget) ? "page" : undefined}
            className={`group relative z-10 inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold transition-colors duration-300 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f6e56]/30 ${
              isServiceTarget(currentTarget) ? "text-white" : "text-[#29424b]"
            }`}
          >
            <Stethoscope
              className={`${navIconClassName} transition-colors duration-300 ease-out ${
                isServiceTarget(currentTarget)
                  ? "text-white"
                  : "text-[#5d7480] group-hover:text-white group-focus-visible:text-white"
              }`}
            />
            <span className="whitespace-nowrap">Services</span>
            <ChevronDown
              className={`h-4 w-4 transition-transform duration-200 motion-reduce:transition-none ${servicesOpen ? "rotate-180" : ""}`}
            />
          </button>

          {servicesOpen ? (
            <div className="absolute left-1/2 top-full z-50 -translate-x-1/2 pt-2.5">
              <div
                id={servicesMenuId}
                ref={servicesMenuRef}
                role="menu"
                aria-labelledby={servicesTriggerId}
                className="w-max min-w-[14rem] max-w-[min(19rem,calc(100vw-2rem))] rounded-2xl border border-[#d7ebe7] bg-white p-2 shadow-[0_20px_55px_-25px_rgba(15,118,110,0.45)] transition-all duration-150 motion-reduce:transition-none"
              >
                {serviceNavItems.map((item, index) => {
                  const Icon = navIconByTarget[item.target];
                  return (
                    <button
                      key={item.target}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        closeServicesNow();
                        setHoveredTarget(null);
                        handleItemClick(item.target);
                      }}
                      onKeyDown={(event) => handleMenuItemKeyDown(event, index)}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-[#29424b] transition hover:bg-[#eef9f7] hover:text-[#0f766e] focus-visible:bg-[#eef9f7] focus-visible:text-[#0f766e] focus-visible:outline-none"
                    >
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#eef9f7] text-[#0f766e]">
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="whitespace-nowrap">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>

        {standaloneNavItems.slice(1).map((item) => {
          const Icon = navIconByTarget[item.target];
          const isActive = currentTarget === item.target;

          return (
            <button
              key={item.target}
              ref={(node) => {
                itemRefs.current[item.target] = node;
              }}
              type="button"
              onClick={() => handleItemClick(item.target)}
              onMouseEnter={() => {
                closeServicesNow();
                setHoveredTarget(item.target);
              }}
              onFocus={() => setHoveredTarget(item.target)}
              aria-current={activeTarget === item.target ? "page" : undefined}
              className={`group relative z-10 inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold transition-colors duration-300 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f6e56]/30 ${
                isActive ? "text-white" : "text-[#29424b]"
              }`}
            >
              <Icon className={`${navIconClassName} transition-colors duration-300 ease-out ${isActive ? "text-white" : "text-[#5d7480] group-hover:text-white group-focus-visible:text-white"}`} />
              <span className="whitespace-nowrap">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

export function LandingHeader({
  isAuthenticated,
  menuOpen,
  joinOpen,
  onCloseMenu,
  onCloseJoin,
  onToggleJoin,
  onToggleMenu,
  onScroll,
  onLogin,
  onDoctorRegister,
  onPatientRegister,
  onLabRegister,
  onHospitalRegister,
  onPlanSelect,
  onPrimaryAction,
}: {
  isAuthenticated: boolean;
  menuOpen: boolean;
  joinOpen: boolean;
  onCloseMenu: () => void;
  onCloseJoin: () => void;
  onToggleJoin: () => void;
  onToggleMenu: () => void;
  onScroll: (target: string) => void;
  onLogin: () => void;
  onDoctorRegister: () => void;
  onPatientRegister: () => void;
  onLabRegister: () => void;
  onHospitalRegister?: () => void;
  onPlanSelect: () => void;
  onPrimaryAction: () => void;
}) {
  const [mobileServicesOpen, setMobileServicesOpen] = useState(false);
  const joinWrapperRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) setMobileServicesOpen(false);
  }, [menuOpen]);

  useEffect(() => {
    if (!joinOpen || menuOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (!joinWrapperRef.current?.contains(event.target as Node)) {
        onCloseJoin();
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCloseJoin();
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [joinOpen, menuOpen, onCloseJoin]);

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-[60] border-b border-[#d7ebe7] bg-white/90 backdrop-blur-xl backdrop-saturate-150">
        <div className="landing-page-gutter landing-header-shell app-wide-container flex items-center justify-between gap-2 py-1 sm:gap-3">
          <button type="button" onClick={() => onScroll("home")} className="border-none bg-transparent p-0">
            <img src="/orbodoc.png" alt="Orbodoc" className="landing-header-logo h-12 w-auto object-contain min-[375px]:h-14 sm:h-16 xl:h-20" />
          </button>
          <LandingMenuPill onScroll={onScroll} />
          <div className="landing-desktop-actions hidden items-center gap-3 xl:flex">
            {!isAuthenticated && (
              <>
                <div ref={joinWrapperRef} className="relative">
                  <button
                    type="button"
                    aria-expanded={joinOpen}
                    onClick={onToggleJoin}
                    className="landing-header-cta group inline-flex items-center justify-center gap-2 rounded-2xl border border-[#cfe3e0] bg-white px-5 py-3 text-sm font-bold text-[#17313a]"
                  >
                    <span className="landing-header-cta-icon relative z-10" aria-hidden="true">
                      <Sparkles className="h-4 w-4" />
                    </span>
                    <span className="relative z-10">Want to Join?</span>
                    <ChevronDown className={`relative z-10 h-4 w-4 transition-transform duration-300 ease-out ${joinOpen ? "rotate-180" : "group-hover:translate-y-[1px] group-hover:rotate-180"}`} />
                    <span aria-hidden="true" className="landing-header-cta-sheen" />
                  </button>
                  {joinOpen ? (
                    <div className="absolute right-0 top-full z-50 pt-2.5">
                    <div className="w-max min-w-[16rem] max-w-[min(20rem,calc(100vw-2rem))] rounded-3xl border border-[#d7ebe7] bg-white p-3 shadow-[0_24px_70px_-30px_rgba(15,118,110,0.45)]">
                      {[
                        ["Buy Plan for Clinic", WalletCards, onPlanSelect],
                        ["Buy Plan for Hospital", Building2, onHospitalRegister || onPlanSelect],
                        ["Register as Doctor", Stethoscope, onDoctorRegister],
                        ["Register as Patient", UserRound, onPatientRegister],
                        ["Register as Lab", FlaskConical, onLabRegister],
                      ].map(([label, Icon, handler]) => {
                        const JoinIcon = Icon as typeof WalletCards;
                        const onClick = handler as () => void;
                        return (
                          <button
                            key={String(label)}
                            type="button"
                            onClick={() => {
                              onCloseJoin();
                              onClick();
                            }}
                            className="flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left text-sm font-semibold text-[#17313a] transition hover:bg-[#eef9f7] hover:text-[#0f766e]"
                          >
                            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-[#eef9f7] text-[#0f766e]">
                              <JoinIcon className="h-4 w-4" />
                            </span>
                            <span>{String(label)}</span>
                          </button>
                        );
                      })}
                    </div>
                    </div>
                  ) : null}
                </div>
                <button type="button" onClick={onLogin} className="landing-header-cta group inline-flex items-center justify-center gap-2 rounded-2xl border border-[#cfe3e0] bg-white px-5 py-3 text-sm font-bold text-[#17313a]">
                  <span className="landing-header-cta-icon relative z-10" aria-hidden="true">
                    <UserRound className="h-4 w-4" />
                  </span>
                  <span className="relative z-10">Login</span>
                  <span aria-hidden="true" className="landing-header-cta-sheen" />
                </button>
              </>
            )}
          </div>
          <button
            type="button"
            onClick={onToggleMenu}
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-controls="landing-mobile-sidebar"
            aria-expanded={menuOpen}
            className="grid h-10 w-10 place-items-center rounded-xl border border-[#d7e8e5] bg-white text-[#17313a] shadow-sm sm:h-11 sm:w-11 xl:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </header>
      <div aria-hidden="true" className="landing-header-spacer h-[57px] min-[375px]:h-[65px] sm:h-[73px] xl:h-[89px]" />

      <SidebarDrawer
        open={menuOpen}
        onClose={onCloseMenu}
        panelId="landing-mobile-sidebar"
        ariaLabel="Website navigation menu"
        className="w-[min(22rem,88vw)] max-w-[88vw] border-r border-[#dce9e7] bg-white"
      >
        <div className="flex items-center justify-between border-b border-[#d8ebe8] bg-[#eef9f7] p-5">
          <img src="/orbodoc.png" alt="Orbodoc" className="h-14 w-auto object-contain" />
          <button
            type="button"
            onClick={onCloseMenu}
            aria-label="Close navigation menu"
            className="grid h-11 w-11 place-items-center rounded-2xl border border-[#d7e8e5] bg-white text-[#17313a] shadow-sm"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex flex-1 flex-col gap-3 overflow-y-auto bg-white p-5">
          {standaloneNavItems.slice(0, 1).map((item) => {
            const ItemIcon = navIconByTarget[item.target];

            return (
              <button
                key={item.target}
                type="button"
                onClick={() => {
                  onCloseMenu();
                  onScroll(item.target);
                }}
                className="landing-sidebar-menu-item"
              >
                <span className="landing-sidebar-menu-icon" aria-hidden="true">
                  <ItemIcon className="h-[18px] w-[18px]" />
                </span>
                <span>{item.label}</span>
              </button>
            );
          })}

          <button
            type="button"
            aria-expanded={mobileServicesOpen}
            aria-controls="landing-services-submenu"
            onClick={() => setMobileServicesOpen((open) => !open)}
            className="landing-sidebar-menu-item group"
          >
            <span className="landing-sidebar-menu-icon" aria-hidden="true">
              <Stethoscope className="h-[18px] w-[18px]" />
            </span>
            <span className="flex-1 text-left">Services</span>
            <ChevronDown
              className={`h-5 w-5 transition-transform ${mobileServicesOpen ? "rotate-180" : ""}`}
            />
          </button>

          {mobileServicesOpen ? (
            <div
              id="landing-services-submenu"
              className="space-y-2 rounded-2xl border border-[#dce9e7] bg-[#f6fbfb] p-2"
            >
              {serviceNavItems.map((item) => {
                const ItemIcon = navIconByTarget[item.target];
                return (
                  <button
                    key={item.target}
                    type="button"
                    onClick={() => {
                      setMobileServicesOpen(false);
                      onCloseMenu();
                      onScroll(item.target);
                    }}
                    className="landing-sidebar-submenu-item group inline-flex w-full items-center gap-3 rounded-2xl bg-white px-4 py-3 text-left text-sm font-semibold text-[#17313a] hover:text-[#0f766e]"
                  >
                    <span className="landing-sidebar-action-icon" aria-hidden="true">
                      <ItemIcon className="h-[18px] w-[18px]" />
                    </span>
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          ) : null}

          {standaloneNavItems.slice(1).map((item) => {
            const ItemIcon = navIconByTarget[item.target];

            return (
              <button
                key={item.target}
                type="button"
                onClick={() => {
                  onCloseMenu();
                  onScroll(item.target);
                }}
                className="landing-sidebar-menu-item"
              >
                <span className="landing-sidebar-menu-icon" aria-hidden="true">
                  <ItemIcon className="h-[18px] w-[18px]" />
                </span>
                <span>{item.label}</span>
              </button>
            );
          })}

          {!isAuthenticated ? (
            <>
              <button
                type="button"
                aria-expanded={joinOpen}
                aria-controls="landing-join-submenu"
                onClick={() => {
                  onToggleJoin();
                }}
                className="landing-sidebar-join-trigger group"
              >
                <span className="landing-sidebar-action-icon" aria-hidden="true">
                  <Sparkles className="h-[18px] w-[18px]" />
                </span>
                <span className="flex-1">Want to Join?</span>
                <span className={`landing-sidebar-join-chevron ${joinOpen ? "is-open" : ""}`} aria-hidden="true">
                  <ChevronDown className="h-5 w-5" />
                </span>
              </button>
              {joinOpen ? (
                <div id="landing-join-submenu" className="landing-sidebar-join-submenu space-y-2 rounded-2xl border border-[#dce9e7] bg-[#f6fbfb] p-2">
                  {[
                    ["Buy Plan for Clinic", onPlanSelect, WalletCards],
                    ["Buy Plan for Hospital", onHospitalRegister || onPlanSelect, Building2],
                    ["Register as Doctor", onDoctorRegister, Stethoscope],
                    ["Register as Patient", onPatientRegister, UserRound],
                    ["Register as Lab", onLabRegister, FlaskConical],
                  ].map(([label, handler, Icon]) => (
                    <button
                      key={String(label)}
                      type="button"
                      onClick={() => {
                        onCloseMenu();
                        onCloseJoin();
                        (handler as () => void)();
                      }}
                      className="landing-sidebar-submenu-item group inline-flex w-full items-center gap-3 rounded-2xl bg-white px-4 py-3 text-left text-sm font-semibold text-[#17313a] hover:text-[#0f766e]"
                    >
                      <span className="landing-sidebar-action-icon" aria-hidden="true">
                        <Icon className="h-[18px] w-[18px]" />
                      </span>
                      <span>{String(label)}</span>
                    </button>
                  ))}
                </div>
              ) : null}
              <button
                type="button"
                onClick={() => {
                  onCloseMenu();
                  onLogin();
                }}
                className="group inline-flex items-center gap-3 rounded-2xl border border-[#dce9e7] bg-white px-4 py-3 text-left text-sm font-bold text-[#17313a] transition hover:border-[#0f766e] hover:text-[#0f766e]"
              >
                <span className="landing-sidebar-action-icon" aria-hidden="true">
                  <UserRound className="h-[18px] w-[18px]" />
                </span>
                <span>Login</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => {
                onCloseMenu();
                onPrimaryAction();
              }}
              className="inline-flex items-center gap-2 rounded-2xl bg-[#0f766e] px-4 py-3 text-left text-sm font-bold text-white"
            >
              <Video className="h-4 w-4" />
              Go to Dashboard
            </button>
          )}
        </div>

        <div className="border-t border-[#d8ebe8] bg-[linear-gradient(135deg,#e5f7f3_0%,#d7eff8_100%)] p-5">
          <div className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-bold uppercase tracking-wide text-[#0f766e]">
            <Sparkles className="h-4 w-4" />
            Trusted Clinic Platform
          </div>
        </div>
      </SidebarDrawer>
    </>
  );
}
