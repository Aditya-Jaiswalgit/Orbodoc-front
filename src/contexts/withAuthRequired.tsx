import React from "react";
import { useSaasAuth } from "./SaaSAuthContext";
import { AppStartupLoader } from "@/components/loading/BrandedLoaders";

export function withAuthRequired<P extends object>(
  Component: React.ComponentType<P>,
) {
  return function ProtectedComponent(props: P) {
    const { isAuthenticated, isLoading } = useSaasAuth();

    if (isLoading) {
      return <AppStartupLoader />;
    }

    if (!isAuthenticated) {
      window.location.href = "/signin";
      return null;
    }

    return <Component {...props} />;
  };
}
