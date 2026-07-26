import { Navigate } from "react-router-dom";

export default function StaffLogin() {
  return <Navigate to="/login?tab=staff" replace />;
}
