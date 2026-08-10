import {
  Alert,
  Button,
  Paper,
  Stack,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { IconShieldCheck } from "@tabler/icons-react";
import { useState, type FormEvent } from "react";
import { FileDropzone } from "../components/FileDropzone";
import { StatusBadge } from "../components/StatusBadge";
import { sha256File } from "../lib/sha256";
import type { VerifyResult } from "../lib/types";
import {
  verificarContraProcesso,
  verificarPorHash,
} from "../mocks/api";

const explanations: Record<VerifyResult["outcome"], string> = {
  integro:
    "O hash do arquivo corresponde a um documento registrado no mock ledger.",
  divergente:
    "O processo existe, mas o hash do arquivo enviado é diferente do registrado. Um alerta foi gravado na auditoria.",
  nao_encontrado:
    "Nenhum documento correspondente foi encontrado no registro mock.",
};

export function VerifyPage() {
  const [file, setFile] = useState<File | null>(null);
  const [idProcesso, setIdProcesso] = useState("");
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
      const processo = idProcesso.trim();
      const next = processo
        ? await verificarContraProcesso({ hash: fileHash, idProcesso: processo })
        : await verificarPorHash(fileHash);
      setResult(next);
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
          Upload de PDF com hash SHA-256 no navegador. Informe o id do processo
          para detectar divergência.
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

          <TextInput
            label="Id do processo (opcional)"
            placeholder="ex.: demo-001"
            value={idProcesso}
            onChange={(e) => setIdProcesso(e.currentTarget.value)}
          />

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
            <StatusBadge outcome={result.outcome} />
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
              <Stack gap={6}>
                <Text size="sm" c="dimmed">
                  Processo · {result.documento.idProcesso}
                </Text>
                <Text size="sm" c="dimmed">
                  Status · {result.documento.status} · {result.documento.tipo}
                </Text>
                <Text size="sm" c="dimmed">
                  Hash registro
                  <Text className="mono" span display="block" c="gray.2" mt={4}>
                    {result.documento.hash}
                  </Text>
                </Text>
                <Text size="sm" c="dimmed">
                  Doc id · {result.documento.id}
                </Text>
              </Stack>
            ) : null}
          </Stack>
        </Paper>
      ) : null}
    </Stack>
  );
}
