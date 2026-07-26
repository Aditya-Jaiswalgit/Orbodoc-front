import {
  createContext,
  useEffect,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

type SidebarContextValue = {
  isSidebarOpen: boolean;
  closeSidebar: () => void;
  openSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
  toggleSidebar: () => void;
};

const SidebarContext = createContext<SidebarContextValue | null>(null);

export function SidebarProvider({ children }: { children: ReactNode }) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.innerWidth >= 1024) {
      setIsSidebarOpen(true);
    }
  }, []);

  const closeSidebar = useCallback(() => setIsSidebarOpen(false), []);
  const openSidebar = useCallback(() => setIsSidebarOpen(true), []);
  const setSidebarOpen = useCallback((open: boolean) => setIsSidebarOpen(open), []);
  const toggleSidebar = useCallback(
    () => setIsSidebarOpen((currentOpen) => !currentOpen),
    [],
  );

  const value = useMemo(
    () => ({
      isSidebarOpen,
      closeSidebar,
      openSidebar,
      setSidebarOpen,
      toggleSidebar,
    }),
    [closeSidebar, isSidebarOpen, openSidebar, setSidebarOpen, toggleSidebar],
  );

  return (
    <SidebarContext.Provider value={value}>{children}</SidebarContext.Provider>
  );
}

export function useSidebarContext() {
  const context = useContext(SidebarContext);
  if (!context) {
    throw new Error("useSidebarContext must be used within SidebarProvider.");
  }
  return context;
}
