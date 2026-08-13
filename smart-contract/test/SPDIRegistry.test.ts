import { expect } from "chai";
import { ethers } from "hardhat";
import { anyValue } from "@nomicfoundation/hardhat-chai-matchers/withArgs";
import { SPDIRegistry } from "../typechain-types";
import { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";

describe("SPDIRegistry - Suíte Completa de Testes", function () {
  let spdi: SPDIRegistry;
  let admin: HardhatEthersSigner;
  let registrador: HardhatEthersSigner;
  let usuarioComum: HardhatEthersSigner;

  // Hashes para simulação
  const hashDoc1 = "0xe8ec0d221169ede0744f423baac4c10d2603a6af6a71ba3d01c52d6f92d4acac";
  const hashDoc2 = "0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";
  const hashDoc3 = "0xbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb";
  const zeroHash = "0x0000000000000000000000000000000000000000000000000000000000000000";

  // Identificadores e metadados de teste
  const idProcesso1 = "0800123-45.2026.8.15.0001";
  const idProcesso2 = "0800999-88.2026.8.15.0002";
  const motivoRetificacao = "Correção de erro material no despacho inicial";

  // Enums de Status (0: PUBLICADO, 1: RETIFICADO, 2: ARQUIVADO)
  const StatusEnum = {
    PUBLICADO: 0,
    RETIFICADO: 1,
    ARQUIVADO: 2,
  };

  beforeEach(async function () {
    [admin, registrador, usuarioComum] = await ethers.getSigners();

    const SPDIFactory = await ethers.getContractFactory("SPDIRegistry");
    spdi = await SPDIFactory.deploy();
    await spdi.waitForDeployment();

    // Concede a role de REGISTRAR_ROLE para a conta 'registrador'
    const REGISTRAR_ROLE = await spdi.REGISTRAR_ROLE();
    await spdi.grantRole(REGISTRAR_ROLE, registrador.address);
  });

  describe("1. Controle de Acesso e Roles", function () {
    it("Deve conceder as roles de Admin e Registrar no deploy", async function () {
      const adminRole = await spdi.DEFAULT_ADMIN_ROLE();
      const registrarRole = await spdi.REGISTRAR_ROLE();

      expect(await spdi.hasRole(adminRole, admin.address)).to.be.true;
      expect(await spdi.hasRole(registrarRole, admin.address)).to.be.true;
    });

    it("Deve permitir que conta com REGISTRAR_ROLE execute operações de escrita", async function () {
      await expect(spdi.connect(registrador).registrarDocumento(hashDoc1, idProcesso1))
        .to.emit(spdi, "DocumentoRegistrado");
    });

    it("Deve bloquear tentativas de registro por contas sem a REGISTRAR_ROLE", async function () {
      await expect(
        spdi.connect(usuarioComum).registrarDocumento(hashDoc1, idProcesso1)
      ).to.be.revertedWithCustomError(spdi, "AccessControlUnauthorizedAccount");
    });
  });

  describe("2. Registro de Documentos (registrarDocumento)", function () {
    it("Deve registrar um documento e emitir o evento DocumentoRegistrado", async function () {
      await expect(spdi.connect(registrador).registrarDocumento(hashDoc1, idProcesso1))
        .to.emit(spdi, "DocumentoRegistrado")
        .withArgs(hashDoc1, idProcesso1, registrador.address, anyValue);
    });

    it("Deve impedir o registro de documento com hash zerado", async function () {
      await expect(
        spdi.connect(registrador).registrarDocumento(zeroHash, idProcesso1)
      ).to.be.revertedWithCustomError(spdi, "HashInvalido");
    });

    it("Deve impedir o duplo registro do mesmo hash", async function () {
      await spdi.connect(registrador).registrarDocumento(hashDoc1, idProcesso1);

      await expect(
        spdi.connect(registrador).registrarDocumento(hashDoc1, idProcesso1)
      ).to.be.revertedWithCustomError(spdi, "DocumentoJaExiste");
    });
  });

  describe("3. Consulta e Verificação (verificarDocumento)", function () {
    it("Deve retornar os dados exatos do documento gravado", async function () {
      await spdi.connect(registrador).registrarDocumento(hashDoc1, idProcesso1);

      const doc = await spdi.verificarDocumento(hashDoc1);

      expect(doc.hashDocumento).to.equal(hashDoc1);
      expect(doc.idProcesso).to.equal(idProcesso1);
      expect(doc.registrador).to.equal(registrador.address);
      expect(doc.status).to.equal(StatusEnum.PUBLICADO);
      expect(doc.hashSubstituto).to.equal(zeroHash);
      expect(doc.timestamp).to.be.gt(0);
    });

    it("Deve falhar ou retornar nulo ao consultar hash não registrado", async function () {
      // Se seu contrato lança custom error para não encontrado:
      await expect(spdi.verificarDocumento(hashDoc3))
        .to.be.revertedWithCustomError(spdi, "DocumentoNaoEncontrado");
    });
  });

  describe("4. Retificação de Documentos (retificarDocumento)", function () {
    beforeEach(async function () {
      // Registra o documento original antes de cada teste de retificação
      await spdi.connect(registrador).registrarDocumento(hashDoc1, idProcesso1);
    });

    it("Deve retificar um documento e emitir os eventos DocumentoRetificado e StatusAtualizado", async function () {
      await expect(spdi.connect(registrador).retificarDocumento(hashDoc1, hashDoc2, motivoRetificacao))
        .to.emit(spdi, "DocumentoRetificado")
        .withArgs(hashDoc1, hashDoc2, motivoRetificacao, registrador.address)
        .and.to.emit(spdi, "StatusAtualizado")
        .withArgs(hashDoc1, StatusEnum.RETIFICADO, anyValue);
    });

    it("Deve atualizar os estados internos do documento original e criar o novo", async function () {
      await spdi.connect(registrador).retificarDocumento(hashDoc1, hashDoc2, motivoRetificacao);

      // Checa documento antigo
      const docAntigo = await spdi.verificarDocumento(hashDoc1);
      expect(docAntigo.status).to.equal(StatusEnum.RETIFICADO);
      expect(docAntigo.hashSubstituto).to.equal(hashDoc2);

      // Checa documento novo gerado automaticamente
      const docNovo = await spdi.verificarDocumento(hashDoc2);
      expect(docNovo.hashDocumento).to.equal(hashDoc2);
      expect(docNovo.idProcesso).to.equal(idProcesso1); // Mantém o ID do processo original
      expect(docNovo.status).to.equal(StatusEnum.PUBLICADO);
    });

    it("Deve impedir a retificação com hash novo zerado", async function () {
      await expect(
        spdi.connect(registrador).retificarDocumento(hashDoc1, zeroHash, motivoRetificacao)
      ).to.be.revertedWithCustomError(spdi, "HashInvalido");
    });

    it("Deve impedir a retificação de um documento inexistente", async function () {
      await expect(
        spdi.connect(registrador).retificarDocumento(hashDoc3, hashDoc2, motivoRetificacao)
      ).to.be.revertedWithCustomError(spdi, "DocumentoNaoEncontrado");
    });
  });

  describe("5. Consulta do Histórico de Retificação (obterRetificacao)", function () {
    it("Deve retornar os detalhes da retificação a partir do novo hash", async function () {
      await spdi.connect(registrador).registrarDocumento(hashDoc1, idProcesso1);
      await spdi.connect(registrador).retificarDocumento(hashDoc1, hashDoc2, motivoRetificacao);

      const ret = await spdi.obterRetificacao(hashDoc2);

      expect(ret.hashAntigo).to.equal(hashDoc1);
      expect(ret.hashNovo).to.equal(hashDoc2);
      expect(ret.motivo).to.equal(motivoRetificacao);
      expect(ret.autor).to.equal(registrador.address);
      expect(ret.timestamp).to.be.gt(0);
    });
  });

  describe("6. Alteração Manual de Status (alterarStatus)", function () {
    it("Deve alterar o status do documento para ARQUIVADO e emitir evento", async function () {
      await spdi.connect(registrador).registrarDocumento(hashDoc1, idProcesso1);

      await expect(spdi.connect(registrador).alterarStatus(hashDoc1, StatusEnum.ARQUIVADO))
        .to.emit(spdi, "StatusAtualizado")
        .withArgs(hashDoc1, StatusEnum.ARQUIVADO, anyValue);

      const doc = await spdi.verificarDocumento(hashDoc1);
      expect(doc.status).to.equal(StatusEnum.ARQUIVADO);
    });
  });
});