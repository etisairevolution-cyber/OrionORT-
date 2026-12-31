import { describe, expect, it } from "vitest";

import {
  DEFAULT_LOCAL_MODEL_ID,
  getLocalModelOption,
  type LocalModelId,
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

  it("catalogs the supplied Orion-Qwen Lua Q8_0 GGUF below the 3 GB limit", () => {
    expect(restoreLocalModelId("orion-qwen-lua")).toBe("orion-qwen-lua");
    expect(getLocalModelOption("orion-qwen-lua")).toMatchObject({
      filename: "Orion-Qwen2.5-1.5B-Lua-IT.Q8_0.gguf",
      bytes: 1646579360,
      sha256: "8f7daa206863d282cdb7f2405e15ceaa85ec53dec23a50658bb3965ffeec94af",
      contextSize: 8192,
      parameters: 1540000000,
    });
    expect(getLocalModelOption("orion-qwen-lua").bytes).toBeLessThanOrEqual(3_000_000_000);
  });


  it("catalogs ORIONORT-APEX as a separately verified FP16 GGUF", () => {
    expect(restoreLocalModelId("orionort-apex")).toBe("orionort-apex");
    expect(getLocalModelOption("orionort-apex")).toMatchObject({
      label: "ORIONORT-APEX 1.1",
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
      "orion-qwen-lua",
      "orionort-apex",
      "phi-2-q6",
      "phi-2-q8",
      "granite-1b-q6",
      "granite-3b-q6",
      "smollm-360m-q6",
      "smollm-3b-q6",
      "deepseek-coder-q6",
      "deepseek-coder-q8",
      "starcoder-1b-q6",
    ]);
    expect(new Set(LOCAL_MODELS.map((model) => model.filename)).size).toBe(15);
  });

  it("verifies all new predefined models stay below 3 GB and restore correctly", () => {
    const expected = {
      "phi-2-q6": [2285067296, "359dd1f0a39ca38190a104a9360cbf204bc48e214e7aa951574ed5bcdae5c1d3", 2048],
      "phi-2-q8": [2958040096, "2cd5ac8a6526c3111836160ef73d53f6ed9cbccb46896a233a6a4cf6ea3226d1", 2048],
      "granite-1b-q6": [1205163488, "93ef6ecaa8b5006153a3518d346a760f38a81607cfbf57c3a8140a0cac72b175", 8192],
      "granite-3b-q6": [2795618048, "f55d3414e2c8650c1a1d718d5e6cbf0b06b78f17668d047d28b69ab82445ba0d", 8192],
      "smollm-360m-q6": [367358560, "228455ecf8de8093ec793c5f458b995e68d90d1a6b4864441f026719312d08ed", 8192],
      "smollm-3b-q6": [2530861664, "a7f8e2b61c48d769c6b568b15d532ce1702d7ccbbaaaa01e00e5bc831512b160", 8192],
      "deepseek-coder-q6": [1171536352, "3da490fa2c294cd8fd0c77607486ec32416f334fe38ac2d19a8670a36bb9b5df", 8192],
      "deepseek-coder-q8": [1432091104, "39bbfc0522ec3a41bd82b49f9087353c722b54a905707f2561e7b2b58a6749cb", 8192],
      "starcoder-1b-q6": [989699584, "5f216a13c4e2f7944d384ebf26399642c8ed69d007b130cefe4ed5e1bd279385", 8192],
    } as const;
    for (const [id, [bytes, sha256, contextSize]] of Object.entries(expected)) {
      const model = getLocalModelOption(id as LocalModelId);
      expect(restoreLocalModelId(id)).toBe(id);
      expect(model).toMatchObject({ bytes, sha256, contextSize });
      expect(model.downloadable).not.toBe(false);
      expect(model.bytes).toBeLessThanOrEqual(3_000_000_000);
      expect(model.filename).toMatch(/(?:Q6_K|Q8_0|q6_k|q8_0)/i);
      expect(model.downloadUrl).toMatch(/^https:\/\//);
    }
  });
});
