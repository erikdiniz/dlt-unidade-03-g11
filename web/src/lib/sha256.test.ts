import { describe, expect, it } from "vitest";
import { sha256Hex } from "./sha256";

describe("sha256Hex", () => {
  it("hashes known UTF-8 bytes to the standard SHA-256 digest", async () => {
    const data = new TextEncoder().encode("abc").buffer;
    const hash = await sha256Hex(data);
    expect(hash).toBe(
      "0xba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
    );
  });
});
