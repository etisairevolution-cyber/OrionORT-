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

  it("builds the Android NOTICE with the full agreement and every MIT license", () => {
    const notice = bundledModelPlugin.createNoticeText(catalog);

    expect(notice).toContain(
      "Llama 3.2 is licensed under the Llama 3.2 Community License, Copyright © Meta Platforms, Inc. All Rights Reserved.",
    );
    expect(notice).toContain(catalog.llamaLicense.text.trim());
    expect(notice).toContain(catalog.acceptableUsePolicyUrl);

    for (const entry of catalog.openSource) {
      expect(notice).toContain(entry.text.trim());
      expect(notice).toContain(entry.sourceUrl);
    }
  });
});
