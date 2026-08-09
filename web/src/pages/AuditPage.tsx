import {
  Alert,
  Badge,
  Button,
  Group,
  Paper,
  Stack,
  Table,
  Text,
  Title,
} from "@mantine/core";
import { IconRefresh, IconShieldLock } from "@tabler/icons-react";
import { useCallback, useEffect, useState } from "react";
import { useEventFeed } from "../hooks/useEventFeed";
import type { AlertaDivergencia } from "../lib/types";
import { listarAlertas } from "../mocks/api";

function formatTs(ts: number): string {
  return new Date(ts).toLocaleString();
}

function shortHash(hash: string): string {
  if (hash.length <= 18) return hash;
  return `${hash.slice(0, 10)}…${hash.slice(-6)}`;
}

export function AuditPage() {
  const { eventos, loading: eventsLoading } = useEventFeed();
  const [alertas, setAlertas] = useState<AlertaDivergencia[]>([]);
  const [alertsLoading, setAlertsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refreshAlertas = useCallback(async () => {
    setAlertsLoading(true);
    setError(null);
    try {
      setAlertas(await listarAlertas());
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Falha ao carregar alertas."
      );
    } finally {
      setAlertsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshAlertas();
  }, [refreshAlertas]);

  return (
    <Stack gap="lg">
      <Group justify="space-between" align="flex-start" wrap="wrap">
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
            Área dedicada a administradores. Neste mock não há verificação de
            acesso. Eventos de custódia atualizam a cada 0,5s; novos eventos
            disparam um toast.
          </Text>
        </div>
        <Button
          variant="light"
          leftSection={<IconRefresh size={16} />}
          onClick={() => void refreshAlertas()}
          loading={alertsLoading || eventsLoading}
        >
          Atualizar alertas
        </Button>
      </Group>

      {error ? (
        <Alert color="red" variant="light">
          {error}
        </Alert>
      ) : null}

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
            <Table.ScrollContainer minWidth={560}>
              <Table striped highlightOnHover verticalSpacing="sm">
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>Quando</Table.Th>
                    <Table.Th>Ação</Table.Th>
                    <Table.Th>Doc</Table.Th>
                    <Table.Th>Hash</Table.Th>
                    <Table.Th>Autor</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {eventos.map((evento) => (
                    <Table.Tr
                      key={`${evento.docId}-${evento.timestamp}-${evento.acao}`}
                    >
                      <Table.Td>{formatTs(evento.timestamp)}</Table.Td>
                      <Table.Td>{evento.acao}</Table.Td>
                      <Table.Td>{evento.docId}</Table.Td>
                      <Table.Td className="mono" title={evento.hash}>
                        {shortHash(evento.hash)}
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

      <div>
        <Title order={4} mb="sm">
          Alertas de divergência
        </Title>
        <Paper
          withBorder
          radius="md"
          style={{ background: "rgba(16, 22, 31, 0.85)", overflow: "hidden" }}
        >
          {alertas.length === 0 ? (
            <Text c="dimmed" p="md">
              Nenhum alerta.
            </Text>
          ) : (
            <Table.ScrollContainer minWidth={560}>
              <Table striped highlightOnHover verticalSpacing="sm">
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>Quando</Table.Th>
                    <Table.Th>Processo</Table.Th>
                    <Table.Th>Hash arquivo</Table.Th>
                    <Table.Th>Hash registrado</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {alertas.map((alerta) => (
                    <Table.Tr key={alerta.id}>
                      <Table.Td>{formatTs(alerta.timestamp)}</Table.Td>
                      <Table.Td>{alerta.idProcesso}</Table.Td>
                      <Table.Td className="mono" title={alerta.hashArquivo}>
                        {shortHash(alerta.hashArquivo)}
                      </Table.Td>
                      <Table.Td className="mono" title={alerta.hashRegistrado}>
                        {shortHash(alerta.hashRegistrado)}
                      </Table.Td>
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
