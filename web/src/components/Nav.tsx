import { Badge, Button, Group, Text, Title } from "@mantine/core";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";

const guestLinks = [{ to: "/verificar", label: "Verificar" }];

const adminLinks = [
  { to: "/verificar", label: "Verificar" },
  { to: "/registrar", label: "Registrar" },
  { to: "/gerenciar", label: "Gerenciar" },
  { to: "/auditoria", label: "Auditoria" },
];

export function Nav() {
  const { role, loading, logout } = useAuth();
  const navigate = useNavigate();
  const links = role === "admin" ? adminLinks : guestLinks;

  async function onLogout() {
    await logout();
    navigate("/verificar");
  }

  return (
    <Group justify="space-between" align="center" mb="xl" wrap="wrap" gap="md">
      <Group gap="sm">
        <Title order={3} c="gray.0">
          SPDI
        </Title>
        <Badge variant="light" color="tealAccent" size="sm">
          API
        </Badge>
        {!loading && (
          <Badge
            variant="outline"
            color={role === "admin" ? "tealAccent" : "gray"}
            size="sm"
          >
            {role === "admin" ? "Admin" : "Convidado"}
          </Badge>
        )}
      </Group>
      <Group gap="xs">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            style={({ isActive }) => ({
              textDecoration: "none",
              color: isActive
                ? "var(--mantine-color-tealAccent-3)"
                : "var(--mantine-color-gray-4)",
              fontWeight: 600,
              padding: "0.4rem 0.75rem",
              borderRadius: "999px",
              background: isActive ? "rgba(15, 168, 146, 0.12)" : "transparent",
            })}
          >
            <Text span size="sm">
              {link.label}
            </Text>
          </NavLink>
        ))}
        {!loading && role !== "admin" && (
          <NavLink
            to="/login"
            style={({ isActive }) => ({
              textDecoration: "none",
              color: isActive
                ? "var(--mantine-color-tealAccent-3)"
                : "var(--mantine-color-gray-4)",
              fontWeight: 600,
              padding: "0.4rem 0.75rem",
              borderRadius: "999px",
              background: isActive ? "rgba(15, 168, 146, 0.12)" : "transparent",
            })}
          >
            <Text span size="sm">
              Admin
            </Text>
          </NavLink>
        )}
        {!loading && role === "admin" && (
          <Button variant="subtle" color="gray" size="compact-sm" onClick={onLogout}>
            Sair
          </Button>
        )}
      </Group>
    </Group>
  );
}
