import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { API_ROOT } from "@/config/api";

export default function PlanSelect() {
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

  const { singlePlans, multiPlans } = useMemo(() => {
    const single = plans.filter((p) => String(p.plan_type).toLowerCase() === "single");
    const multi = plans.filter((p) => String(p.plan_type).toLowerCase() === "multi");
    return { singlePlans: single, multiPlans: multi };
  }, [plans]);

  const renderPlanCards = (list) => (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {list.map((plan) => (
        <div key={plan.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="text-lg font-semibold">{plan.plan_name}</h3>
          <p className="mt-1 text-sm text-slate-500">Type: {plan.plan_type}</p>
          <p className="mt-2 text-sm">Max Clinics: {plan.max_clinics}</p>
          <p className="mt-1 text-sm">Price / Month: ₹{plan.price_monthly ?? 0}</p>
          <ul className="mt-3 list-disc pl-5 text-sm text-slate-600">
            <li>{plan.plan_type === "multi" ? "Multi-clinic support" : "Single clinic support"}</li>
            <li>Secure user management</li>
            <li>Role-based access</li>
          </ul>
          <button
            type="button"
            className="mt-4 w-full rounded-lg bg-teal-600 px-3 py-2 text-sm font-medium text-white hover:bg-teal-700"
            onClick={() => navigate(`/register/clinic?plan_id=${plan.id}`)}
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
        <h1 className="text-2xl font-bold">Choose Your Plan</h1>
        <p className="mt-1 text-sm text-slate-600">Step 1 of 4: Plan selection</p>

        {loading && <p className="mt-6 text-sm text-slate-600">Loading plans...</p>}
        {error && <p className="mt-6 text-sm text-red-600">{error}</p>}

        {!loading && !error && (
          <div className="mt-8 space-y-10">
            <section>
              <h2 className="mb-4 text-xl font-semibold">Single Clinic Plans</h2>
              {renderPlanCards(singlePlans)}
            </section>
            <section>
              <h2 className="mb-4 text-xl font-semibold">Multi Clinic Plans</h2>
              {renderPlanCards(multiPlans)}
            </section>
          </div>
        )}
      </div>
    </div>
  );
}

