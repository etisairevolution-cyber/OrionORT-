import { beforeEach, describe, expect, it, vi } from "vitest";

const fakeFileSystem = vi.hoisted(() => ({
  files: new Map<
    string,
    { size: number; modificationTime: number; text: string }
  >(),
  digest: vi.fn<(...args: unknown[]) => Promise<string>>(),
}));

vi.mock("expo-file-system", () => {
  class MockFile {
    readonly uri: string;

    constructor(base: string, name: string) {
      this.uri = `${base.replace(/\/$/, "")}/${name}`;
    }

    get exists() {
      return fakeFileSystem.files.has(this.uri);
    }

    info() {
      const entry = fakeFileSystem.files.get(this.uri);
      return {
        exists: Boolean(entry),
        size: entry?.size,
        modificationTime: entry?.modificationTime,
        uri: this.uri,
      };
    }

    async digest() {
      return fakeFileSystem.digest(this.uri);
    }

    async text() {
      return fakeFileSystem.files.get(this.uri)?.text ?? "";
    }

    async write(text: string) {
      fakeFileSystem.files.set(this.uri, {
        size: text.length,
        modificationTime: 2000,
        text,
      });
    }

    delete() {
      fakeFileSystem.files.delete(this.uri);
    }

    async move() {}
  }

  return {
    Directory: class {},
    DownloadTask: class {
      cancel() {}
      release() {}
    },
    File: MockFile,
    Paths: { document: "file:///documents" },
  };
});

vi.mock("../lib/personal-assistants", () => ({
  getActivePersonalAssistant: vi.fn(async () => null),
  getActivePersonalAssistantUri: vi.fn(async () => null),
}));

// Il modulo download ora legge lo spazio libero dal percorso legacy:
// senza questo mock Vitest/Rollup prova a parsare il modulo reale.
vi.mock("expo-file-system/legacy", () => ({
  getFreeDiskStorageAsync: vi.fn(async () => 0),
}));

import { getLocalModelOption } from "../lib/model-catalog";
import { getVerifiedLocalModelFile } from "../lib/model-download";

describe("verified local model file", () => {
  beforeEach(() => {
    fakeFileSystem.files.clear();
    fakeFileSystem.digest.mockReset();
  });

  it("rehashes a same-size file even when a matching sidecar already exists", async () => {
    const model = getLocalModelOption("orionort-nova");
    const modelUri = `file:///documents/${model.filename}`;
    const markerUri = `${modelUri}.sha256`;
    fakeFileSystem.files.set(modelUri, {
      size: model.bytes,
      modificationTime: 1000,
      text: "tampered file with original byte count",
    });
    fakeFileSystem.files.set(markerUri, {
      size: model.sha256.length,
      modificationTime: 1000,
      text: model.sha256,
    });
    fakeFileSystem.digest.mockResolvedValue("0".repeat(64));

    const result = await getVerifiedLocalModelFile("orionort-nova");

    expect(fakeFileSystem.digest).toHaveBeenCalledWith(modelUri);
    expect(result).toBeNull();
    expect(fakeFileSystem.files.has(modelUri)).toBe(false);
    expect(fakeFileSystem.files.has(markerUri)).toBe(false);
  });
});
