import { useEffect } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, CheckCircle2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { featureCards } from "@/constants/landing";
import { useLandingPage } from "@/hooks/useLandingPage";
import {
  PublicPageFooter,
  PublicPageHeader,
} from "@/pages/PublicServicePages";

export default function FeatureDetailPage() {
  const { featureSlug } = useParams<{ featureSlug: string }>();
  const page = useLandingPage();
  const feature = featureCards.find((item) => item.slug === featureSlug);

  useEffect(() => {
    if (!feature) return;
    document.title = `${feature.title} | OrboDoc`;
    window.scrollTo({ top: 0, behavior: "auto" });
    return () => {
      document.title = "OrboDoc";
    };
  }, [feature]);

  if (!feature) return <Navigate to="/#features" replace />;

  const relatedFeatures = featureCards
    .filter((item) => item.slug !== feature.slug)
    .slice(0, 3);
  const FeatureIcon = feature.icon;

  return (
    <div className="gradient-page min-h-screen overflow-x-clip bg-white font-sans text-[#0f172a]">
      <PublicPageHeader page={page} />

      <main>
        <section className="relative isolate overflow-hidden bg-[#f2faf8] px-4 py-12 sm:px-6 sm:py-16 lg:px-10 lg:py-20">
          <div aria-hidden="true" className="absolute -left-24 -top-28 h-80 w-80 rounded-full bg-[#5eead4]/20 blur-3xl" />
          <div aria-hidden="true" className="absolute -right-24 bottom-0 h-80 w-80 rounded-full bg-[#7dd3fc]/20 blur-3xl" />

          <div className="relative mx-auto max-w-7xl">
            <Link
              to="/#features"
              className="inline-flex items-center gap-2 text-sm font-bold text-[#0f766e] transition hover:-translate-x-1 hover:text-[#0b5f59]"
            >
              <ArrowLeft className="h-4 w-4" /> All features
            </Link>

            <div className="mt-8 grid items-center gap-10 lg:grid-cols-[1.08fr_0.92fr] lg:gap-16">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full border border-[#b9ded7] bg-white/85 px-3 py-1.5 text-xs font-extrabold uppercase tracking-[0.14em] text-[#0f766e] shadow-sm backdrop-blur">
                  <Sparkles className="h-3.5 w-3.5" /> OrboDoc feature
                </div>
                <div className="mt-6 grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br from-[#0f766e] to-[#14b8a6] text-white shadow-[0_16px_35px_-14px_rgba(15,118,110,0.65)]">
                  <FeatureIcon className="h-7 w-7" />
                </div>
                <h1 className="mt-6 max-w-3xl text-[clamp(2.25rem,7vw,4.5rem)] font-black leading-[1.04] tracking-[-0.045em] text-[#10263c]">
                  {feature.title}
                </h1>
                <p className="mt-5 max-w-2xl text-base leading-8 text-[#526874] sm:text-lg">
                  {feature.description}
                </p>
                <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                  <Button asChild className="min-h-12 rounded-full bg-[#0f766e] px-6 font-extrabold text-white shadow-[0_12px_28px_-12px_rgba(15,118,110,0.7)] hover:bg-[#0b645d]">
                    <Link to="/plans">Get started <ArrowRight className="ml-2 h-4 w-4" /></Link>
                  </Button>
                  <Button asChild variant="outline" className="min-h-12 rounded-full border-[#a9d5cd] bg-white px-6 font-extrabold text-[#0f766e] hover:bg-[#e7f7f4]">
                    <Link to="/contact">Talk to our team</Link>
                  </Button>
                </div>
              </div>

              <div className="relative rounded-[30px] border border-white/80 bg-white/90 p-5 shadow-[0_30px_80px_-36px_rgba(15,73,68,0.42)] backdrop-blur sm:p-7">
                <div className="absolute inset-x-8 top-0 h-1 rounded-b-full bg-gradient-to-r from-[#0f766e] via-[#2dd4bf] to-[#38bdf8]" />
                <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#0f766e]">What you can do</p>
                <div className="mt-5 space-y-3">
                  {feature.highlights.map((highlight, index) => (
                    <div key={highlight} className="flex gap-3 rounded-2xl border border-[#dcebe8] bg-[#f8fcfb] p-4">
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-[#def6f1] text-xs font-black text-[#0f766e]">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <div>
                        <p className="font-extrabold leading-6 text-[#183047]">{highlight}</p>
                        <p className="mt-1 text-sm leading-6 text-[#6a7f88]">Connected to the same secure OrboDoc workspace.</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="px-4 py-14 sm:px-6 sm:py-20 lg:px-10">
          <div className="mx-auto max-w-7xl">
            <div className="mx-auto max-w-3xl text-center">
              <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#0f766e]">Designed for daily work</p>
              <h2 className="mt-4 text-3xl font-black tracking-[-0.035em] text-[#10263c] sm:text-4xl">Simple for teams. Connected for care.</h2>
              <p className="mt-4 text-base leading-7 text-[#617781]">Every workflow stays connected to patients, staff permissions, clinics, and reporting—without making the day harder.</p>
            </div>
            <div className="mt-10 grid gap-4 md:grid-cols-3">
              {feature.highlights.map((highlight) => (
                <article key={highlight} className="rounded-[24px] border border-[#d8e9e6] bg-white p-5 shadow-[0_18px_45px_-30px_rgba(15,73,68,0.35)]">
                  <CheckCircle2 className="h-6 w-6 text-[#0f766e]" />
                  <h3 className="mt-4 text-lg font-extrabold leading-6 text-[#183047]">{highlight}</h3>
                  <p className="mt-2 text-sm leading-6 text-[#6a7f88]">Built into one consistent experience for administrators, care teams, and patients.</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-[#f4fbfa] px-4 py-14 sm:px-6 sm:py-16 lg:px-10">
          <div className="mx-auto max-w-7xl">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#0f766e]">Explore more</p>
                <h2 className="mt-3 text-3xl font-black tracking-[-0.03em] text-[#10263c]">More connected features</h2>
              </div>
              <Link to="/#features" className="inline-flex items-center gap-2 text-sm font-extrabold text-[#0f766e]">View all features <ArrowRight className="h-4 w-4" /></Link>
            </div>
            <div className="mt-8 grid gap-4 md:grid-cols-3">
              {relatedFeatures.map((item) => {
                const Icon = item.icon;
                return (
                  <Link key={item.slug} to={`/features/${item.slug}`} className="group rounded-[24px] border border-[#d8e9e6] bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:border-[#9fd5cb] hover:shadow-[0_20px_40px_-28px_rgba(15,118,110,0.5)]">
                    <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#def6f1] text-[#0f766e]"><Icon className="h-5 w-5" /></span>
                    <h3 className="mt-4 text-lg font-extrabold text-[#183047]">{item.title}</h3>
                    <p className="mt-2 line-clamp-2 text-sm leading-6 text-[#6a7f88]">{item.description}</p>
                    <span className="mt-4 inline-flex items-center gap-2 text-sm font-extrabold text-[#0f766e]">Learn more <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" /></span>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <PublicPageFooter page={page} />
    </div>
  );
}
