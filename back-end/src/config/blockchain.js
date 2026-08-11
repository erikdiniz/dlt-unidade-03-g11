const { ethers } = require("ethers");
const fs = require("fs");
const path = require("path");

const abi = JSON.parse(
  fs.readFileSync(
    path.join(__dirname, "..", "contracts", "SPDIRegistry.abi.json"),
    "utf-8"
  )
);

const provider = new ethers.JsonRpcProvider(process.env.RPC_URL);
const wallet = new ethers.Wallet(process.env.BACKEND_PRIVATE_KEY, provider);
const contract = new ethers.Contract(process.env.CONTRACT_ADDRESS, abi, wallet);

// Enum StatusDocumento do contrato: 0=PUBLICADO, 1=RETIFICADO, 2=ARQUIVADO
const STATUS_MAP = ["PUBLICADO", "RETIFICADO", "ARQUIVADO"];
const STATUS_REVERSE_MAP = { PUBLICADO: 0, RETIFICADO: 1, ARQUIVADO: 2 };

module.exports = { provider, wallet, contract, STATUS_MAP, STATUS_REVERSE_MAP };
