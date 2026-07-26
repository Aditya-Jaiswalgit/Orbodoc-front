import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Heart } from "lucide-react";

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
      className={`orbodoc-loading-overlay ${isExiting ? "orbodoc-loading-overlay--exit" : ""} ${prefersReducedMotion ? "orbodoc-loading-overlay--reduced" : ""}`}
    >
      <div className="orbodoc-loading-shell">
        <div className="orbodoc-loading-icon-wrap">
          <div className="orbodoc-loading-orbit orbodoc-loading-orbit--outer" />
          <div className="orbodoc-loading-orbit orbodoc-loading-orbit--inner" />
          <div className="orbodoc-loading-icon-badge" />

          <div className="orbodoc-loading-icon-stack" role="img" aria-label="OrboDoc is preparing your dashboard">
            <span className="orbodoc-loading-icon-layer orbodoc-loading-icon-layer--active">
              <Heart className="orbodoc-loading-icon" />
            </span>
          </div>
        </div>

        <div className="orbodoc-loading-progress" aria-hidden="true">
          <div className="orbodoc-loading-progress-highlight" />
        </div>

        <p className="orbodoc-loading-text">Preparing your dashboard...</p>
      </div>
    </div>,
    document.body,
  );
}
