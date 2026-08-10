import type { StoreState } from "./store";

const SAMPLE_HASH = "0x" + "ab".repeat(32);

export function seedState(): StoreState {
  const docId = "seed-doc-1";
  return {
    documentos: [
      {
        id: docId,
        hash: SAMPLE_HASH,
        idProcesso: "1234567-89.2024.8.15.0001",
        tipo: "DecisaoJudicial",
        status: "PUBLICADO",
        registrador: "0xSeedRegistrar",
        timestamp: Date.UTC(2024, 0, 15, 12, 0, 0),
        versao: 1,
      },
    ],
    eventos: [
      {
        docId,
        hash: SAMPLE_HASH,
        acao: "registro",
        autor: "0xSeedRegistrar",
        timestamp: Date.UTC(2024, 0, 15, 12, 0, 0),
      },
    ],
    alertas: [],
  };
}
