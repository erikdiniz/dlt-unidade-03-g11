import { Badge, Paper, Stack, Table, Text, Title } from "@mantine/core";
import { IconShieldLock } from "@tabler/icons-react";
import { useEventFeed } from "../hooks/useEventFeed";

function formatTs(ts: number): string {
  return new Date(ts).toLocaleString();
}

export function AuditPage() {
  const { eventos } = useEventFeed();

  return (
    <Stack gap="lg">
      <div>
        <Badge
          size="lg"
          variant="light"
          color="orange"
          leftSection={<IconShieldLock size={14} />}
          mb="sm"
        >
          Admin
        </Badge>
        <Title order={2}>Auditoria</Title>
        <Text c="dimmed" mt={6}>
          Eventos de custódia atualizam a cada 0,5s via API; novos eventos
          disparam um toast.
        </Text>
      </div>

      <div>
        <Title order={4} mb="sm">
          Eventos de custódia
        </Title>
        <Paper
          withBorder
          radius="md"
          style={{ background: "rgba(16, 22, 31, 0.85)", overflow: "hidden" }}
        >
          {eventos.length === 0 ? (
            <Text c="dimmed" p="md">
              Nenhum evento.
            </Text>
          ) : (
            <Table.ScrollContainer minWidth={720}>
              <Table striped highlightOnHover verticalSpacing="sm">
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>Quando</Table.Th>
                    <Table.Th>Ação</Table.Th>
                    <Table.Th>Hash arquivo</Table.Th>
                    <Table.Th>Autor</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {eventos.map((evento) => (
                    <Table.Tr
                      key={`${evento.hash}-${evento.timestamp}-${evento.acao}`}
                    >
                      <Table.Td>{formatTs(evento.timestamp)}</Table.Td>
                      <Table.Td>{evento.acao}</Table.Td>
                      <Table.Td
                        className="mono"
                        style={{ wordBreak: "break-all" }}
                      >
                        {evento.hash}
                      </Table.Td>
                      <Table.Td>{evento.autor}</Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            </Table.ScrollContainer>
          )}
        </Paper>
      </div>
    </Stack>
  );
}
