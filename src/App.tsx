import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter } from "react-router-dom";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { PermissionProvider as SimplePermissionProvider } from "@/context/PermissionContext";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { SaasAuthProvider, useSaasAuth } from "@/contexts/SaaSAuthContext";
import { PermissionProvider } from "@/features/permissions/PermissionContext";
import { GlobalCallOverlay } from "@/components/calls/GlobalCallOverlay";
import { OrboDocLoadingScreen } from "@/components/loading/OrboDocLoadingScreen";
import { ApiLoadingIndicator } from "@/components/loading/ApiLoadingIndicator";
import { AppRoutes } from "@/routes/AppRoutes";
import { VideoCallProvider } from "@/contexts/VideoCallContext";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
      refetchOnMount: false,
    },
  },
});

const AppContent = () => {
  const { permissions, isLoading } = useAuth();
  const { isLoading: saasLoading } = useSaasAuth();

  return (
    <SimplePermissionProvider permissions={permissions}>
      <PermissionProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <ApiLoadingIndicator />
          <OrboDocLoadingScreen ready={!isLoading && !saasLoading} />
          <BrowserRouter
            future={{
              v7_startTransition: true,
              v7_relativeSplatPath: true,
            }}
          >
            <VideoCallProvider>
              <GlobalCallOverlay />
              <AppRoutes />
            </VideoCallProvider>
          </BrowserRouter>
        </TooltipProvider>
      </PermissionProvider>
    </SimplePermissionProvider>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <SaasAuthProvider>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </SaasAuthProvider>
  </QueryClientProvider>
);

export default App;
