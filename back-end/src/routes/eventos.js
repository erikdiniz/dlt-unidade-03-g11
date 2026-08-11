const express = require("express");
const prisma = require("../db/prismaClient");

const router = express.Router();

router.get("/", async (req, res) => {
  try {
    const eventos = await prisma.evento.findMany({
      orderBy: { timestamp: "desc" },
      take: 200, // evita mandar o histórico inteiro a cada poll de 500ms
    });

    return res.status(200).json(
      eventos.map((e) => ({
        docId: e.docId,
        hash: e.hash,
        acao: e.acao,
        autor: e.autor,
        timestamp: Number(e.timestamp),
      }))
    );
  } catch (err) {
    console.error("Erro ao listar eventos:", err);
    return res.status(500).json({ erro: "Falha ao listar eventos." });
  }
});

module.exports = router;
