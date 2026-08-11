const express = require("express");
const documentoService = require("../services/documentoService");

const router = express.Router();

router.post("/", async (req, res) => {
  const { hash, idProcesso } = req.body;

  if (!hash) {
    return res.status(400).json({ erro: "hash é obrigatório." });
  }
  if (!/^0x[0-9a-fA-F]{64}$/.test(hash)) {
    return res.status(400).json({ erro: "hash deve ser '0x' + 64 hex (SHA-256)." });
  }

  try {
    const resultado = await documentoService.verificarDocumento({ hash, idProcesso });
    return res.status(200).json(resultado);
  } catch (err) {
    console.error("Erro ao verificar documento:", err);
    return res.status(500).json({ erro: "Falha ao verificar documento." });
  }
});

module.exports = router;

