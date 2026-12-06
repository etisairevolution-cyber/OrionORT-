import { describe, expect, it } from "vitest";

import {
  DEFAULT_LOCAL_MODEL_ID,
  getLocalModelOption,
  LOCAL_MODELS,
  restoreLocalModelId,
} from "../lib/model-catalog";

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
    });
  });

  it("restores Nova and verifies its original downloadable GGUF metadata", () => {
    expect(restoreLocalModelId("orionort-nova")).toBe("orionort-nova");
    expect(getLocalModelOption("orionort-nova")).toMatchObject({
      label: "ORIONORT-Nova · 4B",
      filename: "orionort-nova-4b.gguf",
      bytes: 2497280736,
      sha256: "2fde00ce69dd4899c70d020845e2638353015bba0fdf161b3eb965f2bca4464e",
      contextSize: 4096,
      parameters: 4022468096,
    });
    expect(getLocalModelOption("orionort-nova").downloadUrl).toMatch(/^https:\/\//);
  });

  it("keeps separate IDs, filenames, and model contexts", () => {
    expect(getLocalModelOption("llama")).toMatchObject({
      filename: "llama-3.2-1b-instruct-q4_k_m.gguf",
      bytes: 807690656,
      contextSize: 4096,
    });
    expect(LOCAL_MODELS.map((model) => model.id)).toEqual([
      "llama",
      "orionort-lite",
      "orionort-nova",
    ]);
    expect(new Set(LOCAL_MODELS.map((model) => model.filename)).size).toBe(3);
  });
});
