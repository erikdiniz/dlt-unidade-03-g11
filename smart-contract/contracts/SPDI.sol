// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/AccessControl.sol";

/// @title SPDIRegistry — Sistema de Prova Digital Imutável
contract SPDIRegistry is AccessControl {
    bytes32 public constant REGISTRAR_ROLE = keccak256("REGISTRAR_ROLE");

    enum StatusDocumento {
        PUBLICADO,
        RETIFICADO,
        ARQUIVADO
    }

    struct Documento {
        bytes32 hashDocumento;
        string idProcesso;
        uint256 timestamp;
        address registrador;
        StatusDocumento status;
        bytes32 hashSubstituto;
    }

    struct HistoricoRetificacao {
        bytes32 hashAntigo;
        bytes32 hashNovo;
        string motivo;
        uint256 timestamp;
        address autor;
    }

    mapping(bytes32 => Documento) private _documentos;
    mapping(bytes32 => HistoricoRetificacao) private _retificacoes;

    event DocumentoRegistrado(
        bytes32 indexed hashDocumento,
        string idProcesso,
        address indexed registrador,
        uint256 timestamp
    );
    event StatusAtualizado(
        bytes32 indexed hashDocumento,
        StatusDocumento novoStatus,
        uint256 timestamp
    );
    event DocumentoRetificado(
        bytes32 indexed hashAntigo,
        bytes32 indexed hashNovo,
        string motivo,
        address indexed autor
    );

    // Erros de Validação
    error HashInvalido();
    error DocumentoJaExiste();
    error DocumentoNaoEncontrado();

    constructor() {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(REGISTRAR_ROLE, msg.sender);
    }

    /// @notice Registra um novo documento no sistema
    function registrarDocumento(
        bytes32 hashDocumento,
        string calldata idProcesso
    ) external onlyRole(REGISTRAR_ROLE) returns (bool) {
        if (hashDocumento == bytes32(0)) revert HashInvalido();
        if (_documentos[hashDocumento].hashDocumento != bytes32(0)) revert DocumentoJaExiste();

        _documentos[hashDocumento] = Documento({
            hashDocumento: hashDocumento,
            idProcesso: idProcesso,
            timestamp: block.timestamp,
            registrador: msg.sender,
            status: StatusDocumento.PUBLICADO,
            hashSubstituto: bytes32(0)
        });

        emit DocumentoRegistrado(hashDocumento, idProcesso, msg.sender, block.timestamp);
        return true;
    }

    /// @notice Retifica um documento alterando seu status e criando a nova versão
    function retificarDocumento(
        bytes32 hashAntigo,
        bytes32 hashNovo,
        string calldata motivo
    ) external onlyRole(REGISTRAR_ROLE) returns (bool) {
        if (hashNovo == bytes32(0)) revert HashInvalido();
        if (_documentos[hashAntigo].hashDocumento == bytes32(0)) revert DocumentoNaoEncontrado();
        if (_documentos[hashNovo].hashDocumento != bytes32(0)) revert DocumentoJaExiste();

        // Atualiza o documento original
        _documentos[hashAntigo].status = StatusDocumento.RETIFICADO;
        _documentos[hashAntigo].hashSubstituto = hashNovo;

        // Registra o novo documento
        _documentos[hashNovo] = Documento({
            hashDocumento: hashNovo,
            idProcesso: _documentos[hashAntigo].idProcesso,
            timestamp: block.timestamp,
            registrador: msg.sender,
            status: StatusDocumento.PUBLICADO,
            hashSubstituto: bytes32(0)
        });

        // Grava o histórico de retificação
        _retificacoes[hashNovo] = HistoricoRetificacao({
            hashAntigo: hashAntigo,
            hashNovo: hashNovo,
            motivo: motivo,
            timestamp: block.timestamp,
            autor: msg.sender
        });

        emit DocumentoRetificado(hashAntigo, hashNovo, motivo, msg.sender);
        emit StatusAtualizado(hashAntigo, StatusDocumento.RETIFICADO, block.timestamp);
        return true;
    }

    /// @notice Altera o estado do documento (ex: ARQUIVADO)
    function alterarStatus(
        bytes32 hashDocumento,
        StatusDocumento novoStatus
    ) external onlyRole(REGISTRAR_ROLE) returns (bool) {
        if (_documentos[hashDocumento].hashDocumento == bytes32(0)) revert DocumentoNaoEncontrado();

        _documentos[hashDocumento].status = novoStatus;

        emit StatusAtualizado(hashDocumento, novoStatus, block.timestamp);
        return true;
    }

    /// @notice Retorna a struct completa do documento
    function verificarDocumento(bytes32 hashDocumento) external view returns (Documento memory) {
        if (_documentos[hashDocumento].hashDocumento == bytes32(0)) revert DocumentoNaoEncontrado();
        return _documentos[hashDocumento];
    }

    /// @notice Retorna os detalhes de uma retificação pelo hash novo
    function obterRetificacao(bytes32 hashNovo) external view returns (HistoricoRetificacao memory) {
        return _retificacoes[hashNovo];
    }

    /// @notice Checa se o hash já foi cadastrado
    function existeDocumento(bytes32 hashDocumento) external view returns (bool) {
        return _documentos[hashDocumento].hashDocumento != bytes32(0);
    }
}