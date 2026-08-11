const express = require("express");
const documentoService = require("../services/documentoService");
const { contract } = require("../config/blockchain");

const router = express.Router();

router.post("/", async (req, res) => {
  const { hash, idProcesso } = req.body;

  if (!hash || !idProcesso) {
    return res.status(400).json({ erro: "hash e idProcesso são obrigatórios." });
  }

  if (!/^0x[0-9a-fA-F]{64}$/.test(hash)) {
    return res.status(400).json({ erro: "hash deve ser '0x' + 64 hex (SHA-256)." });
  }

  try {
    const documento = await documentoService.registrarDocumento({ hash, idProcesso });
    return res.status(201).json(documento);
  } catch (err) {
    console.error("Erro ao registrar documento:", err);

    let errorName = err.reason;
    if (!errorName && err.data) {
      try {
        const parsed = contract.interface.parseError(err.data);
        errorName = parsed?.name;
      } catch (_) {
        // data não corresponde a nenhum erro do ABI
      }
    }

    if (errorName === "DocumentoJaExiste") {
      return res.status(409).json({ erro: "Documento já registrado (hash duplicado)." });
    }
    if (errorName === "HashInvalido") {
      return res.status(400).json({ erro: "Hash inválido." });
    }

    return res.status(500).json({ erro: "Falha ao registrar documento na blockchain." });
  }
});

router.post("/:hash/retificacao", async (req, res) => {
  const { hash } = req.params; // hashAntigo
  const { hashNovo, motivo } = req.body;

  if (!hashNovo || !motivo) {
    return res.status(400).json({ erro: "hashNovo e motivo são obrigatórios." });
  }
  if (!/^0x[0-9a-fA-F]{64}$/.test(hashNovo)) {
    return res.status(400).json({ erro: "hashNovo deve ser '0x' + 64 hex (SHA-256)." });
  }

  try {
    const documento = await documentoService.retificarDocumento({ hashAntigo: hash, hashNovo, motivo });
    return res.status(200).json(documento);
  } catch (err) {
    console.error("Erro ao retificar documento:", err);

    let errorName = err.reason;
    if (!errorName && err.data) {
      try {
        errorName = contract.interface.parseError(err.data)?.name;
      } catch (_) {}
    }

    if (errorName === "DocumentoNaoEncontrado") {
      return res.status(404).json({ erro: "Documento original não encontrado." });
    }
    if (errorName === "DocumentoJaExiste") {
      return res.status(409).json({ erro: "hashNovo já está registrado." });
    }
    if (errorName === "HashInvalido") {
      return res.status(400).json({ erro: "hashNovo inválido." });
    }

    return res.status(500).json({ erro: "Falha ao retificar documento na blockchain." });
  }
});

router.post("/:hash/status", async (req, res) => {
  const { hash } = req.params;
  const { novoStatus } = req.body;

  if (!["PUBLICADO", "RETIFICADO", "ARQUIVADO"].includes(novoStatus)) {
    return res.status(400).json({ erro: "novoStatus deve ser PUBLICADO, RETIFICADO ou ARQUIVADO." });
  }

  try {
    const documento = await documentoService.alterarStatus({ hash, novoStatus });
    return res.status(200).json(documento);
  } catch (err) {
    console.error("Erro ao alterar status:", err);

    let errorName = err.reason;
    if (!errorName && err.data) {
      try {
        errorName = contract.interface.parseError(err.data)?.name;
      } catch (_) {}
    }

    if (errorName === "DocumentoNaoEncontrado") {
      return res.status(404).json({ erro: "Documento não encontrado." });
    }

    return res.status(500).json({ erro: "Falha ao alterar status na blockchain." });
  }
});


module.exports = router;