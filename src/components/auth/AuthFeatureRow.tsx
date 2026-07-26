export function AuthFeatureRow({
  icon,
  text,
  index = 0,
}: {
  icon: React.ReactNode;
  text: string;
  index?: number;
}) {
  return (
    <div
      className="auth-feature-row group flex items-center gap-2.5 rounded-lg border border-white/[0.07] bg-white/[0.045] px-2.5 py-2 backdrop-blur-sm transition-all duration-300 hover:translate-x-1 hover:border-emerald-300/20 hover:bg-white/[0.08]"
      style={{ animationDelay: `${280 + index * 110}ms` }}
    >
      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-emerald-300/15 bg-emerald-300/10 text-[#6ee7b7] shadow-inner transition-transform duration-300 group-hover:scale-105 group-hover:rotate-[-4deg] [&>svg]:h-3.5 [&>svg]:w-3.5">
        {icon}
      </div>
      <span className="text-xs leading-4 text-white/75 sm:text-[13px]">{text}</span>
      <span aria-hidden="true" className="ml-auto h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-300/60 transition-all duration-300 group-hover:scale-150 group-hover:bg-emerald-300" />
    </div>
  );
}
