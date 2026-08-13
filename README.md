# SPDI — Sistema de Prova Digital Imutável

Portal para registro, verificação e auditoria de documentos em blockchain (Ethereum/Hardhat).

Pré-requisitos: **Node.js** `v18+` e **npm** `v9+`. Três terminais (nó Hardhat, back-end e web). Sempre que o `hardhat node` reiniciar, a chain zera: faça o deploy de novo e atualize `CONTRACT_ADDRESS`.

---

## Como executar

### Blockchain

```bash
cd blockchain
npm install
npx hardhat compile
```

`npm install` instala Hardhat, OpenZeppelin, TypeChain e as bibliotecas de teste. `npx hardhat compile` gera as ABIs, bytecodes e as tipagens TypeScript via TypeChain.

Rode a suíte de testes unitários (registro, retificação, alteração de status, eventos e controle de acesso):

```bash
npx hardhat test
```

O nó local sobe em `http://127.0.0.1:8545` com 20 contas pré-financiadas. Mantenha esse terminal aberto.

```bash
npx hardhat node
```

Em **outro terminal**, o deploy. Copie o endereço impresso para `CONTRACT_ADDRESS` no `.env` do back-end.

```bash
cd blockchain
npx hardhat run scripts/deploy.ts --network localhost
```

### Back-end

Crie `back-end/.env` (ajuste `CONTRACT_ADDRESS` após o deploy):

```env
RPC_URL=http://127.0.0.1:8545/
BACKEND_PRIVATE_KEY=0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
CONTRACT_ADDRESS=0x5FbDB2315678afecb367f032d93F642f64180aa3
DATABASE_URL="file:./dev.db"
PORT=3000
ADMIN_EMAIL=admin@gmail.com
ADMIN_PASSWORD=admin123
JWT_SECRET=altere-este-segredo
CORS_ORIGIN=http://localhost:5173,http://127.0.0.1:5173
```

`BACKEND_PRIVATE_KEY` é a conta #0 do Hardhat (já recebe `REGISTRAR_ROLE` no deploy). Só use no ambiente local.

| Variável | Função |
| --- | --- |
| `RPC_URL` | RPC do nó Hardhat |
| `BACKEND_PRIVATE_KEY` | Carteira com `REGISTRAR_ROLE` |
| `CONTRACT_ADDRESS` | Endereço após o deploy |
| `DATABASE_URL` | SQLite (`file:./dev.db`) |
| `PORT` | API (padrão `3000`) |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Login do portal |
| `JWT_SECRET` | Assinatura do cookie de sessão |
| `CORS_ORIGIN` | Origens do front-end |

```bash
cd back-end
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run dev
```

### Web

Crie `web/.env` com `VITE_API_URL=http://localhost:3000`.

```bash
cd web
npm install
npm run dev
```

Abra a URL do Vite (em geral `http://localhost:5173`). Login admin: `ADMIN_EMAIL` e `ADMIN_PASSWORD`.

---

## Estrutura

```text
lab4/
├── blockchain/                  # Smart contract SPDIRegistry
│   ├── contracts/SPDI.sol       # Contrato (registro, verificação, retificação, status)
│   ├── scripts/deploy.ts        # Deploy na rede local
│   ├── test/SPDIRegistry.test.ts # Suíte de testes automatizados
│   ├── hardhat.config.ts        # Hardhat e compilador
│   ├── package.json             # Dependências e scripts npm
│   └── tsconfig.json            # TypeScript
├── back-end/                    # API Express + ethers.js + Prisma (SQLite)
│   ├── prisma/schema.prisma     # Modelos Documento, Evento
│   └── src/
│       ├── app.js               # Rotas e middlewares
│       ├── server.js            # Bootstrap + indexador da chain
│       ├── auth/                # Credenciais e JWT
│       ├── config/blockchain.js # Provider, wallet e contrato
│       ├── routes/              # auth, documentos, verificacoes, eventos
│       └── services/            # documentoService, indexerService
└── web/                         # Front-end React (Vite + Mantine)
    └── src/
        ├── pages/               # verificar, login, registrar, gerenciar, auditoria
        ├── api/                 # Cliente HTTP
        ├── auth/                # Sessão admin
        └── components/
```

---

## Módulos

### Blockchain — `SPDIRegistry`

Módulo de *Smart Contract* desenvolvido para a gestão de integridade, imutabilidade e rastreabilidade de documentos em rede DLT/Blockchain (Ethereum/Hardhat). O contrato inteligente `SPDIRegistry` provê suporte a registro de hash atrelado a ID de processo, verificação pública, retificação encadeada de versões e alteração de status.

**Tecnologias utilizadas**

* **Solidity** (`^0.8.20`): linguagem do contrato inteligente.
* **Hardhat**: ambiente de desenvolvimento, compilação, nó local e deploy.
* **TypeScript**: tipagem estática para testes automatizados e scripts de deploy.
* **OpenZeppelin Contracts**: módulo `AccessControl` para governança de permissões.
* **TypeChain**: geração de bindings TypeScript a partir de ABIs Solidity.
* **Chai & Mocha**: suíte de testes.

### Back-end — API

Integra Express, ethers.js e Prisma (SQLite). Espelha documentos e eventos de custódia e indexa o que a chain emite. Sessão de admin via JWT em cookie httpOnly.

**Tecnologias utilizadas**

* **Express**: API HTTP.
* **ethers.js**: chamadas ao contrato `SPDIRegistry`.
* **Prisma + SQLite**: persistência local (espelho de documentos e eventos).
* **jsonwebtoken**: sessão de administrador em cookie httpOnly.
* **cors** / **cookie-parser** / **dotenv**: CORS, cookies e variáveis de ambiente.
* **Node.js test runner** + **Supertest**: testes da API.
* **Nodemon**: recarga em desenvolvimento.

| Método | Caminho | Auth | Descrição |
| --- | --- | --- | --- |
| `GET` | `/health` | — | Health check |
| `POST` | `/api/auth/login` | — | Login admin (cookie) |
| `POST` | `/api/auth/logout` | — | Encerra sessão |
| `GET` | `/api/auth/me` | — | `admin` ou `guest` |
| `POST` | `/api/verificacoes` | — | Verifica hash (`idProcesso` opcional) |
| `POST` | `/api/documentos` | admin | Registra hash + id de processo |
| `POST` | `/api/documentos/:hash/retificacao` | admin | Encadeia versão (`hashNovo`, `motivo`) |
| `POST` | `/api/documentos/:hash/status` | admin | `PUBLICADO`, `RETIFICADO` ou `ARQUIVADO` |
| `GET` | `/api/eventos` | admin | Eventos de custódia |

### Front-end — Portal

Interface para registrar PDFs (hash SHA-256 no navegador), verificar integridade e auditar a custódia.

**Tecnologias utilizadas**

* **React** (`19`): interface do portal.
* **TypeScript**: tipagem estática.
* **Vite**: bundler e servidor de desenvolvimento.
* **Mantine**: componentes de UI (core, dropzone, notifications).
* **React Router**: rotas (`/verificar`, `/login`, `/registrar`, `/gerenciar`, `/auditoria`).
* **Tabler Icons**: ícones.
* **Vitest** + **Testing Library**: testes.
* **Oxlint**: lint.