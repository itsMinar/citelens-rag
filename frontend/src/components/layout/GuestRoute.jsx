import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth.js";
import { FullPageLoader } from "./FullPageLoader.jsx";

export function GuestRoute() {
  const { isAuthenticated, initializing } = useAuth();

  if (initializing) {
    return <FullPageLoader label="Checking your session..." />;
  }

  if (isAuthenticated) {
    return <Navigate to="/documents" replace />;
  }

  return <Outlet />;
}
