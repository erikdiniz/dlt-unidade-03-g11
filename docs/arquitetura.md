```mermaid
flowchart TB
    %% --- ESTILOS ---
    classDef offchain fill:#f9f9f9,stroke:#333,stroke-width:2px;
    classDef onchain fill:#e1f5fe,stroke:#0288d1,stroke-width:2px;
    classDef external fill:#fff3e0,stroke:#f57c00,stroke-width:2px;
    classDef api fill:#e8f5e9,stroke:#2e7d32,stroke-width:2px;
    classDef auth fill:#fce4ec,stroke:#c2185b,stroke-width:2px;
    %% --- FRONT-END ---
    subgraph FRONTEND["FRONT-END — Portal Web (React / Vite / Mantine)"]
        FRONT_PUB["/verificar (publico)<br/>Calcula SHA-256 no navegador"]:::offchain
        FRONT_ADMIN["/registrar, /gerenciar (admin)<br/>Envia o PDF bruto"]:::auth
    end
    %% --- BACK-END ---
    subgraph BACKEND["BACK-END — API SPDI (Express)"]
        API["API REST<br/>documentos, verificacoes, eventos"]:::api
        HASH_ENG["Motor SHA-256 (servidor)<br/>Calcula hash do PDF recebido"]:::offchain
        RELAYER["ethers.js<br/>Assina transacoes com wallet"]:::offchain
        DB[("Prisma + SQLite<br/>espelho local: Documento, Evento")]:::offchain
        API --> HASH_ENG
        HASH_ENG --> RELAYER
        API --> DB
    end
    %% --- SMART CONTRACT ---
    subgraph CONTRACT["SMART CONTRACT — SPDIRegistry.sol"]
        SC["AccessControl: REGISTRAR_ROLE<br/>registrarDocumento / retificarDocumento<br/>alterarStatus / verificarDocumento"]:::onchain
        STATUS["enum StatusDocumento<br/>PUBLICADO / RETIFICADO / ARQUIVADO"]:::onchain
        SC --- STATUS
    end
    %% --- REDE BLOCKCHAIN ---
    subgraph REDE["REDE BLOCKCHAIN — Hyperledger Besu (consenso QBFT)"]
        VALIDADORES["3 nos validadores<br/>besu01, besu02, besu03"]:::external
        RPC["rpcnode<br/>JSON-RPC :8545"]:::external
        EXPL["Block Explorer :5000"]:::external
        VALIDADORES --- RPC
        RPC --- EXPL
    end
    %% --- FLUXO DE REGISTRO ---
    FRONT_ADMIN -->|"1. POST /api/documentos<br/>(PDF + idProcesso)"| API
    RELAYER -->|"2. registrarDocumento(hash, idProcesso)<br/>via JSON-RPC"| RPC
    RPC --> SC
    SC -.->|"evento emitido"| RPC
    RPC -.->|"3. confirmacao da transacao"| RELAYER
    API -.->|"4. hash + status registrado"| FRONT_ADMIN
    %% --- FLUXO DE VERIFICACAO ---
    FRONT_PUB -->|"A. POST /api/verificacoes (hash)"| API
    API -->|"B. verificarDocumento(hash)"| RPC
    RPC -.->|"C. dados do documento"| API
    API -.->|"D. outcome + documento"| FRONT_PUB
```
