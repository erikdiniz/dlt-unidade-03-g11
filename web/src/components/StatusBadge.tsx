import { Badge } from "@mantine/core";
import type { StatusDocumento, VerifyOutcome } from "../lib/types";

const outcomeConfig: Record<
  VerifyOutcome,
  { label: string; color: string }
> = {
  integro: { label: "Íntegro", color: "teal" },
  divergente: { label: "Divergente", color: "orange" },
  nao_encontrado: { label: "Não encontrado", color: "gray" },
};

const documentStatusConfig: Record<
  StatusDocumento,
  { label: string; color: string }
> = {
  PUBLICADO: { label: "Publicado", color: "teal" },
  RETIFICADO: { label: "Retificado", color: "yellow" },
  ARQUIVADO: { label: "Arquivado", color: "red" },
};

type OutcomeProps = {
  outcome: VerifyOutcome;
};

export function StatusBadge({ outcome }: OutcomeProps) {
  const item = outcomeConfig[outcome];
  return (
    <Badge size="lg" variant="light" color={item.color} radius="sm">
      {item.label}
    </Badge>
  );
}

type DocumentStatusProps = {
  status: StatusDocumento;
};

export function DocumentStatusBadge({ status }: DocumentStatusProps) {
  const item = documentStatusConfig[status];
  return (
    <Badge size="lg" variant="filled" color={item.color} radius="sm">
      {item.label}
    </Badge>
  );
}
