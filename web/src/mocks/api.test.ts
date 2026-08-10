import { beforeEach, describe, expect, it } from "vitest";
import {
  listarAlertas,
  listarEventos,
  registrarDocumento,
  resetStore,
  verificarContraProcesso,
  verificarPorHash,
} from "./api";

beforeEach(() => {
  resetStore(true);
});

describe("mock api", () => {
  it("registers a document and finds it by hash as integro", async () => {
    const doc = await registrarDocumento({
      hash: "0x" + "11".repeat(32),
      idProcesso: "0000000-00.0000.0.00.0001",
      tipo: "ProvaDigital",
    });
    expect(doc.status).toBe("PUBLICADO");

    const result = await verificarPorHash(doc.hash);
    expect(result.outcome).toBe("integro");
    expect(result.documento?.idProcesso).toBe(doc.idProcesso);
  });

  it("rejects duplicate hash", async () => {
    const hash = "0x" + "22".repeat(32);
    await registrarDocumento({
      hash,
      idProcesso: "proc-a",
      tipo: "DecisaoJudicial",
    });
    await expect(
      registrarDocumento({
        hash,
        idProcesso: "proc-b",
        tipo: "DecisaoJudicial",
      })
    ).rejects.toThrow(/hash já registrado/i);
  });

  it("returns nao_encontrado for unknown hash", async () => {
    const result = await verificarPorHash("0x" + "33".repeat(32));
    expect(result.outcome).toBe("nao_encontrado");
  });

  it("marks divergente against processo and records alert", async () => {
    await registrarDocumento({
      hash: "0x" + "44".repeat(32),
      idProcesso: "proc-x",
      tipo: "ProvaDigital",
    });
    const result = await verificarContraProcesso({
      hash: "0x" + "55".repeat(32),
      idProcesso: "proc-x",
    });
    expect(result.outcome).toBe("divergente");
    const alertas = await listarAlertas();
    expect(alertas).toHaveLength(1);
    expect(alertas[0].idProcesso).toBe("proc-x");
  });

  it("lists custody events after register", async () => {
    await registrarDocumento({
      hash: "0x" + "66".repeat(32),
      idProcesso: "proc-y",
      tipo: "ProvaDigital",
    });
    const eventos = await listarEventos();
    expect(eventos.some((e) => e.acao === "registro")).toBe(true);
  });
});
