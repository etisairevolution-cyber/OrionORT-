import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const expoConfig = readFileSync(new URL("../app.config.ts", import.meta.url), "utf8");

describe("backup della Memoria AI locale", () => {
  it("disattiva i backup Android nella configurazione Expo usata da Prebuild", () => {
    expect(expoConfig).toMatch(/allowBackup:\s*false/);
  });
});
