import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

import {
  APP_LOCALES,
  getReplyLanguageInstruction,
  resolveInitialLocale,
  restoreLocaleCode,
  translate,
} from "../lib/i18n";
import { LOCALES_DATA } from "../lib/locales-data";

function collectSourceFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...collectSourceFiles(full));
    else if (/\.(ts|tsx)$/.test(entry.name)) out.push(full);
  }
  return out;
}

function usedTranslationKeys(): Set<string> {
  const roots = ["app", "components", "lib"].map((d) => join(process.cwd(), d));
  const keys = new Set<string>();
  const literal = /\bt\(\s*["']([a-zA-Z][\w.-]*\.[\w.-]+)["']/g;
  const knownPrefixes = [
    "chat.", "history.", "settings.", "web.", "voice.", "memory.",
    "assistants.", "online.", "additional.", "refs.", "legal.",
    "profile.", "announce", "release", "common.", "modelDetail.",
    "modelLabel.", "downloadError.", "localError.", "backup.", "tab.",
    "language.", "tips.", "licenses.", "media.",
  ];
  const detailKey = /detailKey:\s*["']([\w.-]+)["']/g;
  const labelKey = /labelKey:\s*["']([\w.-]+)["']/g;
  for (const root of roots) {
    for (const file of collectSourceFiles(root)) {
      if (file.endsWith("locales-data.ts") || file.endsWith("i18n.ts")) continue;
      const text = readFileSync(file, "utf8");
      for (const match of text.matchAll(literal)) { if (knownPrefixes.some((pre) => match[1].startsWith(pre))) keys.add(match[1]); }
      for (const match of text.matchAll(detailKey)) keys.add(match[1]);
      for (const match of text.matchAll(labelKey)) keys.add(match[1]);
    }
  }
  // Chiavi costruite dinamicamente nel codice.
  keys.add("downloadError.cancelled");
  keys.add("downloadError.notInstalled");
  return keys;
}

describe("app languages", () => {
  it("offers exactly the 25 requested languages", () => {
    expect(APP_LOCALES).toHaveLength(25);
    expect(APP_LOCALES.map((l) => l.code)).toEqual([
      "en", "es", "zh", "fr", "ar", "pt", "ru", "de", "hi", "id", "ja", "ko",
      "sw", "tr", "vi", "it", "bn", "ur", "fa", "tl", "pl", "nl", "ta", "th", "pcm",
    ]);
  });

  it("opens in English on first launch", () => {
    expect(resolveInitialLocale()).toBe("en");
    expect(restoreLocaleCode(null)).toBe("en");
    expect(restoreLocaleCode("xx")).toBe("en");
  });

  it("keeps a saved valid choice and falls back to English text", () => {
    expect(restoreLocaleCode("it")).toBe("it");
    expect(translate("it", "profile.title")).not.toBe("profile.title");
    expect(translate("pcm", "chiave.inesistente")).toBe("chiave.inesistente");
  });

  it("marks Arabic, Persian and Urdu as RTL and instructs the reply language", () => {
    const rtl = APP_LOCALES.filter((l) => l.dir === "rtl").map((l) => l.code);
    expect(rtl).toEqual(["ar", "ur", "fa"]);
    expect(getReplyLanguageInstruction("it")).toContain("Italian");
  });

  it("has a translation for every used key in every language", () => {
    const dictionaries = LOCALES_DATA as unknown as Record<
      string,
      Record<string, string>
    >;
    const englishKeys = new Set(Object.keys(dictionaries.en ?? {}));
    const usedKeys = usedTranslationKeys();
    const missingInEnglish = [...usedKeys].filter((k) => !englishKeys.has(k));
    expect(missingInEnglish).toEqual([]);

    for (const locale of APP_LOCALES) {
      const dict = dictionaries[locale.code] ?? {};
      const missing = [...englishKeys].filter(
        (k) => typeof dict[k] !== "string" || !dict[k].trim(),
      );
      expect(missing, `${locale.code} missing keys`).toEqual([]);
      expect(translate(locale.code, "chat.writeMessage").length).toBeGreaterThan(0);
      expect(translate(locale.code, "profile.title")).not.toBe("profile.title");
    }
  });

  it("keeps placeholders aligned across languages for templated keys", () => {
    const dictionaries = LOCALES_DATA as unknown as Record<
      string,
      Record<string, string>
    >;
    const placeholders = (value: string) =>
      [...value.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(",");
    for (const key of Object.keys(dictionaries.en ?? {})) {
      const expected = placeholders(dictionaries.en[key]);
      if (!expected) continue;
      for (const locale of APP_LOCALES) {
        const value = dictionaries[locale.code]?.[key] ?? "";
        expect(placeholders(value), `${locale.code}:${key}`).toBe(expected);
      }
    }
  });
});
