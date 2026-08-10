import type {
  Documento,
  EventoCustodia,
  AlertaDivergencia,
  TipoArtefato,
  VerifyResult,
} from "../lib/types";
import { getStore, replaceStore } from "./store";

export { resetStore } from "./store";

function delay(ms = 350): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function docIdFor(hash: string, idProcesso: string): string {
  return `doc-${hash.slice(2, 10)}-${idProcesso.slice(0, 8)}`;
}

export async function registrarDocumento(input: {
  hash: string;
  idProcesso: string;
  tipo: TipoArtefato;
}): Promise<Documento> {
  await delay();
  const store = getStore();
  if (store.documentos.some((d) => d.hash === input.hash)) {
    throw new Error("Hash já registrado");
  }
  const now = Date.now();
  const id = docIdFor(input.hash, input.idProcesso);
  const doc: Documento = {
    id,
    hash: input.hash,
    idProcesso: input.idProcesso,
    tipo: input.tipo,
    status: "PUBLICADO",
    registrador: "0xMockRegistrar",
    timestamp: now,
    versao: 1,
  };
  replaceStore({
    ...store,
    documentos: [...store.documentos, doc],
    eventos: [
      {
        docId: id,
        hash: input.hash,
        acao: "registro",
        autor: "0xMockRegistrar",
        timestamp: now,
      },
      ...store.eventos,
    ],
  });
  return doc;
}

export async function verificarPorHash(hash: string): Promise<VerifyResult> {
  await delay();
  const doc = getStore().documentos.find((d) => d.hash === hash);
  if (!doc) return { outcome: "nao_encontrado" };
  return { outcome: "integro", documento: doc };
}

export async function verificarContraProcesso(input: {
  hash: string;
  idProcesso: string;
}): Promise<VerifyResult> {
  await delay();
  const store = getStore();
  const doc = store.documentos.find((d) => d.idProcesso === input.idProcesso);
  if (!doc) return { outcome: "nao_encontrado" };
  if (doc.hash === input.hash) {
    return { outcome: "integro", documento: doc };
  }
  const alerta = {
    id: `alerta-${Date.now()}`,
    idProcesso: input.idProcesso,
    hashArquivo: input.hash,
    hashRegistrado: doc.hash,
    timestamp: Date.now(),
  };
  replaceStore({
    ...store,
    alertas: [alerta, ...store.alertas],
  });
  return { outcome: "divergente", documento: doc, alerta };
}

export async function listarEventos(): Promise<EventoCustodia[]> {
  // Keep poll-friendly: no artificial delay on the event feed.
  return [...getStore().eventos].sort((a, b) => b.timestamp - a.timestamp);
}

export async function listarAlertas(): Promise<AlertaDivergencia[]> {
  await delay(200);
  return [...getStore().alertas].sort((a, b) => b.timestamp - a.timestamp);
}
