import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { LandingHeader } from "@/components/landing/LandingHeader";
import { LandingContact, LandingFooter } from "@/components/landing/LandingSections";
import { useAuth } from "@/contexts/AuthContext";
import { getDashboardPathByRole } from "@/features/navigation/roleNavigation";

export default function ContactPage() {
  const navigate = useNavigate();
  const { isAuthenticated, role } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);

  const navigateFromHeader = (target: string) => {
    setMenuOpen(false);
    setJoinOpen(false);

    if (target === "contact") {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    if (target === "home") {
      navigate("/");
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          window.scrollTo({ top: 0, behavior: "smooth" });
        });
      });
      return;
    }
    if (target === "video-consultation") {
      navigate("/video-consultation");
      return;
    }
    if (target === "symptom-search") {
      navigate("/lab-tests");
      return;
    }
    if (target === "features") {
      navigate("/features");
      return;
    }

    navigate(`/#${target}`);
  };

  const handlePrimaryAction = () =>
    navigate(isAuthenticated ? getDashboardPathByRole(role) : "/login");

  return (
    <div className="gradient-page min-h-screen overflow-x-clip bg-white font-sans text-[#0f172a]">
      <LandingHeader
        isAuthenticated={isAuthenticated}
        menuOpen={menuOpen}
        joinOpen={joinOpen}
        onCloseMenu={() => setMenuOpen(false)}
        onCloseJoin={() => setJoinOpen(false)}
        onToggleJoin={() => setJoinOpen((open) => !open)}
        onToggleMenu={() => setMenuOpen((open) => !open)}
        onScroll={navigateFromHeader}
        onLogin={() => navigate("/login")}
        onDoctorRegister={() => navigate("/register/solo-doctor")}
        onPatientRegister={() => navigate("/register/patient")}
        onLabRegister={() => navigate("/register/lab")}
        onPlanSelect={() => navigate("/#pricing")}
        onPrimaryAction={handlePrimaryAction}
      />

      <main>
        <LandingContact />
      </main>

      <LandingFooter
        year={new Date().getFullYear()}
        showScrollTop={false}
        onScrollTop={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        onScroll={navigateFromHeader}
      />
    </div>
  );
}
