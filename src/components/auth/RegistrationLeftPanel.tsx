import { AuthLeftPanel, type AuthLeftPanelFeature } from "@/components/auth/AuthLeftPanel";
import { RegistrationBrandLogo } from "@/components/auth/RegistrationBrandLogo";

export function RegistrationLeftPanel({
  accent,
  features,
  footer,
  portalLabel,
  subtitle,
  title,
}: {
  accent: string;
  features: AuthLeftPanelFeature[];
  footer: string;
  portalLabel: string;
  subtitle: string;
  title: string;
}) {
  return (
    <div className="self-stretch [&>div]:h-full">
      <AuthLeftPanel
        logo={<RegistrationBrandLogo label={portalLabel} />}
        title={<>{title}<br /><em className="text-[#6ee7b7]">{accent}</em></>}
        subtitle={subtitle}
        features={features}
        footer={<div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white/70">{footer}</div>}
      />
    </div>
  );
}
