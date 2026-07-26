export function RegistrationBrandLogo({ label }: { label: string }) {
  return (
    <div className="inline-flex items-center gap-3 sm:gap-4">
      <span className="solo-register-logo-orbit relative inline-flex shrink-0 rounded-2xl border border-white/25 bg-white/95 p-2 shadow-[0_12px_32px_rgba(0,0,0,0.24)] backdrop-blur-sm">
        <span aria-hidden="true" className="solo-register-orbit-dot" />
        <img src="/orbodoc.png" alt="Orbodoc" className="h-10 w-auto object-contain sm:h-12" />
      </span>
      <div className="min-w-0">
        <div style={{ fontFamily: "'Fraunces', serif" }} className="text-[21px] font-semibold leading-tight text-white sm:text-[23px]">
          Orbodoc
        </div>
        <div className="mt-1 truncate text-[10px] font-semibold uppercase tracking-[0.3em] text-emerald-100/55 sm:text-[11px]">
          {label}
        </div>
      </div>
    </div>
  );
}
