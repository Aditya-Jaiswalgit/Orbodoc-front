import { useEffect, useState } from "react";
import {
  BadgeCheck,
  Building2,
  ChevronLeft,
  ChevronRight,
  FlaskConical,
  MapPin,
  Stethoscope,
} from "lucide-react";
import { API_ORIGIN, API_ROOT } from "@/config/api";
import { Button } from "@/components/ui/button";

type PublicProvider = {
  name: string;
  type: "doctor" | "clinic" | "lab";
  specialty: string | null;
  city: string | null;
  state: string | null;
  image_url: string | null;
  is_verified: boolean;
  organization_name: string | null;
  doctors?: ClinicDoctor[];
};

type ClinicDoctor = {
  name: string;
  specialty: string | null;
  image_url: string | null;
  is_verified: boolean;
};

type PublicProvidersResponse = {
  success: boolean;
  data: PublicProvider[];
  pagination: {
    total: number;
    limit: number;
    offset: number;
    has_more: boolean;
  };
  counts: ProviderCounts;
  total_count: number;
};

type ProviderCategory = "clinic" | "lab" | "individual_doctor";

type ProviderCounts = {
  clinics: number;
  labs: number;
  individual_doctors: number;
};

const getResponsivePageSize = () => {
  if (typeof window === "undefined") return 8;
  if (window.matchMedia("(max-width: 639px)").matches) return 1;
  if (window.matchMedia("(max-width: 1023px)").matches) return 4;
  return 8;
};

const providerLabels = {
  doctor: "Doctor",
  clinic: "Clinic",
  lab: "Diagnostic Lab",
} as const;

const providerIcons = {
  doctor: Stethoscope,
  clinic: Building2,
  lab: FlaskConical,
} as const;

const categoryTabs: Array<{
  value: ProviderCategory;
  label: string;
  mobileLabel: string;
  countKey: keyof ProviderCounts;
  icon: typeof Building2;
}> = [
  { value: "clinic", label: "Clinics & Doctors", mobileLabel: "Clinics", countKey: "clinics", icon: Building2 },
  { value: "lab", label: "Labs", mobileLabel: "Labs", countKey: "labs", icon: FlaskConical },
  {
    value: "individual_doctor",
    label: "Individual Doctors",
    mobileLabel: "Doctors",
    countKey: "individual_doctors",
    icon: Stethoscope,
  },
];

