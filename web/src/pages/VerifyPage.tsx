import {
  Alert,
  Button,
  Group,
  Paper,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { IconShieldCheck } from "@tabler/icons-react";
import { useState, type FormEvent } from "react";
import { FileDropzone } from "../components/FileDropzone";
import { DocumentStatusBadge, StatusBadge } from "../components/StatusBadge";
import { sha256File } from "../lib/sha256";
import type { VerifyResult } from "../lib/types";
import { verificarPorHash } from "../api";

const explanations: Record<VerifyResult["outcome"], string> = {
  integro:
    "O hash do arquivo corresponde a um documento registrado na blockchain.",
  divergente:
    "O processo existe, mas o hash do arquivo enviado é diferente do registrado. Um alerta foi gravado na auditoria.",
  nao_encontrado:
    "Nenhum documento correspondente foi encontrado no registro.",
};

export function VerifyPage() {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<VerifyResult | null>(null);
  const [hash, setHash] = useState<string | null>(null);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!file) {
      setError("Selecione um PDF para verificar.");
      return;
    }
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const fileHash = await sha256File(file);
      setHash(fileHash);
      setResult(await verificarPorHash(fileHash));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha na verificação.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Stack gap="lg">
      <div>
        <Title order={2}>Verificar documento</Title>
        <Text c="dimmed" mt={6}>
          Upload de PDF com hash SHA-256 no navegador para conferir o registro
          na blockchain.
        </Text>
      </div>

      <Paper
        component="form"
        onSubmit={onSubmit}
        p="lg"
        radius="md"
        withBorder
        style={{ background: "rgba(16, 22, 31, 0.85)" }}
      >
        <Stack gap="md">
          <FileDropzone file={file} onChange={setFile} />

          {error ? (
            <Alert color="red" variant="light">
              {error}
            </Alert>
          ) : null}

          <Button
            type="submit"
            leftSection={<IconShieldCheck size={18} />}
            loading={loading}
            disabled={!file}
          >
            Verificar
          </Button>
        </Stack>
      </Paper>

      {result ? (
        <Paper
          p="lg"
          radius="md"
          withBorder
          style={{ background: "rgba(16, 22, 31, 0.85)" }}
        >
          <Stack gap="sm">
            <Group gap="sm" wrap="wrap">
              {result.outcome === "nao_encontrado" ? (
                <StatusBadge outcome={result.outcome} />
              ) : null}
              {result.documento ? (
                <DocumentStatusBadge status={result.documento.status} />
              ) : null}
            </Group>
            <Text>{explanations[result.outcome]}</Text>
            {hash ? (
              <Text size="sm" c="dimmed">
                Hash arquivo
                <Text className="mono" span display="block" c="gray.2" mt={4}>
                  {hash}
                </Text>
              </Text>
            ) : null}
            {result.documento ? (
              <Text size="sm" c="dimmed">
                Processo · {result.documento.idProcesso}
              </Text>
            ) : null}
          </Stack>
        </Paper>
      ) : null}
    </Stack>
  );
}
