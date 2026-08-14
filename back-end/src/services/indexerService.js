const { contract, STATUS_MAP } = require("../config/blockchain");
const prisma = require("../db/prismaClient");

async function registrarEvento({ docId, hash, acao, autor, timestampMs }) {
  await prisma.evento.create({
    data: { docId, hash, acao, autor, timestamp: BigInt(timestampMs) },
  });
}

/**
 * Sobe os listeners de eventos do contrato. Roda em paralelo às rotas da API:
 * garante que retificações/arquivamentos feitos por qualquer conta (não só
 * pelo backend) apareçam no banco local e em GET /api/eventos.
 *
 * OBS: como o campo "tipo" não existe no contrato, documentos registrados
 * fora desta API (sem passar por documentoService.registrarDocumento)
 * entram no banco com tipo "DESCONHECIDO" até alguém corrigir manualmente.
 */
function iniciarIndexador() {
    contract.on("DocumentoRegistrado", async (hashDocumento, idProcesso, registrador, timestamp, event) => {
    const timestampMs = Number(timestamp) * 1000;

    await prisma.documento.upsert({
      where: { hash: hashDocumento },
      update: {
        idProcesso,
        status: "PUBLICADO",
        registrador,
        timestamp: BigInt(timestampMs),
      },
      create: {
        id: hashDocumento,
        hash: hashDocumento,
        idProcesso,
        status: "PUBLICADO",
        registrador,
        timestamp: BigInt(timestampMs),
        versao: 1,
      },
    });

    try {
      await registrarEvento({
        docId: hashDocumento,
        hash: hashDocumento,
        acao: "registro",
        autor: registrador,
        timestampMs,
      });
    } catch (e) {
      if (e.code !== 'P2002') throw e;
    }
  });

  contract.on("DocumentoRetificado", async (hashAntigo, hashNovo, motivo, autor, event) => {
    const bloco = await event.log.getBlock();
    const timestampMs = Number(bloco.timestamp) * 1000;

    const antigo = await prisma.documento.findUnique({ where: { id: hashAntigo } });

    await prisma.documento.upsert({
      where: { id: hashNovo },
      update: {},
      create: {
        id: hashNovo,
        hash: hashNovo,
        idProcesso: antigo ? antigo.idProcesso : "",
        status: "PUBLICADO",
        registrador: autor,
        timestamp: BigInt(timestampMs),
        versao: antigo ? antigo.versao + 1 : 1,
      },
    });

    await prisma.documento.updateMany({
      where: { id: hashAntigo },
      data: { status: "RETIFICADO", hashSubstituto: hashNovo },
    });

    await registrarEvento({
      docId: hashNovo,
      hash: hashNovo,
      acao: "retificacao",
      autor,
      timestampMs,
    });
  });

  contract.on("StatusAtualizado", async (hashDocumento, novoStatus, timestamp, event) => {
    const timestampMs = Number(timestamp) * 1000;
    const statusStr = STATUS_MAP[Number(novoStatus)];

    // DocumentoRetificado já emite StatusAtualizado com RETIFICADO — evita duplicar o registro de evento
    if (statusStr === "ARQUIVADO") {
      await prisma.documento.updateMany({
        where: { id: hashDocumento },
        data: { status: statusStr },
      });

      const doc = await prisma.documento.findUnique({ where: { id: hashDocumento } });

      await registrarEvento({
        docId: hashDocumento,
        hash: hashDocumento,
        acao: "arquivamento",
        autor: doc ? doc.registrador : "desconhecido",
        timestampMs,
      });
    }
  });

  console.log("Indexador de eventos do SPDIRegistry iniciado.");
}

module.exports = { iniciarIndexador };
