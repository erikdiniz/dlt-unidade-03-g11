import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  alterarStatusDocumento,
  listarAlertas,
  listarEventos,
  login,
  registrarDocumento,
  retificarDocumento,
  verificarContraProcesso,
  verificarPorHash,
} from "./index";

const fetchMock = vi.fn();

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("api client", () => {
  it("registers a document via POST /api/documentos", async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse(
        {
          id: "0x" + "11".repeat(32),
          hash: "0x" + "11".repeat(32),
          idProcesso: "proc-a",
          status: "PUBLICADO",
          registrador: "0xabc",
          timestamp: 1,
          versao: 1,
        },
        201
      )
    );

    const doc = await registrarDocumento({
      hash: "0x" + "11".repeat(32),
      idProcesso: "proc-a",
    });

    expect(doc.idProcesso).toBe("proc-a");
    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:3000/api/documentos",
      expect.objectContaining({ method: "POST" })
    );
  });

  it("surfaces API error messages", async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({ erro: "Documento já registrado (hash duplicado)." }, 409)
    );

    await expect(
      registrarDocumento({
        hash: "0x" + "22".repeat(32),
        idProcesso: "proc-b",
      })
    ).rejects.toThrow(/hash duplicado/i);
  });

  it("verifies by hash", async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({ outcome: "nao_encontrado" })
    );

    const result = await verificarPorHash("0x" + "33".repeat(32));
    expect(result.outcome).toBe("nao_encontrado");
    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:3000/api/verificacoes",
      expect.objectContaining({ method: "POST" })
    );
  });

  it("verifies against processo", async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        outcome: "divergente",
        alerta: {
          id: "a1",
          idProcesso: "proc-x",
          hashArquivo: "0x" + "55".repeat(32),
          hashRegistrado: "0x" + "44".repeat(32),
          timestamp: 2,
        },
      })
    );

    const result = await verificarContraProcesso({
      hash: "0x" + "55".repeat(32),
      idProcesso: "proc-x",
    });
    expect(result.outcome).toBe("divergente");
    expect(result.alerta?.idProcesso).toBe("proc-x");
  });

  it("retifies a document", async () => {
    const hashAntigo = "0x" + "44".repeat(32);
    const hashNovo = "0x" + "55".repeat(32);
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        id: hashNovo,
        hash: hashNovo,
        idProcesso: "proc-x",
        status: "PUBLICADO",
        registrador: "0xabc",
        timestamp: 5,
        versao: 2,
      })
    );

    const doc = await retificarDocumento({
      hashAntigo,
      hashNovo,
      motivo: "corrigir tipagem",
    });
    expect(doc.versao).toBe(2);
    expect(fetchMock).toHaveBeenCalledWith(
      `http://localhost:3000/api/documentos/${encodeURIComponent(hashAntigo)}/retificacao`,
      expect.objectContaining({ method: "POST" })
    );
  });

  it("archives a document", async () => {
    const hash = "0x" + "66".repeat(32);
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        id: hash,
        hash,
        idProcesso: "proc-y",
        status: "ARQUIVADO",
        registrador: "0xabc",
        timestamp: 6,
        versao: 1,
      })
    );

    const doc = await alterarStatusDocumento({
      hash,
      novoStatus: "ARQUIVADO",
    });
    expect(doc.status).toBe("ARQUIVADO");
    expect(fetchMock).toHaveBeenCalledWith(
      `http://localhost:3000/api/documentos/${encodeURIComponent(hash)}/status`,
      expect.objectContaining({ method: "POST" })
    );
  });

  it("lists eventos and alertas", async () => {
    fetchMock
      .mockResolvedValueOnce(
        jsonResponse([
          {
            docId: "d1",
            hash: "0x" + "66".repeat(32),
            acao: "registro",
            autor: "0xabc",
            timestamp: 3,
          },
        ])
      )
      .mockResolvedValueOnce(
        jsonResponse([
          {
            id: "al1",
            idProcesso: "p",
            hashArquivo: "0x" + "77".repeat(32),
            hashRegistrado: "0x" + "88".repeat(32),
            timestamp: 4,
          },
        ])
      );

    const eventos = await listarEventos();
    const alertas = await listarAlertas();
    expect(eventos[0].acao).toBe("registro");
    expect(alertas).toHaveLength(1);
  });

  it("sends credentials on requests", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse([]));
    await listarEventos();
    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:3000/api/eventos",
      expect.objectContaining({ credentials: "include" })
    );
  });

  it("logs in via POST /api/auth/login", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ role: "admin" }));
    const result = await login({
      email: "admin@spdi.local",
      password: "admin123",
    });
    expect(result.role).toBe("admin");
    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:3000/api/auth/login",
      expect.objectContaining({
        method: "POST",
        credentials: "include",
        body: JSON.stringify({
          email: "admin@spdi.local",
          password: "admin123",
        }),
      })
    );
  });
});
