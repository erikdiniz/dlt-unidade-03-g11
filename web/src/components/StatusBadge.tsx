import { Badge } from "@mantine/core";
import type { VerifyOutcome } from "../lib/types";

const config: Record<
  VerifyOutcome,
  { label: string; color: string }
> = {
  integro: { label: "Íntegro", color: "teal" },
  divergente: { label: "Divergente", color: "orange" },
  nao_encontrado: { label: "Não encontrado", color: "gray" },
};

type Props = {
  outcome: VerifyOutcome;
};

export function StatusBadge({ outcome }: Props) {
  const item = config[outcome];
  return (
    <Badge size="lg" variant="light" color={item.color} radius="sm">
      {item.label}
    </Badge>
  );
}
