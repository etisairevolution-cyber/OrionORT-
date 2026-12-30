import { describe, expect, it } from "vitest";

import {
  DEFAULT_LOCAL_MODEL_ID,
  getLocalModelOption,
  LOCAL_MODELS,
  restoreLocalModelId,
} from "../lib/model-catalog";
import { formatApexPrompt } from "../lib/apex-prompt";

describe("offline model catalog", () => {
  it("keeps Llama as the backwards-compatible default", () => {
    expect(DEFAULT_LOCAL_MODEL_ID).toBe("llama");
    expect(restoreLocalModelId(null)).toBe("llama");
    expect(restoreLocalModelId("unknown-model")).toBe("llama");
  });

  it("restores ORIONORT-lite and maps its GGUF and context", () => {
    expect(restoreLocalModelId("orionort-lite")).toBe("orionort-lite");
    expect(getLocalModelOption("orionort-lite")).toMatchObject({
      filename: "orionort-lite.gguf",
      bytes: 119993760,
      contextSize: 512,
      downloadable: false,
    });
  });

  it("restores ORIONORT-lite v2 as a separate verified GGUF model", () => {
    expect(restoreLocalModelId("orionort-lite-v2")).toBe("orionort-lite-v2");
    expect(getLocalModelOption("orionort-lite-v2")).toMatchObject({
      label: "ORIONORT-lite v2 · 97M",
      filename: "orionort-lite-v2.gguf",
      bytes: 197063008,
      sha256: "1ee5aa8f9938e6bd33b7c2f92d7e0af5ecfd671ea310d8eb6905e30f175e57ac",
      contextSize: 512,
      parameters: 97737216,
      downloadable: false,
    });
    expect(getLocalModelOption("orionort-lite-v2").downloadUrl).toBe(
      "https://files.manuscdn.com/user_upload_by_module/session_file/310519663973100343/sBaFidtouANrPrwb",
    );
  });

  it("keeps the legacy model ID and filename while displaying its official name", () => {
    expect(restoreLocalModelId("orionort-nova")).toBe("orionort-nova");
    expect(getLocalModelOption("orionort-nova")).toMatchObject({
      label: "Qwen3-4B-Instruct-2507 · 4B",
      filename: "orionort-nova-4b.gguf",
      bytes: 2497280736,
      sha256: "2fde00ce69dd4899c70d020845e2638353015bba0fdf161b3eb965f2bca4464e",
      contextSize: 8192,
      parameters: 4022468096,
    });
    expect(getLocalModelOption("orionort-nova").downloadUrl).toMatch(/^https:\/\//);
  });

  it("catalogs the text-only Qwen3.5 GGUF with verified size, hash, and app context", () => {
    expect(restoreLocalModelId("qwen35-9b")).toBe("qwen35-9b");
    expect(getLocalModelOption("qwen35-9b")).toMatchObject({
      label: "Qwen3.5-9B · Q3_K_M",
      filename: "qwen3.5-9b-q3_k_m.gguf",
      bytes: 4673643744,
      sha256: "8fed90306e4f019e2bf35f3766470b7bc59ea1a9dae00f5ceb20b43cb5514393",
      contextSize: 8192,
      parameters: 8953803264,
    });
    expect(getLocalModelOption("qwen35-9b").downloadUrl).toMatch(
      /^https:\/\/llamachat-8pqom7fb\.manus\.space\/manus-storage\/public\//,
    );
  });

  it("catalogs the attached EuroLLM GGUF with exact size, hash, and app context", () => {
    expect(restoreLocalModelId("eurollm-9b")).toBe("eurollm-9b");
    expect(getLocalModelOption("eurollm-9b")).toMatchObject({
      label: "EuroLLM-9B-Instruct · Q3_K_L",
      filename: "eurollm-9b-instruct-q3_k_l.gguf",
      bytes: 4913847008,
      sha256: "8b81c00366fd6e8edb1ebddfa96b5f17d6e266cd6d4984afe9b669eeb3699d3c",
      contextSize: 4096,
      parameters: 9152319488,
    });
    expect(getLocalModelOption("eurollm-9b").downloadUrl).toMatch(
      /^https:\/\/llamachat-8pqom7fb\.manus\.space\/manus-storage\/public\//,
    );
  });

  it("catalogs ORIONORT-APEX as a separately verified FP16 GGUF", () => {
    expect(restoreLocalModelId("orionort-apex")).toBe("orionort-apex");
    expect(getLocalModelOption("orionort-apex")).toMatchObject({
      label: "ORIONORT-APEX · SFT step 180 · FP16",
      filename: "ORIONORT-APEX-step180-FP16.gguf",
      bytes: 239324960,
      sha256: "2219100bc9f35cd52acdeecfc8cedd26c705218d596d480705578ee487a66865",
      contextSize: 2048,
      parameters: 119566080,
      downloadable: true,
    });
    expect(getLocalModelOption("orionort-apex").downloadUrl).toBe(
      "https://github.com/etisairevolution-cyber/OrionORT-/releases/download/orionort-apex-sft180/ORIONORT-APEX-step180-FP16.gguf",
    );
  });

  it("formats APEX system, user, and assistant turns with the documented markers", () => {
    expect(
      formatApexPrompt([
        { role: "system", content: "Istruzioni APEX" },
        { role: "user", content: "Come uso range in Python?" },
        { role: "assistant", content: "range(3) produce 0, 1, 2." },
        { role: "user", content: "E range(1, 4)?" },
      ]),
    ).toBe(
      "[SISTEMA] Istruzioni APEX\n[ISTRUZIONE]\nCome uso range in Python?\n[RISPOSTA]\nrange(3) produce 0, 1, 2.\n[/RISPOSTA]\n[ISTRUZIONE]\nE range(1, 4)?\n[RISPOSTA]\n",
    );
  });

  it("keeps separate IDs, filenames, and model contexts", () => {
    expect(getLocalModelOption("llama")).toMatchObject({
      filename: "llama-3.2-1b-instruct-q4_k_m.gguf",
      bytes: 807690656,
      contextSize: 8192,
    });
    expect(LOCAL_MODELS.map((model) => model.id)).toEqual([
      "llama",
      "orionort-lite",
      "orionort-lite-v2",
      "orionort-nova",
      "qwen35-9b",
      "eurollm-9b",
      "orionort-apex",
    ]);
    expect(new Set(LOCAL_MODELS.map((model) => model.filename)).size).toBe(7);
  });
});
