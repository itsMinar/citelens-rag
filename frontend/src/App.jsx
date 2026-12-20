import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { GuestRoute } from "./components/layout/GuestRoute.jsx";
import { AppShell } from "./components/layout/AppShell.jsx";
import { ProtectedRoute } from "./components/layout/ProtectedRoute.jsx";
import { AuthProvider } from "./context/AuthProvider.jsx";
import { AskPage } from "./pages/AskPage.jsx";
import { DocumentsPage } from "./pages/DocumentsPage.jsx";
import { LoginPage } from "./pages/LoginPage.jsx";
import { NotFoundPage } from "./pages/NotFoundPage.jsx";
import { RegisterPage } from "./pages/RegisterPage.jsx";

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route element={<GuestRoute />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
          </Route>

          <Route element={<ProtectedRoute />}>
            <Route element={<AppShell />}>
              <Route path="/documents" element={<DocumentsPage />} />
              <Route path="/ask" element={<AskPage />} />
            </Route>
          </Route>

          <Route path="/" element={<Navigate to="/documents" replace />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
