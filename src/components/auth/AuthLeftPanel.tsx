import { AuthFeatureRow } from "@/components/auth/AuthFeatureRow";

export type AuthLeftPanelFeature = {
  icon: React.ReactNode;
  text: string;
};

export function AuthLeftPanel({
  logo,
  title,
  subtitle,
  features,
  footer,
  showFloatingStats = false,
}: {
  logo: React.ReactNode;
  title: React.ReactNode;
  subtitle: string;
  features: AuthLeftPanelFeature[];
  footer?: React.ReactNode;
  showFloatingStats?: boolean;
}) {
  return (
    <div className="auth-left-panel relative flex min-h-[360px] flex-col overflow-hidden bg-gradient-to-br from-[#071f1c] via-[#0a3025] to-[#087f72] p-5 sm:min-h-[460px] sm:p-7 lg:h-full lg:min-h-0 lg:p-9 xl:p-12">
      <div className="auth-left-orb auth-left-orb-one pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-emerald-400/20 blur-[90px]" />
      <div className="auth-left-orb auth-left-orb-two pointer-events-none absolute -bottom-24 -right-20 h-96 w-96 rounded-full bg-cyan-300/20 blur-[100px]" />
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-96 w-96 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#059669] opacity-5 blur-[100px]" />
      <div
        className="pointer-events-none absolute inset-0 opacity-10"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.15) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.15) 1px, transparent 1px)",
          backgroundSize: "56px 56px",
          maskImage:
            "radial-gradient(ellipse 90% 90% at 50% 50%, black, transparent)",
        }}
      />

      <div className="auth-left-logo relative z-10 flex items-center">{logo}</div>

      <div className="relative z-10 mt-10 flex max-w-[620px] flex-col py-4 sm:mt-12 lg:mt-14 lg:py-5">
        <div className="auth-left-eyebrow mb-5 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.24em] text-emerald-200/80">
          <span className="h-px w-9 bg-emerald-300/70" />
          Simple · Secure · Professional
        </div>
        <h2
          style={{ fontFamily: "'Fraunces', serif" }}
          className="auth-left-title mb-5 text-[clamp(34px,3.5vw,54px)] font-bold leading-[1.08] tracking-[-0.02em] text-white"
        >
          {title}
        </h2>
        <p className="auth-left-subtitle mb-8 max-w-[470px] text-[15px] leading-7 text-white/65 sm:text-base">
          {subtitle}
        </p>

        <div className="flex max-w-[480px] flex-col gap-2">
          {features.map((feature, index) => (
            <AuthFeatureRow key={feature.text} {...feature} index={index} />
          ))}
        </div>

        {showFloatingStats && (
          <div className="relative mt-14 flex h-20 items-end justify-between gap-3">
            <div className="rounded-2xl border border-white/20 bg-white/10 px-4 py-2.5 backdrop-blur-md">
              <div className="text-[14px] font-bold text-white">99.9%</div>
              <div className="text-[11px] text-white/60">Uptime</div>
            </div>
            <div className="rounded-2xl border border-white/20 bg-white/10 px-4 py-2.5 backdrop-blur-md">
              <div className="text-[14px] font-bold text-white">50K+</div>
              <div className="text-[11px] text-white/60">Patients</div>
            </div>
          </div>
        )}
      </div>

      {footer ? <div className="auth-left-footer relative z-10 mt-auto border-t border-white/10 pt-3 text-xs [&>div]:max-w-[560px] [&>div]:px-3 [&>div]:py-2">{footer}</div> : null}
    </div>
  );
}
