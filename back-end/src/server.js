require("dotenv").config();

const app = require("./app");
const { iniciarIndexador } = require("./services/indexerService");

const PORT = process.env.PORT || 3000;

iniciarIndexador();

app.listen(PORT, () => {
  console.log(`SPDI backend rodando em http://localhost:${PORT}`);
});
