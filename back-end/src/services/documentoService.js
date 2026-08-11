const { contract, STATUS_MAP } = require("../config/blockchain");
const prisma = require("../db/prismaClient");
const { STATUS_REVERSE_MAP } = require("../config/blockchain");

// Converte um registro do banco (nosso espelho off-chain) para o shape que a API expõe
function toApiDocumento(dbDoc) {
  return {
    id: dbDoc.id,
    hash: dbDoc.hash,
    idProcesso: dbDoc.idProcesso,
    status: dbDoc.status,
    registrador: dbDoc.registrador,
    timestamp: Number(dbDoc.timestamp),
    versao: dbDoc.versao,
  };
}

/**
 * Registra um documento: envia a transação para o contrato, espera confirmar,
 * e grava o espelho off-chain.
 */
async function registrarDocumento({ hash, idProcesso }) {
  const tx = await contract.registrarDocumento(hash, idProcesso);
  const receipt = await tx.wait();

  const bloco = await receipt.getBlock();
  const timestampMs = Number(bloco.timestamp) * 1000;

  const dbDoc = await prisma.documento.upsert({
    where: { id: hash },
    update: {
      idProcesso,
      status: "PUBLICADO",
      registrador: receipt.from,
      timestamp: BigInt(timestampMs),
      versao: 1,
      hashSubstituto: null,
    },
    create: {
      id: hash,
      hash,
      idProcesso,
      status: "PUBLICADO",
      registrador: receipt.from,
      timestamp: BigInt(timestampMs),
      versao: 1,
    },
  });

  await prisma.evento.create({
    data: {
      docId: hash,
      hash,
      acao: "registro",
      autor: receipt.from,
      timestamp: BigInt(timestampMs),
    },
  });

  return toApiDocumento(dbDoc);
}

/**
 * Verifica um hash. Se o hash bate com um documento já registrado, é íntegro.
 * Se não bate, mas o idProcesso tem outro hash registrado, é divergente (possível
 * adulteração do arquivo). Caso contrário, não encontrado.
 */
async function verificarDocumento({ hash, idProcesso }) {
  const encontrado = await prisma.documento.findUnique({ where: { hash } });

  if (encontrado) {
    return { outcome: "integro", documento: toApiDocumento(encontrado) };
  }

  if (idProcesso) {
    // pega a versão mais recente registrada para esse processo
    const doProcesso = await prisma.documento.findFirst({
      where: { idProcesso },
      orderBy: { timestamp: "desc" },
    });

    if (doProcesso) {
      const alerta = await prisma.alerta.create({
        data: {
          idProcesso,
          hashArquivo: hash,
          hashRegistrado: doProcesso.hash,
          timestamp: BigInt(Date.now()),
        },
      });

      return {
        outcome: "divergente",
        alerta: {
          id: alerta.id,
          idProcesso: alerta.idProcesso,
          hashArquivo: alerta.hashArquivo,
          hashRegistrado: alerta.hashRegistrado,
          timestamp: Number(alerta.timestamp),
        },
      };
    }
  }

  return { outcome: "nao_encontrado" };
}

/**
 * Retifica um documento: registra o novo hash no lugar do antigo, mantendo o motivo
 * e o vínculo entre as duas versões.
 */
async function retificarDocumento({ hashAntigo, hashNovo, motivo }) {
  const tx = await contract.retificarDocumento(hashAntigo, hashNovo, motivo);
  const receipt = await tx.wait();

  const bloco = await receipt.getBlock();
  const timestampMs = Number(bloco.timestamp) * 1000;

  const antigo = await prisma.documento.findUnique({ where: { id: hashAntigo } });

  await prisma.documento.updateMany({
    where: { id: hashAntigo },
    data: { status: "RETIFICADO", hashSubstituto: hashNovo },
  });

  const novo = await prisma.documento.upsert({
    where: { id: hashNovo },
    update: {},
    create: {
      id: hashNovo,
      hash: hashNovo,
      idProcesso: antigo ? antigo.idProcesso : "",
      status: "PUBLICADO",
      registrador: receipt.from,
      timestamp: BigInt(timestampMs),
      versao: antigo ? antigo.versao + 1 : 1,
    },
  });

  await prisma.evento.create({
    data: {
      docId: hashNovo,
      hash: hashNovo,
      acao: "retificacao",
      autor: receipt.from,
      timestamp: BigInt(timestampMs),
    },
  });

  return toApiDocumento(novo);
}

/**
 * Altera o status de um documento (ex: arquivar).
 */
async function alterarStatus({ hash, novoStatus }) {
  const statusIndex = STATUS_REVERSE_MAP[novoStatus];

  const tx = await contract.alterarStatus(hash, statusIndex);
  const receipt = await tx.wait();

  const bloco = await receipt.getBlock();
  const timestampMs = Number(bloco.timestamp) * 1000;

  const dbDoc = await prisma.documento.update({
    where: { id: hash },
    data: { status: novoStatus },
  });

  await prisma.evento.create({
    data: {
      docId: hash,
      hash,
      acao: novoStatus === "ARQUIVADO" ? "arquivamento" : "retificacao",
      autor: receipt.from,
      timestamp: BigInt(timestampMs),
    },
  });

  return toApiDocumento(dbDoc);
}

module.exports = { toApiDocumento, registrarDocumento, verificarDocumento, retificarDocumento, alterarStatus, STATUS_MAP };