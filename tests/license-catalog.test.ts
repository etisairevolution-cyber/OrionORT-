import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

interface OpenSourceLicense {
  id: string;
  name: string;
  role: string;
  license: string;
  copyright: string;
  sourceUrl: string;
  text: string;
}

interface ModelNotice {
  parameters: number;
  bytes: number;
  sha256: string;
  upstreamName: string;
  upstreamLicense: string;
  upstreamLicenseUrl: string;
  modificationNotice: string;
  relationshipNotice: string;
}

interface LicenseCatalog {
  llamaLicense: {
    title: string;
    releaseDate: string;
    sourceUrl: string;
    repositoryUrl: string;
    text: string;
  };
  acceptableUsePolicyUrl: string;
  qwen3License: { title: string; sourceUrl: string; text: string };
  qwen3ModelNotice: ModelNotice;
  qwen35License: { title: string; sourceUrl: string; text: string };
  qwen35ModelNotice: ModelNotice & { tensorParameters: number };
  euroLlmLicense: { title: string; sourceUrl: string; text: string };
  euroLlmModelNotice: ModelNotice & { quantizedRepositoryUrl: string; repositoryFileBytes: number; repositoryFileSha256: string };
  openSource: OpenSourceLicense[];
}

const catalog = require("../assets/license-catalog.json") as LicenseCatalog;
const bundledModelPlugin = require("../plugins/with-bundled-model.js") as {
  createNoticeText: (value: LicenseCatalog) => string;
};

const readProjectFile = (path: string) =>
  readFileSync(resolve(process.cwd(), path), "utf8");

