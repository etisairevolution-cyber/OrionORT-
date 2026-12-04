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

  it("restores ORIONORT-lite and maps each option to its own GGUF and context", () => {
    expect(restoreLocalModelId("orionort-lite")).toBe("orionort-lite");
    expect(getLocalModelOption("llama")).toMatchObject({
      filename: "llama-3.2-1b-instruct-q4_k_m.gguf",
      bytes: 807690656,
      contextSize: 4096,
    });
    expect(getLocalModelOption("orionort-lite")).toMatchObject({
      filename: "orionort-lite.gguf",
      bytes: 119993760,
      contextSize: 512,
    });
    expect(LOCAL_MODELS.map((model) => model.id)).toEqual([
      "llama",
      "orionort-lite",
    ]);
  });
});
