import { describe, expect, it } from "vitest";

import { truncateRepetitiveLoops, hasUnclosedThinking } from "../lib/chat-reasoning";
import { detectUserLanguageCode, getUserReplyLanguageInstruction } from "../lib/i18n";
import { estimateRamFromDeviceName } from "../lib/device-tips";
import { hasGgufMagicBytes, decodeBase64 } from "../lib/gguf-format";
import { MAX_REPLY_TOKENS } from "../lib/chat-settings";
import { getPackageTotalBytes, MEDIA_PACKAGES } from "../lib/media-packages";

describe("reasoning loops", () => {
  it("truncates repeated paragraphs", () => {
    const loop = "La risposta è semplice e breve.\n\nLa risposta è semplice e breve.\n\nLa risposta è semplice e breve.\n\nLa risposta è semplice e breve.";
    const out = truncateRepetitiveLoops(loop);
    expect(out.split("La risposta è semplice e breve.").length - 1).toBeLessThanOrEqual(2);
  });
  it("keeps normal text untouched", () => {
    const text = "Ciao! Come posso aiutarti oggi?\n\nPosso spiegarti qualsiasi cosa.";
    expect(truncateRepetitiveLoops(text)).toBe(text);
  });
  it("detects unclosed thinking", () => {
    expect(hasUnclosedThinking("<think>sto pensando")).toBe(true);
    expect(hasUnclosedThinking("<think>x</think>risposta")).toBe(false);
  });
  it("reply token cap is finite", () => {
    expect(MAX_REPLY_TOKENS).toBeGreaterThan(0);
    expect(MAX_REPLY_TOKENS).toBeLessThanOrEqual(2048);
  });
});

describe("reply language follows the user message", () => {
  it("detects Italian even with English app fallback", () => {
    expect(detectUserLanguageCode("ciao, come stai? grazie mille per l'aiuto", "en")).toBe("it");
  });
  it("detects English", () => {
    expect(detectUserLanguageCode("hello, how are you? thanks for your help", "it")).toBe("en");
  });
  it("falls back for very short text", () => {
    expect(detectUserLanguageCode("ok", "it")).toBe("it");
  });
  it("instruction names the detected language", () => {
    expect(getUserReplyLanguageInstruction("ciao come stai grazie", "en")).toContain("Italian");
  });
});

describe("tips RAM estimate", () => {
  it("estimates known devices and returns 0 for unknown", () => {
    expect(estimateRamFromDeviceName("SM-S928B Galaxy S24 Ultra")).toBeGreaterThan(0);
    expect(estimateRamFromDeviceName("UnknownPhone XYZ")).toBe(0);
    expect(estimateRamFromDeviceName(null)).toBe(0);
  });
});

describe("gguf magic on raw bytes", () => {
  it("accepts GGUF header bytes", () => {
    expect(hasGgufMagicBytes(new Uint8Array([0x47, 0x47, 0x55, 0x46, 0x03]))).toBe(true);
    expect(hasGgufMagicBytes(new Uint8Array([0x00, 0x47, 0x55, 0x46]))).toBe(false);
  });
  it("decodes base64 header", () => {
    const bytes = decodeBase64("R0dVRg==");
    expect(hasGgufMagicBytes(bytes)).toBe(true);
  });
});

describe("media packages are really downloadable", () => {
  it("image package has verified download urls and sizes", () => {
    const pkg = MEDIA_PACKAGES.image;
    const downloadable = pkg.components.filter((c) => c.downloadUrl);
    expect(downloadable.length).toBeGreaterThan(0);
    for (const c of downloadable) {
      expect(c.downloadUrl).toContain("huggingface.co");
      expect(c.expectedBytes).toBeGreaterThan(0);
      expect(c.mitApache).toBe(true);
    }
    expect(getPackageTotalBytes(pkg)).toBeGreaterThan(0);
  });
  it("video package is downloadable and Apache", () => {
    const pkg = MEDIA_PACKAGES.video;
    const downloadable = pkg.components.filter((c) => c.downloadUrl);
    expect(downloadable.length).toBe(3);
    for (const c of downloadable) expect(c.license).toBe("Apache 2.0");
  });
});
