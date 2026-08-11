const express = require("express");
const prisma = require("../db/prismaClient");

const router = express.Router();

router.get("/", async (req, res) => {
  try {
    const alertas = await prisma.alerta.findMany({
      orderBy: { timestamp: "desc" },
      take: 200,
    });

    return res.status(200).json(
      alertas.map((a) => ({
        id: a.id,
        idProcesso: a.idProcesso,
        hashArquivo: a.hashArquivo,
        hashRegistrado: a.hashRegistrado,
        timestamp: Number(a.timestamp),
      }))
    );
  } catch (err) {
    console.error("Erro ao listar alertas:", err);
    return res.status(500).json({ erro: "Falha ao listar alertas." });
  }
});

module.exports = router;
