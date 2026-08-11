import { Group, Text, rem, ThemeIcon } from "@mantine/core";
import { Dropzone, MIME_TYPES, type FileWithPath } from "@mantine/dropzone";
import { IconFileTypePdf, IconUpload, IconX } from "@tabler/icons-react";
import { useState } from "react";

type Props = {
  file: File | null;
  onChange: (file: File | null) => void;
};

function formatBytes(size: number): string {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

export function FileDropzone({ file, onChange }: Props) {
  const [error, setError] = useState<string | null>(null);

  function handleDrop(files: FileWithPath[]) {
    const next = files[0] ?? null;
    if (!next) {
      onChange(null);
      return;
    }
    setError(null);
    onChange(next);
  }

  return (
    <>
      <Dropzone
        onDrop={handleDrop}
        onReject={() => {
          setError("Envie um único arquivo PDF.");
          onChange(null);
        }}
        maxFiles={1}
        accept={[MIME_TYPES.pdf]}
        maxSize={20 * 1024 ** 2}
        radius="md"
        style={{
          borderWidth: 1.5,
          background: "rgba(255,255,255,0.02)",
        }}
      >
        <Group justify="center" gap="md" mih={140} style={{ pointerEvents: "none" }}>
          <Dropzone.Accept>
            <ThemeIcon size={52} radius="xl" variant="light" color="teal">
              <IconUpload style={{ width: rem(28), height: rem(28) }} stroke={1.5} />
            </ThemeIcon>
          </Dropzone.Accept>
          <Dropzone.Reject>
            <ThemeIcon size={52} radius="xl" variant="light" color="red">
              <IconX style={{ width: rem(28), height: rem(28) }} stroke={1.5} />
            </ThemeIcon>
          </Dropzone.Reject>
          <Dropzone.Idle>
            <ThemeIcon size={52} radius="xl" variant="light" color="tealAccent">
              <IconFileTypePdf style={{ width: rem(28), height: rem(28) }} stroke={1.5} />
            </ThemeIcon>
          </Dropzone.Idle>

          <div>
            <Text size="lg" inline fw={600}>
              Arraste o PDF ou clique para selecionar
            </Text>
            <Text size="sm" c="dimmed" inline mt={8}>
              Apenas PDF · até 20 MB · hash calculado no navegador
            </Text>
            {file ? (
              <Text size="sm" mt="sm" c="teal.3">
                {file.name} · {formatBytes(file.size)}
              </Text>
            ) : null}
          </div>
        </Group>
      </Dropzone>
      {error ? (
        <Text c="red.4" size="sm" mt="xs">
          {error}
        </Text>
      ) : null}
    </>
  );
}
