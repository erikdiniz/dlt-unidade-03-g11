import type {
  AlertaDivergencia,
  Documento,
  EventoCustodia,
  StatusDocumento,
  TipoArtefato,
  VerifyResult,
} from "../lib/types";
import { apiRequest } from "./client";

type ApiDocumento = Omit<Documento, "tipo"> & { tipo?: TipoArtefato };

function toDocumento(doc: ApiDocumento, tipo?: TipoArtefato): Documento {
  return {
    ...doc,
    tipo: doc.tipo ?? tipo ?? "ProvaDigital",
  };
}

export async function registrarDocumento(input: {
  hash: string;
  idProcesso: string;
}): Promise<Documento> {
  const doc = await apiRequest<ApiDocumento>("/api/documentos", {
    method: "POST",
    body: JSON.stringify({
      hash: input.hash,
      idProcesso: input.idProcesso,
    }),
  });
  return toDocumento(doc);
}

export async function verificarPorHash(hash: string): Promise<VerifyResult> {
  const result = await apiRequest<VerifyResult>("/api/verificacoes", {
    method: "POST",
    body: JSON.stringify({ hash }),
  });
  return {
    ...result,
    documento: result.documento
      ? toDocumento(result.documento)
      : undefined,
  };
}

export async function verificarContraProcesso(input: {
  hash: string;
  idProcesso: string;
}): Promise<VerifyResult> {
  const result = await apiRequest<VerifyResult>("/api/verificacoes", {
    method: "POST",
    body: JSON.stringify({
      hash: input.hash,
      idProcesso: input.idProcesso,
    }),
  });
  return {
    ...result,
    documento: result.documento
      ? toDocumento(result.documento)
      : undefined,
  };
}

export async function listarEventos(): Promise<EventoCustodia[]> {
  return apiRequest<EventoCustodia[]>("/api/eventos");
}

export async function listarAlertas(): Promise<AlertaDivergencia[]> {
  return apiRequest<AlertaDivergencia[]>("/api/alertas");
}

export async function retificarDocumento(input: {
  hashAntigo: string;
  hashNovo: string;
  motivo: string;
}): Promise<Documento> {
  const encoded = encodeURIComponent(input.hashAntigo);
  const doc = await apiRequest<ApiDocumento>(
    `/api/documentos/${encoded}/retificacao`,
    {
      method: "POST",
      body: JSON.stringify({
        hashNovo: input.hashNovo,
        motivo: input.motivo,
      }),
    }
  );
  return toDocumento(doc);
}

export async function alterarStatusDocumento(input: {
  hash: string;
  novoStatus: StatusDocumento;
}): Promise<Documento> {
  const encoded = encodeURIComponent(input.hash);
  const doc = await apiRequest<ApiDocumento>(
    `/api/documentos/${encoded}/status`,
    {
      method: "POST",
      body: JSON.stringify({ novoStatus: input.novoStatus }),
    }
  );
  return toDocumento(doc);
}

export type AuthRole = "admin" | "guest";

export async function login(input: {
  email: string;
  password: string;
}): Promise<{ role: "admin" }> {
  return apiRequest<{ role: "admin" }>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({
      email: input.email,
      password: input.password,
    }),
  });
}

export async function logout(): Promise<void> {
  await apiRequest<{ ok: boolean }>("/api/auth/logout", {
    method: "POST",
  });
}

export async function getMe(): Promise<{ role: AuthRole }> {
  return apiRequest<{ role: AuthRole }>("/api/auth/me");
}
