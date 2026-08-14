# SPDI — Sistema de Prova Digital Imutável

Portal para registro, verificação e auditoria de documentos em blockchain (Ethereum/Hardhat).

## O problema

Processos judiciais dependem de documentos digitais (petições, sentenças, laudos, procurações) que são assinados e, a partir daí, devem permanecer inalterados. Em sistemas tradicionais, uma cópia pode ser editada depois da assinatura sem que o destinatário perceba com facilidade. O SPDI registra o hash SHA-256 do documento na blockchain no momento do registro, atrelado a um identificador de processo. Qualquer alteração posterior no arquivo produz um hash diferente, o que permite comprovar se o documento ainda é o mesmo que foi assinado e publicado — ou se foi adulterado.

## Integrantes

Problema especificado e solução proposta por Giovanne de Carvalho, Escola Superior da Magistratura da Paraíba
Desenvolvedores:
- Adriano Porto Andrade Júnior
- Erik Diniz Beserra
- Iorran Santos de Lira

---

Pré-requisitos: **Node.js** `v18+` e **npm** `v9+`. Três terminais (infra, backend e web). Sempre que o `hardhat node` reiniciar, a chain zera: faça o deploy de novo e atualize `CONTRACT_ADDRESS`.

---

## Como executar

### Infra

```bash
cd infra
docker compose --profile blockchain up -d
docker compose logs -f rpcnode # Ver logs apenas do nó RPC (ponto de entrada das requisições)
docker compose --profile blockchain down # Parar e remover os containers (preserva os blocos e dados gravados)
docker compose --profile blockchain down -v # Reset total (remove containers e limpa os dados da blockchain/volumes)
```

### Smart contract

```bash
cd smart-contract
npm install
npx hardhat compile
npx hardhat run scripts/deploy.ts --network localhost
```

### Back-end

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
├── infra/                           # Rede privada Hyperledger Besu & Block Explorer
│   ├── nodes/                       # Configurações e dados dos validadores e nó RPC
│   ├── docker-compose.yml           # Containers do Besu (consenso QBFT) e Explorer
│   └── README.md                    # Instruções da rede, logs e solução de problemas
│
├── smart-contract/                 # Smart contract SPDIRegistry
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

### Smart contract — `SPDIRegistry`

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

### Infraestrutura — Rede Blockchain

Módulo responsável pelo provisionamento e orquestração da rede blockchain privada baseada em **Hyperledger Besu**. Mantém a infraestrutura resiliente com nós validadores em consenso QBFT (*Quorum Byzantine Fault Tolerant*), um nó de acesso RPC exposto para a API do back-end e um explorador de blocos (*Block Explorer*) para acompanhamento visual da rede.

**Tecnologias utilizadas**

* **Hyperledger Besu**: cliente Ethereum voltado para redes corporativas e privadas.
* **Consenso QBFT**: algoritmo de consenso tolerante a falhas bizantinas para validação rápida de blocos.
* **Docker & Docker Compose**: conteinerização e orquestração dos nós da rede (`rpcnode`, validadores) e do explorador.
* **Block Explorer**: interface web para auditoria visual de transações, blocos e contratos.

---
