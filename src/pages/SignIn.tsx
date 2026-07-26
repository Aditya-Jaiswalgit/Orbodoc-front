import { AuthFonts } from "@/components/auth/AuthFonts";
import { AuthLeftPanel } from "@/components/auth/AuthLeftPanel";
import { SignInForm } from "@/components/auth/signin/SignInForm";

const signInFeatures = [
  {
    text: "Complete patient records & prescriptions",
    icon: <span>+</span>,
  },
  {
    text: "Smart scheduling with auto-reminders",
    icon: <span>📅</span>,
  },
  {
    text: "Billing, invoices & financial analytics",
    icon: <span>₹</span>,
  },
  {
    text: "HIPAA compliant & 99.9% uptime SLA",
    icon: <span>🛡️</span>,
  },
];

export default function SignInPage() {
  return (
    <>
      <AuthFonts />
      <div className="grid min-h-screen bg-[#f8fafb] lg:grid-cols-[1fr_0.92fr]">
        <AuthLeftPanel
          logo={
            <div className="flex items-center gap-3">
              <img src="/orbodoc.png" alt="Orbodoc" className="h-12 w-auto object-contain sm:h-14" />
              <div>
                <div
                  style={{ fontFamily: "'Fraunces', serif" }}
                  className="text-[20px] font-semibold text-white"
                >
                  Orbodoc
                </div>
                <div className="text-[11px] uppercase tracking-[0.35em] text-white/40">
                  Clinic Management System
                </div>
              </div>
            </div>
          }
          title={
            <>
              The smartest way
              <br />
              to run your
              <br />
              <em className="text-[#6ee7b7]">clinic.</em>
            </>
          }
          subtitle="From patient records to billing — everything your practice needs, beautifully organised in one place."
          features={signInFeatures}
          showFloatingStats
        />
        <SignInForm />
      </div>
    </>
  );
}
