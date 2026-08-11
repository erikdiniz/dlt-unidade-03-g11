import {
  Alert,
  Badge,
  Button,
  Paper,
  Stack,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { IconFileUpload, IconShieldLock } from "@tabler/icons-react";
import { useState, type FormEvent } from "react";
import { FileDropzone } from "../components/FileDropzone";
import { sha256File } from "../lib/sha256";
import type { Documento } from "../lib/types";
import { registrarDocumento } from "../api";

export function RegisterPage() {
  const [file, setFile] = useState<File | null>(null);
  const [idProcesso, setIdProcesso] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [documento, setDocumento] = useState<Documento | null>(null);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!file || !idProcesso.trim()) {
      setError("Informe o processo e selecione um PDF.");
      return;
    }
    setLoading(true);
    setError(null);
    setDocumento(null);
    try {
      const hash = await sha256File(file);
      const doc = await registrarDocumento({
        hash,
        idProcesso: idProcesso.trim(),
      });
      setDocumento(doc);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha no registro.");
    } finally {
      setLoading(false);
    }
  }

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
        <Title order={2}>Registrar documento</Title>
        <Text c="dimmed" mt={6}>
          Calcula o hash SHA-256 do PDF e registra na blockchain via API.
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
          <TextInput
            label="Id do processo"
            placeholder="ex.: demo-001"
            value={idProcesso}
            onChange={(e) => setIdProcesso(e.currentTarget.value)}
            required
          />

          <FileDropzone file={file} onChange={setFile} />

          {error ? (
            <Alert color="red" variant="light">
              {error}
            </Alert>
          ) : null}

          <Button
            type="submit"
            leftSection={<IconFileUpload size={18} />}
            loading={loading}
            disabled={!file || !idProcesso.trim()}
          >
            Registrar
          </Button>
        </Stack>
      </Paper>

      {documento ? (
        <Paper
          p="lg"
          radius="md"
          withBorder
          style={{ background: "rgba(16, 22, 31, 0.85)" }}
        >
          <Stack gap="sm">
            <Title order={4}>Registrado com sucesso</Title>
            <Text size="sm" c="dimmed">
              Processo · {documento.idProcesso}
            </Text>
            <Text size="sm" c="dimmed">
              Hash arquivo
              <Text className="mono" span display="block" c="gray.2" mt={4}>
                {documento.hash}
              </Text>
            </Text>
          </Stack>
        </Paper>
      ) : null}
    </Stack>
  );
}
