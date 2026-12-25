import { describe, expect, it } from "vitest";

import { hasGgufMagic, normalizeGgufFileName } from "../lib/gguf-format";

describe("GGUF file identification", () => {
  it("accepts only the GGUF binary magic", () => {
    expect(hasGgufMagic("GGUF")).toBe(true);
    expect(hasGgufMagic("GGUF\u0000")).toBe(false);
    expect(hasGgufMagic("PK\u0003\u0004")).toBe(false);
    expect(hasGgufMagic("SAFE")).toBe(false);
    expect(hasGgufMagic("")).toBe(false);
  });

  it("keeps an existing GGUF extension regardless of case", () => {
    expect(normalizeGgufFileName("Mini-Agent.gguf")).toBe("Mini-Agent.gguf");
    expect(normalizeGgufFileName("Mini-Agent.GGUF")).toBe("Mini-Agent.GGUF");
  });

  it("adds a GGUF extension if Android omits it", () => {
    expect(normalizeGgufFileName("Mini-Agent")).toBe("Mini-Agent.gguf");
    expect(normalizeGgufFileName("  Mini-Agent  ")).toBe("Mini-Agent.gguf");
  });

  it("replaces a misleading suffix after the GGUF signature has been verified", () => {
    expect(normalizeGgufFileName("Mini-Agent.bin")).toBe("Mini-Agent.gguf");
    expect(normalizeGgufFileName("Mini-Agent.pt")).toBe("Mini-Agent.gguf");
  });
});