describe("model and open-source license catalog", () => {
  it("contains the complete Llama 3.2 agreement and official sources", () => {
    expect(catalog.llamaLicense.title).toBe(
      "LLAMA 3.2 COMMUNITY LICENSE AGREEMENT",
    );
    expect(catalog.llamaLicense.text).toContain(
      "provide a copy of this Agreement",
    );
    expect(catalog.llamaLicense.text).toContain(
      "7. Governing Law and Jurisdiction.",
    );
    expect(catalog.llamaLicense.sourceUrl).toBe(
      "https://dev.meta.ai/llama/llama3_2/license",
    );
    expect(catalog.acceptableUsePolicyUrl).toBe(
      "https://www.llama.com/llama3_2/use-policy",
    );
  });

  it("includes the complete Apache 2.0 texts for both Qwen GGUFs", () => {
    const qwen3Path =
      "docs/licenses/Apache-2.0-Qwen3-4B-Instruct-2507.txt";
    const qwen35Path = "docs/licenses/Apache-2.0-Qwen3.5-9B.txt";
    const qwen3File = readProjectFile(qwen3Path);
    const qwen35File = readProjectFile(qwen35Path);

    expect(catalog.qwen3License.title).toBe("Apache License, Version 2.0");
    expect(catalog.qwen35License.title).toBe("Apache License, Version 2.0");
    expect(catalog.qwen3License.sourceUrl).toMatch(/^https:\/\//);
    expect(catalog.qwen35License.sourceUrl).toMatch(/^https:\/\//);
    for (const text of [catalog.qwen3License.text, catalog.qwen35License.text]) {
      expect(text).toContain("TERMS AND CONDITIONS FOR USE, REPRODUCTION, AND DISTRIBUTION");
      expect(text).toContain("END OF TERMS AND CONDITIONS");
      expect(text).toContain("9. Accepting Warranty or Additional Liability.");
      expect(text).toContain("APPENDIX: How to apply the Apache License to your work.");
      expect(text).toContain("Unless required by applicable law");
    }
    expect(qwen3File).toBe(catalog.qwen3License.text);
    expect(qwen35File).toBe(catalog.qwen35License.text);

    expect(catalog.qwen3ModelNotice).toMatchObject({
      parameters: 4022468096,
      bytes: 2497280736,
      sha256:
        "2fde00ce69dd4899c70d020845e2638353015bba0fdf161b3eb965f2bca4464e",
      upstreamName: "Qwen3-4B-Instruct-2507",
      upstreamLicense: "Apache-2.0",
    });
    expect(catalog.qwen3ModelNotice.modificationNotice).toMatch(/senza modifiche/i);
    expect(catalog.qwen3ModelNotice.relationshipNotice).toMatch(/non è un prodotto ufficiale/i);

    expect(catalog.qwen35ModelNotice).toMatchObject({
      parameters: 9000000000,
      tensorParameters: 8953803264,
      bytes: 4673643744,
      sha256:
        "8fed90306e4f019e2bf35f3766470b7bc59ea1a9dae00f5ceb20b43cb5514393",
      upstreamName: "Qwen3.5-9B",
      upstreamLicense: "Apache-2.0",
    });
    expect(catalog.qwen35ModelNotice.modificationNotice).toMatch(/senza modifiche/i);
    expect(catalog.qwen35ModelNotice.relationshipNotice).toMatch(/non è un prodotto ufficiale/i);
  });

  it("includes the complete EuroLLM Apache 2.0 text and truthful file provenance", () => {
    const path = "docs/licenses/Apache-2.0-EuroLLM-9B-Instruct.txt";
    const text = readProjectFile(path);
    expect(catalog.euroLlmLicense.title).toBe("Apache License, Version 2.0");
    expect(catalog.euroLlmLicense.text).toBe(text);
    expect(catalog.euroLlmLicense.text).toContain("END OF TERMS AND CONDITIONS");
    expect(catalog.euroLlmLicense.sourceUrl).toBe("https://www.apache.org/licenses/LICENSE-2.0.txt");
    expect(text).toBe(catalog.euroLlmLicense.text);
    expect(catalog.euroLlmModelNotice).toMatchObject({
      parameters: 9152319488,
      bytes: 4913847008,
      sha256: "8b81c00366fd6e8edb1ebddfa96b5f17d6e266cd6d4984afe9b669eeb3699d3c",
      upstreamName: "EuroLLM-9B-Instruct",
      upstreamLicense: "Apache-2.0",
      repositoryFileBytes: 4913846624,
    });
    expect(catalog.euroLlmModelNotice.modificationNotice).toMatch(/differiscono/i);
    expect(catalog.euroLlmModelNotice.relationshipNotice).toMatch(/non è un prodotto ufficiale/i);
  });

  it("includes complete license texts and attribution for bundled runtime dependencies", () => {
    const ids = new Set(catalog.openSource.map((entry) => entry.id));
    for (const expectedId of [
      "llama-cpp",
      "llama-rn",
      "whisper-cpp",
      "whisper-rn",
      "whisper-tiny-weights",
      "codec-cpp",
      "vad-cpp",
      "nlohmann-json",
      "rotate-bits",
      "stb-image",
      "miniaudio",
      "anyascii",
      "sha256",
      "darts-clone-flux",
      "oniguruma-flux",
      "utf8proc-flux",
      "zip-flux",
      "miniz-flux",
    ]) {
      expect(ids.has(expectedId), `missing license entry: ${expectedId}`).toBe(true);
    }

    expect(ids.size).toBe(catalog.openSource.length);
    for (const entry of catalog.openSource) {
      expect(entry.license).toMatch(/^(MIT|ISC|Public domain|Apache License, Version 2\.0|BSD-2-Clause|BSD-3-Clause)/);
      expect(entry.copyright.length).toBeGreaterThan(5);
      expect(entry.text.length).toBeGreaterThan(entry.license === "Public domain" ? 30 : 100);
      expect(entry.sourceUrl).toMatch(/^https:\/\//);
    }

    for (const entry of catalog.openSource.filter((item) => item.license.startsWith("MIT"))) {
      expect(entry.text).toContain("Permission is hereby granted");
      expect(entry.text).toMatch(/THE SOFTWARE IS PROVIDED \"?AS IS\"?/);
    }
    const whisperWeights = catalog.openSource.find((entry) => entry.id === "whisper-tiny-weights");
    expect(whisperWeights?.role).toMatch(/distinti dal codice whisper\.cpp/i);
    expect(catalog.openSource.find((entry) => entry.id === "anyascii")?.text).toContain("ISC License");
    expect(catalog.openSource.find((entry) => entry.id === "sha256")?.text).toContain("Public domain");
    expect(catalog.openSource.find((entry) => entry.id === "miniaudio")?.text).toContain("MIT No Attribution");
  });

  it("builds the Android NOTICE with complete model and runtime licenses", () => {
    const notice = bundledModelPlugin.createNoticeText(catalog);
    const checkedInNotice = readProjectFile("docs/licenses/NOTICE.txt");

    expect(checkedInNotice).toBe(notice);
    const generatedAndroidNoticePath = resolve(
      process.cwd(),
      "android/app/src/main/assets/NOTICE.txt",
    );
    if (existsSync(generatedAndroidNoticePath)) {
      expect(readFileSync(generatedAndroidNoticePath, "utf8")).toBe(notice);
    }
    expect(notice).toContain(
      "Llama 3.2 is licensed under the Llama 3.2 Community License, Copyright © Meta Platforms, Inc. All Rights Reserved.",
    );
    expect(notice).toContain(catalog.llamaLicense.text.trim());
    expect(notice).toContain(catalog.acceptableUsePolicyUrl);
    expect(notice).toContain(catalog.qwen3License.text.trim());
    expect(notice).toContain(catalog.qwen35License.text.trim());
    expect(notice).toContain(catalog.euroLlmLicense.text.trim());
    expect(notice).toContain(catalog.euroLlmModelNotice.sha256);
    expect(notice).toContain("byte-for-byte identity with that listing is not claimed");
    expect(notice).toContain(catalog.qwen3ModelNotice.sha256);
    expect(notice).toContain(catalog.qwen35ModelNotice.sha256);
    expect(notice).toContain("not stated separately as verified copyright");
    expect(notice).toContain("no vision tensors");
    expect(notice).toContain("Camigliano states that he created and trained ORIONORT-lite from scratch");
    expect(notice).toContain("distinti dal codice whisper.cpp");

    for (const entry of catalog.openSource) {
      expect(notice).toContain(entry.text.trim());
      expect(notice).toContain(entry.sourceUrl);
      if (entry.id !== "eurollm-model-license") {
        expect(notice).toContain(entry.copyright);
      }
    }
  });

  it("does not expose the historical display nickname in UI or documentation", () => {
    const displayNickname = new RegExp(["ORIONORT", "Nova"].join("[- ]"), "i");
    const legacyId = ["orionort", "-nova"].join("");
    const legacyFilename = ["orionort", "-nova-4b.gguf"].join("");
    const userFacingFiles = [
      "app/(tabs)/index.tsx",
      "app/additional.tsx",
      "app/legal.tsx",
      "app/online.tsx",
      "app/references.tsx",
      "components/chat-settings-modal.tsx",
      "README.md",
      "TODO.md",
      "plan.md",
      "docs/licenses/Qwen3-4B-Instruct-2507-NOTICE.md",
      "docs/licenses/Qwen3.5-9B-NOTICE.md",
    ];
    const visibleText = userFacingFiles
      .map((path) => readProjectFile(path))
      .join("\n")
      .replaceAll(legacyFilename, "")
      .replaceAll(legacyId, "");

    expect(visibleText).not.toMatch(displayNickname);
  });
});
