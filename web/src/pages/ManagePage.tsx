import {
  Alert,
  Badge,
  Button,
  Paper,
  Stack,
  Text,
  Textarea,
  TextInput,
  Title,
} from "@mantine/core";
import { IconArchive, IconReplace, IconShieldLock } from "@tabler/icons-react";
import { useState, type FormEvent } from "react";
import {
  alterarStatusDocumento,
  retificarDocumento,
  verificarPorHash,
} from "../api";
import { FileDropzone } from "../components/FileDropzone";
import { sha256File } from "../lib/sha256";
import type { Documento } from "../lib/types";

const paperStyle = { background: "rgba(16, 22, 31, 0.85)" };

function DocResult({ title, documento }: { title: string; documento: Documento }) {
  return (
    <Paper p="lg" radius="md" withBorder style={paperStyle}>
      <Stack gap="sm">
        <Title order={4}>{title}</Title>
        <Text size="sm" c="dimmed">
          Status · {documento.status} · versão {documento.versao}
        </Text>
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
  );
}

export function ManagePage() {
  const [fileAntigo, setFileAntigo] = useState<File | null>(null);
  const [motivo, setMotivo] = useState("");
  const [fileNovo, setFileNovo] = useState<File | null>(null);
  const [retLoading, setRetLoading] = useState(false);
  const [retError, setRetError] = useState<string | null>(null);
  const [retDoc, setRetDoc] = useState<Documento | null>(null);

  const [fileArquivar, setFileArquivar] = useState<File | null>(null);
  const [hashArquivar, setHashArquivar] = useState("");
  const [arcLoading, setArcLoading] = useState(false);
  const [arcError, setArcError] = useState<string | null>(null);
  const [arcDoc, setArcDoc] = useState<Documento | null>(null);

  async function onRetificar(event: FormEvent) {
    event.preventDefault();
    if (!fileAntigo || !fileNovo || !motivo.trim()) {
      setRetError("Envie o PDF antigo, o PDF novo e o motivo.");
      return;
    }
    setRetLoading(true);
    setRetError(null);
    setRetDoc(null);
    try {
      const hashAntigo = await sha256File(fileAntigo);
      const verificacao = await verificarPorHash(hashAntigo);
      if (verificacao.outcome !== "integro") {
        setRetError(
          "O PDF antigo não está registrado na blockchain. Registre-o antes de retificar."
        );
        return;
      }

      const hashNovo = await sha256File(fileNovo);
      if (hashNovo === hashAntigo) {
        setRetError("O PDF novo precisa ser diferente do PDF antigo.");
        return;
      }

      const doc = await retificarDocumento({
        hashAntigo,
        hashNovo,
        motivo: motivo.trim(),
      });
      setRetDoc(doc);
    } catch (err) {
      setRetError(err instanceof Error ? err.message : "Falha na retificação.");
    } finally {
      setRetLoading(false);
    }
  }

  async function onArquivar(event: FormEvent) {
    event.preventDefault();
    setArcLoading(true);
    setArcError(null);
    setArcDoc(null);
    try {
      const hash = hashArquivar.trim() || (fileArquivar ? await sha256File(fileArquivar) : "");
      if (!hash) {
        setArcError("Informe o hash ou selecione o PDF a arquivar.");
        return;
      }
      const doc = await alterarStatusDocumento({
        hash,
        novoStatus: "ARQUIVADO",
      });
      setArcDoc(doc);
    } catch (err) {
      setArcError(err instanceof Error ? err.message : "Falha ao arquivar.");
    } finally {
      setArcLoading(false);
    }
  }

  return (
    <Stack gap="xl">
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
        <Title order={2}>Gerenciar documentos</Title>
        <Text c="dimmed" mt={6}>
          Retifique um hash publicado ou arquive um documento na blockchain.
        </Text>
      </div>

      <Stack gap="lg">
        <div>
          <Title order={3} mb="sm">
            Retificar
          </Title>
          <Paper
            component="form"
            onSubmit={onRetificar}
            p="lg"
            radius="md"
            withBorder
            style={paperStyle}
          >
            <Stack gap="md">
              <div>
                <Text size="sm" fw={500} mb={6}>
                  PDF antigo (já registrado)
                </Text>
                <FileDropzone file={fileAntigo} onChange={setFileAntigo} />
              </div>
              <div>
                <Text size="sm" fw={500} mb={6}>
                  PDF novo
                </Text>
                <FileDropzone file={fileNovo} onChange={setFileNovo} />
              </div>
              <Textarea
                label="Motivo"
                placeholder="Descreva o motivo da retificação"
                value={motivo}
                onChange={(e) => setMotivo(e.currentTarget.value)}
                minRows={2}
                required
              />
              {retError ? (
                <Alert color="red" variant="light">
                  {retError}
                </Alert>
              ) : null}
              <Button
                type="submit"
                leftSection={<IconReplace size={18} />}
                loading={retLoading}
                disabled={!fileAntigo || !fileNovo || !motivo.trim()}
              >
                Retificar
              </Button>
            </Stack>
          </Paper>
          {retDoc ? (
            <div style={{ marginTop: "1rem" }}>
              <DocResult title="Retificação concluída" documento={retDoc} />
            </div>
          ) : null}
        </div>

        <div>
          <Title order={3} mb="sm">
            Arquivar
          </Title>
          <Paper
            component="form"
            onSubmit={onArquivar}
            p="lg"
            radius="md"
            withBorder
            style={paperStyle}
          >
            <Stack gap="md">
              <TextInput
                label="Hash (opcional se enviar PDF)"
                placeholder="0x…"
                value={hashArquivar}
                onChange={(e) => setHashArquivar(e.currentTarget.value)}
                classNames={{ input: "mono" }}
              />
              <div>
                <Text size="sm" fw={500} mb={6}>
                  Ou selecione o PDF
                </Text>
                <FileDropzone file={fileArquivar} onChange={setFileArquivar} />
              </div>
              {arcError ? (
                <Alert color="red" variant="light">
                  {arcError}
                </Alert>
              ) : null}
              <Button
                type="submit"
                color="orange"
                leftSection={<IconArchive size={18} />}
                loading={arcLoading}
                disabled={!hashArquivar.trim() && !fileArquivar}
              >
                Arquivar
              </Button>
            </Stack>
          </Paper>
          {arcDoc ? (
            <div style={{ marginTop: "1rem" }}>
              <DocResult title="Documento arquivado" documento={arcDoc} />
            </div>
          ) : null}
        </div>
      </Stack>
    </Stack>
  );
}
