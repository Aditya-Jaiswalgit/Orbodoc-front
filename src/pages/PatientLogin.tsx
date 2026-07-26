import { Navigate } from "react-router-dom";

export default function PatientLogin() {
  return <Navigate to="/login?tab=patient" replace />;
}
