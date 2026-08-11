```mermaid
flowchart TB
    %% --- ESTILOS ---
    classDef offchain fill:#f9f9f9,stroke:#333,stroke-width:2px;
    classDef onchain fill:#e1f5fe,stroke:#0288d1,stroke-width:2px;
    classDef external fill:#fff3e0,stroke:#f57c00,stroke-width:2px;
    classDef api fill:#e8f5e9,stroke:#2e7d32,stroke-width:2px;

    %% --- CAMADA OFF-CHAIN ---
    subgraph OFFCHAIN_LAYER["CAMADA OFF-CHAIN (Fora da Blockchain)"]
        
        subgraph ORIGEM["Sistemas Judiciais de Origem"]
            PJE["Mock PJe / SEI API<br/>(Assinatura pelo Magistrado)"]:::external
        end

        subgraph BACKEND_SPDI["Backend SPDI (Servico de Integridade)"]
            API["API REST<br/>(/api/documentos, /api/verificacoes, /api/eventos)"]:::api
            HASH_ENG["Motor SHA-256<br/>(Gera Hash de 32 bytes)"]:::offchain
            RELAYER["Provedor Web3 / Relayer<br/>(Assina Transacao com Wallet)"]:::offchain
            READER["Leitor On-Chain<br/>(eth_call / JSON-RPC)"]:::offchain
            HASH_ENG -->|"Retorna bytes32"| RELAYER
            API -->|"Registro"| HASH_ENG
            API -->|"Consulta"| READER
        end

        subgraph FRONTEND_SPDI["Portal Publico de Verificacao"]
            UI_APP["Interface Web (React / JS)<br/>(Upload para Conferencia)"]:::offchain
            CLIENT_HASH["Calculador SHA-256 Client-Side"]:::offchain
            UI_APP -->|"Le PDF Local"| CLIENT_HASH
        end

    end

    %% --- CAMADA ON-CHAIN ---
    subgraph ONCHAIN_LAYER["CAMADA ON-CHAIN (Blockchain)"]
        
        subgraph BLOCKCHAIN_NODE["No Blockchain (Testnet / Hardhat)"]
            SC["Smart Contract SPDI<br/>(SPDI.sol)"]:::onchain
            
            subgraph STORAGE["Estado e Armazenamento Imutavel"]
                DOC_MAP["mapping(bytes32 para Struct Documento)"]:::onchain
                RET_MAP["mapping(bytes32 para HistoricoRetificacao)"]:::onchain
                ENUM_STATUS["enum StatusDocumento<br/>(PUBLICADO, RETIFICADO, ARQUIVADO)"]:::onchain
            end
            
            SC --- DOC_MAP
            SC --- RET_MAP
            SC --- ENUM_STATUS
        end

    end

    %% --- FLUXOS DE COMUNICACAO ---
    
    %% Fluxo de Registro
    PJE -->|"1. POST /api/documentos<br/>(PDF + ID Processo)"| API
    RELAYER -->|"2. registrarDocumento(hash, idProcesso)<br/>Via HTTPS / JSON-RPC"| SC

    %% Fluxo de Consulta (Frontend → API → Blockchain)
    CLIENT_HASH -->|"A. POST /api/verificacoes<br/>(hash calculado)"| API
    READER -->|"B. verificarDocumento(hash)<br/>Via JSON-RPC / eth_call"| SC
    SC -.->|"C. Struct Documento + Status"| READER
    API -.->|"D. JSON com outcome + documento"| UI_APP
```
