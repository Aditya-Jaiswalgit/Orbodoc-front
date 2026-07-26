import { useAuth } from "@/contexts/AuthContext";

export default function ClinicSwitcher() {
  const { user, activeClinicId, assignedClinics, isMultiClinic, switchClinic } = useAuth();

  const shouldShow =
    user?.role === "super_admin" ||
    (user?.role === "clinic_admin" && isMultiClinic);

  if (!shouldShow) return null;

  return (
    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
      <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>Clinic:</span>
      <select
        value={activeClinicId || ""}
        onChange={(e) => switchClinic(parseInt(e.target.value, 10))}
        style={{ padding: "4px 8px", borderRadius: "6px", fontSize: "14px" }}
      >
        {assignedClinics.map((clinic) => (
          <option key={clinic.id} value={clinic.id}>
            {clinic.name} {clinic.is_primary ? "★" : ""}
          </option>
        ))}
      </select>
    </div>
  );
}
