import { describe, expect, it } from "vitest";

import { LOCAL_MODELS } from "../lib/model-catalog";
import {
  GENERATOR_CATEGORY_CARDS,
  GENERATOR_NO_QUOTA_NOTE,
  IMAGE_GENERATOR_MODELS,
} from "../lib/generator-catalog";

describe("separate AI generator catalog", () => {
  it("contains FLUX.2 Klein as an image generator, not as a chat model", () => {
    expect(IMAGE_GENERATOR_MODELS).toHaveLength(1);
    expect(IMAGE_GENERATOR_MODELS[0]).toMatchObject({
      id: "flux2-klein-4b-q8_0",
      filename: "flux-2-klein-4b-Q8_0.gguf",
      bytes: 4_300_644_928,
      quantization: "GGUF Q8_0 · Unsloth Dynamic 2.0",
      license: "Apache 2.0",
      sha256: "24a812e8f9b640e21c784164ea48571d8017ca22873696f4badeeabb006d509c",
      downloadUrl: expect.stringContaining("/resolve/8342a6a97b2d18acae5d62124735c39ba23060e2/"),
    });
    expect(LOCAL_MODELS.map((model) => String(model.id))).not.toContain(
      "flux2-klein-4b-q8_0",
    );
  });

  it("exposes the two requested generator categories and marks video as forthcoming", () => {
    expect(GENERATOR_CATEGORY_CARDS.map((category) => category.title)).toEqual([
      "Generatore immagini",
      "Generatore video",
    ]);
    expect(GENERATOR_CATEGORY_CARDS[1].subtitle).toBe("Prossimamente");
  });

  it("states the local/no-quota policy and initial download requirement without future-tense wording", () => {
    expect(GENERATOR_NO_QUOTA_NOTE).toContain("Nessuna quota online");
    expect(GENERATOR_NO_QUOTA_NOTE).toContain("sul dispositivo");
    expect(GENERATOR_NO_QUOTA_NOTE).toContain("primo download");
    expect(GENERATOR_NO_QUOTA_NOTE).not.toContain("Quando l’inferenza");
  });
});
