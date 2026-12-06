import { readFileSync } from "node:fs";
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

interface LicenseCatalog {
  llamaLicense: {
    title: string;
    releaseDate: string;
    sourceUrl: string;
    repositoryUrl: string;
    text: string;
  };
  acceptableUsePolicyUrl: string;
  novaLicense: {
    title: string;
    sourceUrl: string;
    copyright: string;
    text: string;
  };
  novaModelNotice: {
    displayName: string;
    parameters: number;
    bytes: number;
    sha256: string;
    upstreamName: string;
    upstreamLicense: string;
    upstreamLicenseUrl: string;
    modificationNotice: string;
    relationshipNotice: string;
  };
  openSource: OpenSourceLicense[];
}

const catalog = require("../assets/license-catalog.json") as LicenseCatalog;
const bundledModelPlugin = require("../plugins/with-bundled-model.js") as {
  createNoticeText: (value: LicenseCatalog) => string;
};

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

  it("includes full MIT texts and notices for the native engines and bindings", () => {
    expect(catalog.openSource.map((entry) => entry.id)).toEqual([
      "llama-cpp",
      "llama-rn",
      "whisper-cpp",
      "whisper-rn",
    ]);

    for (const entry of catalog.openSource) {
      expect(entry.license).toMatch(/^MIT/);
      expect(entry.copyright).toContain("Copyright");
      expect(entry.text).toContain(
        "Permission is hereby granted, free of charge",
      );
      expect(entry.text).toContain('THE SOFTWARE IS PROVIDED "AS IS"');
      expect(entry.sourceUrl).toMatch(/^https:\/\//);
    }
  });

  it("retains Nova provenance, Apache 2.0, integrity and non-endorsement notices", () => {
    expect(catalog.novaLicense.title).toBe("Apache License, Version 2.0");
    expect(catalog.novaLicense.sourceUrl).toBe(
      "https://huggingface.co/Qwen/Qwen3-4B-Instruct-2507/raw/main/LICENSE",
    );
    expect(catalog.novaLicense.copyright).toBe("Copyright 2024 Alibaba Cloud");
    expect(catalog.novaLicense.text).toContain(
      "TERMS AND CONDITIONS FOR USE, REPRODUCTION, AND DISTRIBUTION",
    );
    expect(catalog.novaLicense.text).toContain("END OF TERMS AND CONDITIONS");
    expect(catalog.novaLicense.text).toContain("Copyright 2024 Alibaba Cloud");
    expect(catalog.novaLicense.text).toContain(
      "9. Accepting Warranty or Additional Liability.",
    );
    expect(
      readFileSync(
        resolve(process.cwd(), "docs/licenses/Apache-2.0.txt"),
        "utf8",
      ),
    ).toBe(catalog.novaLicense.text);
    expect(catalog.novaModelNotice).toMatchObject({
      displayName: "ORIONORT-Nova · 4B",
      parameters: 4022468096,
      bytes: 2497280736,
      sha256:
        "2fde00ce69dd4899c70d020845e2638353015bba0fdf161b3eb965f2bca4464e",
      upstreamName: "Qwen3 4B Instruct 2507",
      upstreamLicense: "Apache-2.0",
    });
    expect(catalog.novaModelNotice.modificationNotice).toMatch(
      /senza modifiche/i,
    );
    expect(catalog.novaModelNotice.relationshipNotice).toMatch(
      /non è presentato come prodotto ufficiale/i,
    );
  });

  it("builds the Android NOTICE with the complete Llama, Apache and MIT licenses", () => {
    const notice = bundledModelPlugin.createNoticeText(catalog);

    expect(notice).toContain(
      "Llama 3.2 is licensed under the Llama 3.2 Community License, Copyright © Meta Platforms, Inc. All Rights Reserved.",
    );
    expect(notice).toContain(catalog.llamaLicense.text.trim());
    expect(notice).toContain(catalog.acceptableUsePolicyUrl);
    expect(notice).toContain(catalog.novaLicense.text.trim());
    expect(notice).toContain(catalog.novaLicense.copyright);
    expect(notice).toContain(catalog.novaModelNotice.sha256);
    expect(notice).toContain(catalog.novaModelNotice.upstreamName);
    expect(notice).toContain("not an official product");
    expect(notice).toContain("Qwen, UTTER, or EuroLLM");
    expect(notice).toContain("No responsibility for OrionORT or its outputs");

    for (const entry of catalog.openSource) {
      expect(notice).toContain(entry.text.trim());
      expect(notice).toContain(entry.sourceUrl);
    }
  });
});
