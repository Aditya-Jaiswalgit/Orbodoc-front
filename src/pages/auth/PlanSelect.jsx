import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Building2, CheckCircle2, Hospital } from "lucide-react";
import { API_ROOT } from "@/config/api";

export default function PlanSelect() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialType =
    String(searchParams.get("type") || "clinic").toLowerCase() === "hospital"
      ? "hospital"
      : "clinic";
  const [entityTab, setEntityTab] = useState(initialType);
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    const loadPlans = async () => {
      try {
        const response = await fetch(`${API_ROOT}/plans`);
        const result = await response.json();
        if (!response.ok) {
          throw new Error(result?.message || "Failed to fetch plans");
        }
        setPlans(Array.isArray(result) ? result : []);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to fetch plans");
      } finally {
        setLoading(false);
      }
    };
    void loadPlans();
  }, []);

  const handleTabChange = (nextTab) => {
    setEntityTab(nextTab);
    setSearchParams(nextTab === "hospital" ? { type: "hospital" } : {});
  };

  const { singlePlans, multiPlans } = useMemo(() => {
    const filtered = plans.filter(
      (p) => String(p.target_entity || "clinic").toLowerCase() === entityTab,
    );
    return {
      singlePlans: filtered.filter((p) => String(p.plan_type).toLowerCase() === "single"),
      multiPlans: filtered.filter((p) => String(p.plan_type).toLowerCase() === "multi"),
    };
  }, [entityTab, plans]);

  const isHospital = entityTab === "hospital";

  const renderPlanCards = (list) => (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {list.map((plan) => (
        <div
          key={plan.id}
          className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-teal-300 hover:shadow-md"
        >
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-lg font-bold text-slate-900">{plan.plan_name}</h3>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase ${
                isHospital
                  ? "bg-indigo-50 text-indigo-700"
                  : "bg-teal-50 text-teal-700"
              }`}
            >
              {isHospital ? "Hospital" : "Clinic"}
            </span>
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">
            {Number(plan.price_monthly) > 0
              ? `₹${Number(plan.price_monthly).toLocaleString("en-IN")}`
              : "Free"}
            {Number(plan.price_monthly) > 0 ? (
              <span className="text-sm font-medium text-slate-500"> / month</span>
            ) : null}
          </p>
          <ul className="mt-4 flex-1 space-y-2 text-sm text-slate-600">
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-teal-600" />
              Max {isHospital ? "Branches" : "Clinics"}: {plan.max_clinics || 1}
            </li>
            {isHospital && Number(plan.max_beds) > 0 ? (
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-indigo-600" />
                Up to {plan.max_beds} Beds
              </li>
            ) : null}
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-teal-600" />
              {plan.max_staff ? `Up to ${plan.max_staff} Staff Users` : "Unlimited Staff Users"}
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-teal-600" />
              {isHospital
                ? "OPD, IPD & Role-based HIS Access"
                : plan.plan_type === "multi"
                  ? "Multi-clinic centralized management"
                  : "OPD, Billing & Role-based Access"}
            </li>
          </ul>
          <button
            type="button"
            className="mt-5 w-full rounded-xl bg-teal-600 px-3 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-700"
            onClick={() =>
              navigate(
                `/register/clinic?plan_id=${plan.id}&entity_type=${isHospital ? "hospital" : "clinic"}`,
              )
            }
          >
            Get Started
          </button>
        </div>
      ))}
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Choose Your Plan</h1>
            <p className="mt-1 text-sm text-slate-600">
              Step 1 of 4: Select a {isHospital ? "Hospital (HIS)" : "Clinic (CMS)"} plan
            </p>
          </div>
          <div className="inline-flex w-fit rounded-full border border-slate-200 bg-white p-1 shadow-sm">
            <button
              type="button"
              onClick={() => handleTabChange("clinic")}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition ${
                !isHospital ? "bg-teal-600 text-white shadow-sm" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Building2 className="h-4 w-4" />
              Clinics
            </button>
            <button
              type="button"
              onClick={() => handleTabChange("hospital")}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition ${
                isHospital ? "bg-indigo-600 text-white shadow-sm" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Hospital className="h-4 w-4" />
              Hospitals
            </button>
          </div>
        </div>

        {loading && <p className="mt-6 text-sm text-slate-600">Loading plans...</p>}
        {error && <p className="mt-6 text-sm text-red-600">{error}</p>}

        {!loading && !error && (
          <div className="mt-8 space-y-10">
            {singlePlans.length > 0 ? (
              <section>
                <h2 className="mb-4 text-xl font-semibold text-slate-900">
                  {isHospital ? "Single Hospital Plans" : "Single Clinic Plans"}
                </h2>
                {renderPlanCards(singlePlans)}
              </section>
            ) : null}
            {multiPlans.length > 0 ? (
              <section>
                <h2 className="mb-4 text-xl font-semibold text-slate-900">
                  {isHospital ? "Multi-Branch Hospital Plans" : "Multi Clinic Plans"}
                </h2>
                {renderPlanCards(multiPlans)}
              </section>
            ) : null}
            {singlePlans.length === 0 && multiPlans.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
                No {isHospital ? "hospital" : "clinic"} plans configured yet.
              </p>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}
