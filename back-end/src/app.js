const express = require("express");
const cors = require("cors");

const documentosRouter = require("./routes/documentos");
const verificacoesRouter = require("./routes/verificacoes");
const eventosRouter = require("./routes/eventos");
const alertasRouter = require("./routes/alertas");

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/documentos", documentosRouter);
app.use("/api/verificacoes", verificacoesRouter);
app.use("/api/eventos", eventosRouter);
app.use("/api/alertas", alertasRouter);

app.get("/health", (req, res) => res.json({ status: "ok" }));

module.exports = app;
