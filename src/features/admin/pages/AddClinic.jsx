import { useMemo, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { useAuth } from "@/contexts/AuthContext";
import api from "@/utils/api";
import { isTenDigitPhone, TEN_DIGIT_PHONE_MESSAGE } from "@/utils/phoneValidation";

export default function AddClinic() {
  const { user, assignedClinics, refreshClinics, isMultiClinic } = useAuth();
  const [form, setForm] = useState({
    clinic_name: "",
    clinic_phone: "",
    clinic_address: "",
    city: "",
    state: "",
    clinic_type: "General",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [limitInfo, setLimitInfo] = useState({
    used: assignedClinics.length,
    max: assignedClinics.length || 1,
  });

  const role = String(user?.role || "").toLowerCase();
  const plan = useMemo(() => {
    try {
      const raw = sessionStorage.getItem("plan");
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }, []);

  if (!user) return <Navigate to="/login" replace />;
  if (role !== "clinic_admin") return <Navigate to="/dashboard" replace />;

  const isSinglePlan = String(plan?.plan_type || "").toLowerCase() === "single";
  const lockByPlan =
    isSinglePlan ||
    (!isMultiClinic && String(plan?.plan_type || "").toLowerCase() === "multi");

  const usagePercent = Math.min(
    100,
    Math.round((limitInfo.used / Math.max(1, limitInfo.max)) * 100),
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    if (!isTenDigitPhone(form.clinic_phone)) {
      setError(TEN_DIGIT_PHONE_MESSAGE);
      return;
    }
    setLoading(true);

    try {
      await api.post("/clinics/add", form);
      await refreshClinics();
      setSuccess("Clinic added! You can now switch to it from the top bar.");
      setForm({
        clinic_name: "",
        clinic_phone: "",
        clinic_address: "",
        city: "",
        state: "",
        clinic_type: "General",
      });
      const updatedUsed = (assignedClinics?.length || 0) + 1;
      setLimitInfo((prev) => ({ ...prev, used: updatedUsed }));
    } catch (err) {
      const msg =
        err?.response?.data?.error ||
        err?.response?.data?.message ||
        (err instanceof Error ? err.message : "Failed to add clinic");
      setError(msg);
      const limitMatch = String(msg).match(/max\s+(\d+)\s+clinics/i);
      if (limitMatch) {
        const max = parseInt(limitMatch[1], 10);
        if (Number.isFinite(max)) {
          setLimitInfo({ used: assignedClinics.length, max });
        }
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-3xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Add Clinic</h1>
          <p className="text-sm text-slate-600">
            Add a new clinic under your current subscription plan.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="mb-2 flex items-center justify-between text-sm">
            <span>
              {limitInfo.used} of {limitInfo.max} clinics used
            </span>
            <span>{usagePercent}%</span>
          </div>
          <div className="h-2 w-full rounded bg-slate-200">
            <div
              className="h-2 rounded bg-teal-600"
              style={{ width: `${usagePercent}%` }}
            />
          </div>
        </div>

        {lockByPlan && (
          <div className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
            <p className="font-medium">
              Your current plan does not allow adding more clinics.
            </p>
            <p className="mt-1">Upgrade to a multi-clinic plan to continue.</p>
            <Link
              to="/register/plan"
              className="mt-2 inline-block text-teal-700 underline"
            >
              View plans
            </Link>
          </div>
        )}

        {error && (
          <div className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-700">
            {error}
            {String(error).toLowerCase().includes("upgrade") && (
              <div>
                <Link to="/register/plan" className="underline">
                  Plan upgrade karo
                </Link>
              </div>
            )}
          </div>
        )}
        {success && (
          <div className="rounded-lg border border-green-300 bg-green-50 p-3 text-sm text-green-700">
            {success}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-xl border border-slate-200 bg-white p-5"
        >
          <input
            className="w-full rounded-lg border p-2.5"
            placeholder="Clinic Name"
            value={form.clinic_name}
            onChange={(e) =>
              setForm((s) => ({ ...s, clinic_name: e.target.value }))
            }
            required
            disabled={lockByPlan || loading}
          />
          <input
            className="w-full rounded-lg border p-2.5"
            placeholder="Phone"
            value={form.clinic_phone}
            onChange={(e) =>
              setForm((s) => ({ ...s, clinic_phone: e.target.value }))
            }
            required
            disabled={lockByPlan || loading}
          />
          <input
            className="w-full rounded-lg border p-2.5"
            placeholder="Address"
            value={form.clinic_address}
            onChange={(e) =>
              setForm((s) => ({ ...s, clinic_address: e.target.value }))
            }
            required
            disabled={lockByPlan || loading}
          />
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <input
              className="w-full rounded-lg border p-2.5"
              placeholder="City"
              value={form.city}
              onChange={(e) => setForm((s) => ({ ...s, city: e.target.value }))}
              required
              disabled={lockByPlan || loading}
            />
            <input
              className="w-full rounded-lg border p-2.5"
              placeholder="State"
              value={form.state}
              onChange={(e) =>
                setForm((s) => ({ ...s, state: e.target.value }))
              }
              required
              disabled={lockByPlan || loading}
            />
          </div>
          <select
            className="w-full rounded-lg border p-2.5"
            value={form.clinic_type}
            onChange={(e) =>
              setForm((s) => ({ ...s, clinic_type: e.target.value }))
            }
            disabled={lockByPlan || loading}
          >
            <option>General</option>
            <option>Dental</option>
            <option>Eye</option>
            <option>ENT</option>
            <option>Skin</option>
            <option>Ortho</option>
          </select>
          <button
            type="submit"
            disabled={lockByPlan || loading}
            className="w-full rounded-lg bg-teal-600 px-3 py-2.5 font-medium text-white disabled:opacity-60"
          >
            {loading ? "Adding..." : "Add Clinic"}
          </button>
        </form>
      </div>
    </DashboardLayout>
  );
}
