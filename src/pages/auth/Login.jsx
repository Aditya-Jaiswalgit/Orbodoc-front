import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { API_ROOT } from "@/config/api";
import { useAuth } from "@/contexts/AuthContext";

function getRoleRedirect(role) {
  const normalized = String(role || "").toLowerCase();
  if (normalized === "super_admin") return "/super-admin/dashboard";
  if (normalized === "clinic_admin") return "/dashboard";
  if (normalized === "doctor") return "/doctor/dashboard";
  if (normalized === "receptionist") return "/receptionist/dashboard";
  if (normalized === "pharmacist") return "/pharmacist/dashboard";
  if (normalized === "lab_technician") return "/lab/dashboard";
  if (normalized === "accountant") return "/accountant/dashboard";
  return "/dashboard";
}

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const { login } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const response = await fetch(`${API_ROOT}/auth/staff/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result?.message || result?.error || "Login failed");
      }

      const token = result?.token;
      const user = result?.user;
      sessionStorage.setItem("token", token);
      login({
        token,
        user,
        permissions: result?.permissions || {},
        plan: result?.plan || null,
      });

      navigate(getRoleRedirect(user?.role));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="mx-auto mt-12 max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-bold">Login</h1>
        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
        <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
          <input
            className="w-full rounded-lg border p-2.5"
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <input
            className="w-full rounded-lg border p-2.5"
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-teal-600 px-3 py-2.5 text-white disabled:opacity-60"
          >
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>
      </div>
    </div>
  );
}
