import { useEffect, useRef, useState } from "react";
import { API_LOADING_EVENT } from "@/config/api";

const SHOW_DELAY_MS = 180;

export function ApiLoadingIndicator() {
  const [visible, setVisible] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const clearTimer = () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = null;
    };

    const handleLoading = (event: Event) => {
      const pending = (event as CustomEvent<{ pending: number }>).detail?.pending ?? 0;

      if (pending > 0) {
        if (!timerRef.current) {
          timerRef.current = setTimeout(() => {
            setVisible(true);
            timerRef.current = null;
          }, SHOW_DELAY_MS);
        }
        return;
      }

      clearTimer();
      setVisible(false);
    };

    window.addEventListener(API_LOADING_EVENT, handleLoading);
    return () => {
      clearTimer();
      window.removeEventListener(API_LOADING_EVENT, handleLoading);
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      className="pointer-events-none fixed inset-x-0 top-0 z-[9999] h-1 overflow-hidden bg-primary/15"
      role="progressbar"
      aria-label="Loading data"
    >
      <div className="h-full w-1/3 animate-[api-loading_1.1s_ease-in-out_infinite] rounded-full bg-primary shadow-[0_0_10px_hsl(var(--primary))]" />
    </div>
  );
}
