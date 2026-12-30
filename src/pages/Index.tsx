import { useEffect, useRef } from "react";
import { LandingFooter, LandingHero, LandingPricing } from "@/components/landing/LandingSections";
import { LandingHeader } from "@/components/landing/LandingHeader";
import { PaymentConfirmDialog } from "@/components/landing/PaymentConfirmDialog";
import { RegisteredProvidersSection } from "@/components/landing/RegisteredProvidersSection";
import { useLandingPage } from "@/hooks/useLandingPage";

export default function Index() {
  const page = useLandingPage();
  const landingPageRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const target = window.location.hash.slice(1);
    if (!target) return;
    window.requestAnimationFrame(() => {
      document.getElementById(target)?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }, []);

  useEffect(() => {
    const root = landingPageRef.current;
    if (!root) return;

    const sections = Array.from(root.querySelectorAll<HTMLElement>("section, footer"));
    sections.forEach((section, sectionIndex) => {
      section.classList.add("landing-scroll-reveal");
      section.dataset.revealDirection = section.matches("footer")
        ? "up"
        : sectionIndex % 3 === 1
          ? "left"
          : sectionIndex % 3 === 2
            ? "right"
            : "up";

      Array.from(section.children).forEach((child, childIndex) => {
        if (!(child instanceof HTMLElement)) return;
        child.classList.add("landing-scroll-reveal-child");
        child.style.setProperty("--landing-reveal-delay", `${Math.min(childIndex, 4) * 80}ms`);
      });

      Array.from(section.querySelectorAll<HTMLElement>("article, .grid > div")).forEach((item, itemIndex) => {
        item.classList.add("landing-scroll-reveal-item");
        item.style.setProperty("--landing-item-delay", `${80 + (itemIndex % 6) * 65}ms`);
      });
    });

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      sections.forEach((section) => section.classList.add("is-revealed"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-revealed");
          } else {
            entry.target.classList.remove("is-revealed");
          }
        });
      },
      { rootMargin: "-10% 0px -16% 0px", threshold: 0.16 },
    );

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const root = landingPageRef.current;
    if (!root) return;

    const canUseMotion = window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches;
    if (!canUseMotion) return;

    const prepareCards = (scope: ParentNode) => {
      scope.querySelectorAll<HTMLElement>("article").forEach((card) => {
        card.classList.add("landing-spotlight-card");
      });
    };

    prepareCards(root);
    const mutationObserver = new MutationObserver(() => prepareCards(root));
    mutationObserver.observe(root, { childList: true, subtree: true });

    const handlePointerMove = (event: PointerEvent) => {
      const target = event.target as HTMLElement;
      const card = target.closest<HTMLElement>(".landing-spotlight-card");
      if (!card || !root.contains(card)) return;

      const rect = card.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      const normalizedX = x / rect.width - 0.5;
      const normalizedY = y / rect.height - 0.5;

      card.dataset.spotlightActive = "true";
      card.style.setProperty("--spotlight-x", `${x}px`);
      card.style.setProperty("--spotlight-y", `${y}px`);
      card.style.setProperty("--card-rotate-x", `${normalizedY * -10}deg`);
      card.style.setProperty("--card-rotate-y", `${normalizedX * 10}deg`);

      const button = target.closest<HTMLElement>("button");
      if (button && card.contains(button)) {
        const buttonRect = button.getBoundingClientRect();
        const moveX = ((event.clientX - buttonRect.left) / buttonRect.width - 0.5) * 6;
        const moveY = ((event.clientY - buttonRect.top) / buttonRect.height - 0.5) * 6;
        button.style.setProperty("--button-magnetic-x", `${moveX}px`);
        button.style.setProperty("--button-magnetic-y", `${moveY}px`);
      }
    };

    const handlePointerOut = (event: PointerEvent) => {
      const target = event.target as HTMLElement;
      const card = target.closest<HTMLElement>(".landing-spotlight-card");
      const nextTarget = event.relatedTarget as Node | null;
      if (!card || (nextTarget && card.contains(nextTarget))) return;

      delete card.dataset.spotlightActive;
      card.style.setProperty("--card-rotate-x", "0deg");
      card.style.setProperty("--card-rotate-y", "0deg");
      card.querySelectorAll<HTMLElement>("button").forEach((button) => {
        button.style.setProperty("--button-magnetic-x", "0px");
        button.style.setProperty("--button-magnetic-y", "0px");
      });
    };

    root.addEventListener("pointermove", handlePointerMove);
    root.addEventListener("pointerout", handlePointerOut);
    return () => {
      mutationObserver.disconnect();
      root.removeEventListener("pointermove", handlePointerMove);
      root.removeEventListener("pointerout", handlePointerOut);
    };
  }, []);

  return (
    <div ref={landingPageRef} className="landing-motion-page gradient-page min-h-screen overflow-x-clip bg-white text-[#0f172a] font-sans">
      <LandingHeader
        isAuthenticated={page.isAuthenticated}
        menuOpen={page.menuOpen}
        joinOpen={page.joinModalOpen}
        onCloseMenu={page.closeMenu}
        onCloseJoin={page.closeJoinModal}
        onToggleJoin={() => page.setJoinModalOpen((value) => !value)}
        onToggleMenu={page.toggleMenu}
        onScroll={page.scrollToSection}
        onLogin={() => page.handlePrimaryAction()}
        onDoctorRegister={page.handleSoloDoctorRegistration}
        onPatientRegister={page.handlePatientRegistration}
        onLabRegister={page.handleLabRegistration}
        onHospitalRegister={page.handleHospitalRegistration}
        onPlanSelect={page.handlePlanRegistration}
        onPrimaryAction={() => page.handlePrimaryAction()}
      />
      <LandingHero />
      <RegisteredProvidersSection />
      <LandingPricing
        billingCycle={page.billingCycle}
        pricingEntityTab={page.pricingEntityTab}
        onPricingEntityTabChange={page.setPricingEntityTab}
        pricingCards={page.pricingCards}
        activatingPlanId={page.activatingPlanId}
        pricingPosition={page.pricingPosition}
        pricingTotalPositions={page.pricingTotalPositions}
        pricingScrollRef={page.pricingScrollRef}
        onBillingCycleChange={page.setBillingCycle}
        onChoosePlan={(plan) => void page.handleChoosePlan(plan)}
        onScrollSync={page.syncPricingState}
        onDotClick={page.scrollPricingToPosition}
      />
      <PaymentConfirmDialog
        open={page.paymentConfirmOpen}
        selectedPlan={page.selectedPlan}
        billingCycle={page.billingCycle}
        onOpenChange={page.setPaymentConfirmOpen}
        onConfirm={() => void page.handleConfirmPaidPlan()}
      />
      <LandingFooter
        year={new Date().getFullYear()}
        showScrollTop={page.showScrollTop}
        onScrollTop={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        onScroll={page.scrollToSection}
      />
    </div>
  );
}