const resolveImageUrl = (value: string | null) => {
  const imageUrl = String(value || "").trim();
  if (!imageUrl) return "";
  if (/^https?:\/\//i.test(imageUrl)) return imageUrl;
  return `${API_ORIGIN}${imageUrl.startsWith("/") ? "" : "/"}${imageUrl}`;
};

function ProviderImage({
  imageUrl,
  type,
  className,
}: {
  imageUrl: string | null;
  type: PublicProvider["type"];
  className: string;
}) {
  const Icon = providerIcons[type];
  const resolvedImageUrl = resolveImageUrl(imageUrl);

  return (
    <div className={`grid shrink-0 place-items-center overflow-hidden bg-white/90 text-[#0f766e] ${className}`}>
      {resolvedImageUrl ? (
        <img
          src={resolvedImageUrl}
          alt=""
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover"
        />
      ) : (
        <Icon className="h-[42%] w-[42%]" aria-hidden="true" />
      )}
    </div>
  );
}

function ClinicProviderCard({ provider }: { provider: PublicProvider }) {
  const doctors = provider.doctors || [];
  const location = [provider.city, provider.state].filter(Boolean).join(", ");

  return (
    <article
      className={`group flex w-full min-w-0 flex-col overflow-hidden rounded-[20px] border border-[#cde4df] bg-white shadow-[0_18px_45px_-26px_rgba(15,73,68,0.34)] max-[374px]:px-0 sm:rounded-[22px] ${
        doctors.length > 0 ? "h-[310px] sm:h-[320px]" : "h-[170px] sm:h-[180px]"
      }`}
    >
      <div className="relative isolate min-h-[102px] shrink-0 overflow-hidden bg-gradient-to-br from-[#0f766e] via-[#11877d] to-[#164e63] p-3.5 text-white">
        <div aria-hidden="true" className="absolute -right-10 -top-12 h-40 w-40 rounded-full border-[28px] border-white/10" />
        <div aria-hidden="true" className="absolute -bottom-20 right-20 h-36 w-36 rounded-full bg-[#5eead4]/15 blur-2xl" />
        <div className="relative flex items-start gap-3">
          <ProviderImage
            imageUrl={provider.image_url}
            type="clinic"
            className="h-[52px] w-[52px] rounded-xl shadow-[0_8px_20px_rgba(2,44,40,0.22)] sm:h-14 sm:w-14"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-start gap-2">
              <h3 className="text-base font-extrabold leading-5 tracking-[-0.015em] sm:text-lg sm:leading-6">
                {provider.name}
              </h3>
              {provider.is_verified ? (
                <BadgeCheck className="mt-1 h-5 w-5 shrink-0 fill-white text-[#0f766e]" aria-label="Verified clinic" />
              ) : null}
            </div>
            <p className="mt-1 text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#b9fff3]">
              Registered Clinic
            </p>
            <p className="mt-2 flex items-center gap-1.5 text-xs text-white/80">
              <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{location || "Available online"}</span>
            </p>
          </div>
          {doctors.length > 0 ? (
            <span className="hidden shrink-0 rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-[11px] font-bold backdrop-blur md:inline-flex">
              {doctors.length} {doctors.length === 1 ? "Doctor" : "Doctors"}
            </span>
          ) : null}
        </div>
      </div>

      {doctors.length > 0 ? (
        <div className="flex min-h-0 flex-1 flex-col p-3.5">
          <div className="mb-2.5 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#0f766e]">Care team</p>
              <p className="mt-0.5 text-xs text-[#65758a]">Doctors available at this clinic</p>
            </div>
            <span className="rounded-full bg-[#e1f7f3] px-3 py-1 text-xs font-extrabold text-[#0f766e] sm:hidden">
              {doctors.length}
            </span>
          </div>

          <div className="grid min-h-0 flex-1 content-start gap-2 overflow-y-auto pr-1 [scrollbar-color:#9dd6cc_transparent] [scrollbar-width:thin]">
            {doctors.map((doctor, index) => (
              <div
                key={`${doctor.name}-${index}`}
                className="flex min-w-0 items-center gap-2 rounded-xl border border-[#dcebe8] bg-[#f7fbfa] p-2 transition duration-300 hover:border-[#9dd6cc] hover:bg-white hover:shadow-[0_10px_22px_-18px_rgba(15,118,110,0.45)]"
              >
                <ProviderImage
                  imageUrl={doctor.image_url}
                  type="doctor"
                  className="h-10 w-10 rounded-lg border border-[#d8ebe7]"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <p className="truncate text-sm font-extrabold text-[#183047]">{doctor.name}</p>
                    {doctor.is_verified ? (
                      <BadgeCheck className="h-4 w-4 shrink-0 fill-[#0f766e] text-white" aria-label="Verified doctor" />
                    ) : null}
                  </div>
                  <p className="mt-1 truncate text-xs font-semibold text-[#67808a]">
                    {doctor.specialty || "General care"}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </article>
  );
}

function StandardProviderCard({ provider }: { provider: PublicProvider }) {
  const location = [provider.city, provider.state].filter(Boolean).join(", ");
  const isLab = provider.type === "lab";

  return (
    <article className="group relative flex h-[170px] w-full min-w-0 flex-col self-start overflow-hidden rounded-[18px] border border-[#d4e7e3] bg-white p-3.5 shadow-[0_18px_45px_-28px_rgba(15,73,68,0.32)] transition duration-300 hover:-translate-y-1 hover:border-[#9fd5cb] hover:shadow-[0_24px_55px_-28px_rgba(15,118,110,0.4)] sm:h-[180px] sm:rounded-[20px]">
      <div aria-hidden="true" className={`absolute inset-x-0 top-0 h-1.5 ${isLab ? "bg-gradient-to-r from-[#0891b2] to-[#2dd4bf]" : "bg-gradient-to-r from-[#0f766e] to-[#5eead4]"}`} />
      <div className="flex items-start gap-4">
        <ProviderImage
          imageUrl={provider.image_url}
          type={provider.type}
          className="h-14 w-14 rounded-xl border border-[#d7ebe7] bg-[#e0f7f3] shadow-sm"
        />
        <div className="min-w-0 flex-1 pt-0.5">
          <div className="flex items-start gap-1.5">
            <h3 className="line-clamp-2 text-base font-extrabold leading-5 text-[#14263b]">{provider.name}</h3>
            {provider.is_verified ? (
              <BadgeCheck className="mt-0.5 h-5 w-5 shrink-0 fill-[#0f766e] text-white" aria-label="Verified provider" />
            ) : null}
          </div>
          <p className="mt-1 text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#0f766e]">
            {providerLabels[provider.type]}
          </p>
        </div>
      </div>
      <div className="mt-4 flex-1 border-t border-[#e5efed] pt-3">
        {provider.specialty ? (
          <p className="mb-3 truncate text-sm font-bold text-[#38535d]">{provider.specialty}</p>
        ) : null}
        <p className="flex items-center gap-2 text-sm text-[#65758a]">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#e3f7f3] text-[#0f766e]">
            <MapPin className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="truncate">{location || "Available online"}</span>
        </p>
      </div>
    </article>
  );
}

export function RegisteredProvidersSection() {
  const [providers, setProviders] = useState<PublicProvider[]>([]);
  const [activeCategory, setActiveCategory] = useState<ProviderCategory>("clinic");
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(getResponsivePageSize);
  const [categoryTotal, setCategoryTotal] = useState(0);
  const [overallTotal, setOverallTotal] = useState(0);
  const [counts, setCounts] = useState<ProviderCounts>({
    clinics: 0,
    labs: 0,
    individual_doctors: 0,
  });
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [retryVersion, setRetryVersion] = useState(0);

  const loadPage = async (
    category: ProviderCategory,
    pageIndex: number,
    requestedPageSize: number,
    signal?: AbortSignal,
  ) => {
    const offset = pageIndex * requestedPageSize;
    const response = await fetch(
      `${API_ROOT}/public/providers?category=${category}&limit=${requestedPageSize}&offset=${offset}`,
      { signal },
    );
    const result = (await response.json().catch(() => ({}))) as Partial<PublicProvidersResponse>;

    if (!response.ok || !result.success || !Array.isArray(result.data)) {
      throw new Error("Unable to load registered providers");
    }

    setProviders(result.data);
    setCategoryTotal(Number(result.pagination?.total || 0));
    setOverallTotal(Number(result.total_count || 0));
    if (result.counts) setCounts(result.counts);
  };

  useEffect(() => {
    const mobileQuery = window.matchMedia("(max-width: 639px)");
    const tabletQuery = window.matchMedia("(max-width: 1023px)");
    const handleViewportChange = () => {
      const nextPageSize = getResponsivePageSize();
      setPage(0);
      setPageSize(nextPageSize);
    };

    mobileQuery.addEventListener("change", handleViewportChange);
    tabletQuery.addEventListener("change", handleViewportChange);
    return () => {
      mobileQuery.removeEventListener("change", handleViewportChange);
      tabletQuery.removeEventListener("change", handleViewportChange);
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setFailed(false);

    loadPage(activeCategory, page, pageSize, controller.signal)
      .catch((error) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setFailed(true);
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [activeCategory, page, pageSize, retryVersion]);

  const totalPages = Math.max(1, Math.ceil(categoryTotal / pageSize));

  const selectCategory = (category: ProviderCategory) => {
    setActiveCategory(category);
    setPage(0);
  };

  // A failed or genuinely empty response should not leave a dead section on
  // the public page. The loading layout remains visible to avoid page shift.
  if (!loading && !failed && overallTotal === 0) return null;

  return (
    <section
      id="registered-providers"
      aria-labelledby="registered-providers-title"
      className="overflow-hidden bg-[#f4fbfa] py-10 sm:py-12 lg:py-14"
    >
      <div className="landing-page-gutter app-wide-container">
        <div className="mx-auto max-w-3xl text-center">
          <div className="text-xs font-bold uppercase tracking-[0.16em] text-[#0f766e] sm:text-sm">
            Growing care network
          </div>
          <h2
            id="registered-providers-title"
            className="mt-4 text-[clamp(1.75rem,7vw,3rem)] font-extrabold leading-tight text-[#0f172a]"
          >
            {loading && overallTotal === 0
              ? "Trusted by healthcare professionals"
              : `Trusted by ${overallTotal.toLocaleString("en-IN")}+ Doctors, Clinics & Labs`}
          </h2>
          <p className="mt-4 text-sm leading-7 text-[#526874] sm:text-base sm:leading-8">
            Meet verified care providers who use OrboDoc to deliver connected, dependable healthcare.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Registered provider categories"
          className="mx-auto mt-7 grid w-full max-w-3xl grid-cols-3 gap-1.5 rounded-2xl border border-[#cfe5e1] bg-white p-1.5 shadow-sm sm:gap-2 sm:rounded-full"
        >
          {categoryTabs.map((tab) => {
            const selected = activeCategory === tab.value;
            const TabIcon = tab.icon;
            return (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls="registered-provider-panel"
                onClick={() => selectCategory(tab.value)}
                className={`flex min-h-[62px] min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-1.5 py-2 text-center text-[11px] font-bold leading-4 transition sm:min-h-11 sm:flex-row sm:gap-2 sm:rounded-full sm:px-4 sm:py-0 sm:text-sm ${
                  selected
                    ? "bg-[#0f766e] text-white shadow-[0_8px_20px_rgba(15,118,110,0.24)]"
                    : "text-[#526874] hover:bg-[#e7f7f4] hover:text-[#0f766e]"
                }`}
              >
                <span className="flex min-w-0 items-center justify-center gap-1.5">
                  <TabIcon className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" aria-hidden="true" />
                  <span className="sm:hidden">{tab.mobileLabel}</span>
                  <span className="hidden sm:inline">{tab.label}</span>
                </span>
                {!loading || overallTotal > 0 ? (
                  <span
                    className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] sm:px-2 sm:text-xs ${
                      selected ? "bg-white/20 text-white" : "bg-[#dff6f3] text-[#0f766e]"
                    }`}
                  >
                    {counts[tab.countKey].toLocaleString("en-IN")}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-label="Loading registered providers">
            {Array.from({ length: Math.min(pageSize, 4) }).map((_, index) => (
              <div key={index} className="h-72 animate-pulse rounded-[24px] border border-[#dbe9e7] bg-white" />
            ))}
          </div>
        ) : (
          <div id="registered-provider-panel" role="tabpanel" className="mt-7">
            {failed ? (
              <div className="rounded-2xl border border-[#dbe9e7] bg-white px-6 py-10 text-center text-sm text-[#65758a]">
                <p>This provider list could not be loaded.</p>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setRetryVersion((current) => current + 1)}
                  className="mt-4 rounded-full border-[#9ccfc6] bg-white font-bold text-[#0f766e] hover:bg-[#e7f7f4]"
                >
                  Try again
                </Button>
              </div>
            ) : providers.length === 0 ? (
              <div className="rounded-2xl border border-[#dbe9e7] bg-white px-6 py-10 text-center text-sm text-[#65758a]">
                No active providers are currently listed in this category.
              </div>
            ) : (
              <div
                className={`mx-auto grid w-full max-w-[1320px] grid-cols-1 items-start gap-4 pb-5 sm:gap-4 lg:gap-4 ${
                  activeCategory === "clinic"
                    ? "sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4"
                    : "sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
                }`}
              >
                {providers.map((provider, index) =>
                  activeCategory === "clinic" && provider.type === "clinic" ? (
                    <ClinicProviderCard
                      key={`clinic-${provider.name}-${provider.city || "online"}-${index}`}
                      provider={provider}
                    />
                  ) : (
                    <StandardProviderCard
                      key={`${provider.type}-${provider.name}-${provider.city || "online"}-${index}`}
                      provider={provider}
                    />
                  ),
                )}
              </div>
            )}

            {!failed && categoryTotal > pageSize ? (
              <nav aria-label="Provider pagination" className="mt-5 grid grid-cols-[1fr_auto_1fr] items-center gap-2 pb-14 sm:mt-7 sm:flex sm:justify-center sm:gap-3 sm:pb-0">
                <Button
                  type="button"
                  variant="outline"
                  disabled={page === 0 || loading}
                  onClick={() => setPage((current) => Math.max(0, current - 1))}
                  className="min-w-0 rounded-full border-[#9ccfc6] bg-white px-3 font-bold text-[#0f766e] hover:bg-[#e7f7f4] sm:px-4"
                >
                  <ChevronLeft className="mr-1 h-4 w-4" /> Previous
                </Button>
                <span className="whitespace-nowrap text-center text-xs font-semibold text-[#526874] sm:min-w-24 sm:text-sm">
                  Page {page + 1} of {totalPages}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  disabled={page + 1 >= totalPages || loading}
                  onClick={() => setPage((current) => Math.min(totalPages - 1, current + 1))}
                  className="min-w-0 rounded-full border-[#9ccfc6] bg-white px-3 font-bold text-[#0f766e] hover:bg-[#e7f7f4] sm:px-4"
                >
                  Next <ChevronRight className="ml-1 h-4 w-4" />
                </Button>
              </nav>
            ) : null}
          </div>
        )}
      </div>
    </section>
  );
}
