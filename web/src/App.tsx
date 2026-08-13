import { Container } from "@mantine/core";
import { Navigate, Route, Routes } from "react-router-dom";
import { Nav } from "./components/Nav";
import { RequireAdmin } from "./components/RequireAdmin";
import { AuditPage } from "./pages/AuditPage";
import { LoginPage } from "./pages/LoginPage";
import { ManagePage } from "./pages/ManagePage";
import { RegisterPage } from "./pages/RegisterPage";
import { VerifyPage } from "./pages/VerifyPage";

export default function App() {
  return (
    <div className="app-shell">
      <Container size="sm" py="xl" px="md">
        <Nav />
        <Routes>
          <Route path="/" element={<Navigate to="/verificar" replace />} />
          <Route path="/verificar" element={<VerifyPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/registrar"
            element={
              <RequireAdmin>
                <RegisterPage />
              </RequireAdmin>
            }
          />
          <Route
            path="/gerenciar"
            element={
              <RequireAdmin>
                <ManagePage />
              </RequireAdmin>
            }
          />
          <Route
            path="/auditoria"
            element={
              <RequireAdmin>
                <AuditPage />
              </RequireAdmin>
            }
          />
        </Routes>
      </Container>
    </div>
  );
}
