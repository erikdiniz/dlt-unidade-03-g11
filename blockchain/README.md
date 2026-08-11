# SPDIRegistry — Módulo Blockchain

Módulo de *Smart Contract* desenvolvido para a gestão de integridade, imutabilidade e rastreabilidade de documentos em rede DLT/Blockchain (Ethereum/Hardhat). O contrato inteligente `SPDIRegistry` provê suporte a registro de hash atrelado a ID de processo, verificação pública, retificação encadeada de versões e alteração de status.

---

## 🛠️ Tecnologias e Pré-requisitos

### Tecnologias Utilizadas
* **Solidity** (`^0.8.20`): Linguagem do contrato inteligente.
* **Hardhat**: Ambiente de desenvolvimento, compilação, nó local e deploy.
* **TypeScript**: Tipagem estática para testes automatizados e scripts de deploy.
* **OpenZeppelin Contracts**: Módulo `AccessControl` para governança de permissões.
* **TypeChain**: Geração de bindings TypeScript a partir de ABIs Solidity.
* **Chai & Mocha**: Suíte de testes.

### Pré-requisitos do Sistema
* **Node.js**: `v18.0.0` ou superior
* **npm**: `v9.0.0` ou superior

---

## 📂 Estrutura de Pastas

```text
blockchain/
├── contracts/
│   └── SPDIRegistry.sol     # Smart contract principal
├── scripts/
│   └── deploy.ts            # Script de implantação do contrato
├── test/
│   └── SPDIRegistry.test.ts # Suíte completa de testes automatizados
├── hardhat.config.ts        # Configurações do Hardhat e compilador
├── package.json             # Dependências e scripts npm
├── tsconfig.json            # Configurações do TypeScript
└── README.md                # Documentação técnica do módulo
```
# 🚀 Como Rodar o Projeto (Módulo Blockchain)

Guia passo a passo para configurar, compilar, testar e executar o contrato **SPDIRegistry** em seu ambiente local.

---

## 🔧 Passo a Passo para Execução

Acesse o diretório do módulo de blockchain no terminal:

```bash
cd blockchain
```

### 1. Instalar as Dependências

Instale os pacotes necessários para o Hardhat, OpenZeppelin, TypeChain e bibliotecas de teste:

```bash
npm install
```

### 2. Compilar os Smart Contracts

Gera as ABIs, bytecodes e constrói as tipagens TypeScript via TypeChain:

```bash
npx hardhat compile
```

### 3. Executar os Testes Automatizados

Roda a suíte completa de testes unitários que valida os fluxos de registro, retificação, alteração de status, eventos e controle de acesso:

```bash
npx hardhat test
```

### 4. Iniciar o Nó de Blockchain Local (Hardhat Node)

Inicia uma rede Ethereum simulada localmente (`http://127.0.0.1:8545`) com 20 contas pré-financiadas:

```bash
npx hardhat node
```

> ⚠️ **Atenção:** Mantenha este terminal aberto rodando o nó local durante os testes ou deploy.

### 5. Fazer o Deploy do Contrato Inteligente

Em **outro terminal**, acesse a pasta `blockchain/` e execute o script de implantação apontando para a rede local:

```bash
npx hardhat run scripts/deploy.ts --network localhost
```
