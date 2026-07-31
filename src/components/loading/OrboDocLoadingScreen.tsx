import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AppStartupLoader } from "@/components/loading/BrandedLoaders";

type OrboDocLoadingScreenProps = {
  ready: boolean;
};

export function OrboDocLoadingScreen({ ready }: OrboDocLoadingScreenProps) {
  const [domReady, setDomReady] = useState(false);
  const [shouldRender, setShouldRender] = useState(true);
  const [isExiting, setIsExiting] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateMotionPreference = () => setPrefersReducedMotion(mediaQuery.matches);

    updateMotionPreference();

    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener("change", updateMotionPreference);
      return () => mediaQuery.removeEventListener("change", updateMotionPreference);
    }

    mediaQuery.addListener(updateMotionPreference);
    return () => mediaQuery.removeListener(updateMotionPreference);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;

    let cancelled = false;
    const markDomReady = () => {
      if (cancelled) return;
      setDomReady(true);
    };

    if (document.readyState === "complete") {
      const raf = window.requestAnimationFrame(() => markDomReady());
      return () => {
        cancelled = true;
        window.cancelAnimationFrame(raf);
      };
    }

    window.addEventListener("load", markDomReady);
    return () => {
      cancelled = true;
      window.removeEventListener("load", markDomReady);
    };
  }, []);

  useEffect(() => {
    if (!ready || !domReady || !shouldRender) return;

    if (prefersReducedMotion) {
      setShouldRender(false);
      return;
    }

    const fadeTimer = window.setTimeout(() => {
      setIsExiting(true);
      window.setTimeout(() => setShouldRender(false), 380);
    }, 40);

    return () => window.clearTimeout(fadeTimer);
  }, [domReady, prefersReducedMotion, ready, shouldRender]);

  if (!shouldRender) return null;

  return createPortal(
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[10000] transition-opacity duration-300 ${isExiting ? "opacity-0" : "opacity-100"} ${prefersReducedMotion ? "transition-none" : ""}`}
    >
      <AppStartupLoader />
    </div>,
    document.body,
  );
}
