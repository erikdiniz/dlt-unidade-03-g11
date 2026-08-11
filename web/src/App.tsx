import { Container } from "@mantine/core";
import { Navigate, Route, Routes } from "react-router-dom";
import { Nav } from "./components/Nav";
import { AuditPage } from "./pages/AuditPage";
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
          <Route path="/registrar" element={<RegisterPage />} />
          <Route path="/gerenciar" element={<ManagePage />} />
          <Route path="/auditoria" element={<AuditPage />} />
        </Routes>
      </Container>
    </div>
  );
}
