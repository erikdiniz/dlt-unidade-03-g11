export type StatusDocumento = "PUBLICADO" | "RETIFICADO" | "ARQUIVADO";
export type TipoArtefato = "DecisaoJudicial" | "ProvaDigital";

export type Documento = {
  id: string;
  hash: string;
  idProcesso: string;
  tipo?: TipoArtefato;
  status: StatusDocumento;
  registrador: string;
  timestamp: number;
  versao: number;
};

export type EventoCustodia = {
  docId: string;
  hash: string;
  acao: "registro" | "retificacao" | "arquivamento";
  autor: string;
  timestamp: number;
};

export type AlertaDivergencia = {
  id: string;
  idProcesso: string;
  hashArquivo: string;
  hashRegistrado: string;
  timestamp: number;
};

export type VerifyOutcome = "integro" | "divergente" | "nao_encontrado";

export type VerifyResult = {
  outcome: VerifyOutcome;
  documento?: Documento;
  alerta?: AlertaDivergencia;
};
