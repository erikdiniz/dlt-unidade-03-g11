import { Badge, Group, Text, Title } from "@mantine/core";
import { NavLink } from "react-router-dom";

const links = [
  { to: "/verificar", label: "Verificar" },
  { to: "/registrar", label: "Registrar" },
  { to: "/gerenciar", label: "Gerenciar" },
  { to: "/auditoria", label: "Auditoria" },
];

export function Nav() {
  return (
    <Group justify="space-between" align="center" mb="xl" wrap="wrap" gap="md">
      <Group gap="sm">
        <Title order={3} c="gray.0">
          SPDI
        </Title>
        <Badge variant="light" color="tealAccent" size="sm">
          API
        </Badge>
      </Group>
      <Group gap="xs">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            style={({ isActive }) => ({
              textDecoration: "none",
              color: isActive ? "var(--mantine-color-tealAccent-3)" : "var(--mantine-color-gray-4)",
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
      </Group>
    </Group>
  );
}
