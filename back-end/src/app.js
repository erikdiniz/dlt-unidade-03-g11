const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");

const documentosRouter = require("./routes/documentos");
const verificacoesRouter = require("./routes/verificacoes");
const eventosRouter = require("./routes/eventos");
const alertasRouter = require("./routes/alertas");
const authRouter = require("./routes/auth");
const requireAdmin = require("./middleware/requireAdmin");

const app = express();

// Reflect request Origin + allow cookies (needed after credentials: "include").
// Equivalent to the previous open cors(), but compatible with credentialed fetch.
app.use(
  cors({
    origin: true,
    credentials: true,
  })
);
app.use(express.json());
app.use(cookieParser());

app.use("/api/auth", authRouter);
app.use("/api/verificacoes", verificacoesRouter);
app.use("/api/documentos", requireAdmin, documentosRouter);
app.use("/api/eventos", requireAdmin, eventosRouter);
app.use("/api/alertas", requireAdmin, alertasRouter);

app.get("/health", (req, res) => res.json({ status: "ok" }));

module.exports = app;
