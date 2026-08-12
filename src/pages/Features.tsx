import { useEffect } from "react";

import { LandingFeatures } from "@/components/landing/LandingSections";
import { useLandingPage } from "@/hooks/useLandingPage";
import {
  PublicPageFooter,
  PublicPageHeader,
} from "@/pages/PublicServicePages";

export default function FeaturesPage() {
  const page = useLandingPage();

  useEffect(() => {
    document.title = "Features | OrboDoc";
    window.scrollTo({ top: 0, behavior: "auto" });

    return () => {
      document.title = "OrboDoc";
    };
  }, []);

  return (
    <div className="gradient-page min-h-screen overflow-x-clip bg-white font-sans text-[#0f172a]">
      <PublicPageHeader page={page} />
      <main>
        <LandingFeatures />
      </main>
      <PublicPageFooter page={page} />
    </div>
  );
}
