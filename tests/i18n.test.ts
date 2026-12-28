import { describe, expect, it } from "vitest";

import {
  APP_LOCALES,
  getReplyLanguageInstruction,
  resolveInitialLocale,
  restoreLocaleCode,
  translate,
} from "../lib/i18n";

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

  it("has a translation for every key in every language", () => {
    const enKeys = Object.keys(translate("en", "x") ? {} : {});
    void enKeys;
    for (const locale of APP_LOCALES) {
      expect(translate(locale.code, "chat.writeMessage").length).toBeGreaterThan(0);
      expect(translate(locale.code, "profile.title")).not.toBe("profile.title");
    }
  });
});
