import { describe, expect, it } from "vitest";

import {
  BACKGROUND_PRESETS,
  DEFAULT_CHAT_APPEARANCE,
  restoreChatAppearance,
} from "../lib/chat-appearance";

describe("single app background", () => {
  it("uses the default background when nothing has been saved", () => {
    expect(restoreChatAppearance(null)).toEqual(DEFAULT_CHAT_APPEARANCE);
    expect(restoreChatAppearance(null).background).toBe(BACKGROUND_PRESETS[0].color);
  });

  it("uses the new single background fields", () => {
    const restored = restoreChatAppearance(
      JSON.stringify({
        background: BACKGROUND_PRESETS[2].color,
        backgroundImageUri: "file:///private/chat-backgrounds/app.jpg",
      }),
    );
    expect(restored.background).toBe(BACKGROUND_PRESETS[2].color);
    expect(restored.backgroundImageUri).toBe("file:///private/chat-backgrounds/app.jpg");
    // i campi legacy vengono allineati allo sfondo unico
    expect(restored.appBackground).toBe(restored.background);
    expect(restored.chatBackground).toBe(restored.background);
  });

  it("migrates legacy separate backgrounds: chat photo wins, then app photo", () => {
    const restored = restoreChatAppearance(
      JSON.stringify({
        appBackground: BACKGROUND_PRESETS[2].color,
        chatBackground: BACKGROUND_PRESETS[3].color,
        appBackgroundImageUri: "file:///private/chat-backgrounds/app.jpg",
        chatBackgroundImageUri: "file:///private/chat-backgrounds/chat.png",
      }),
    );
    expect(restored.background).toBe(BACKGROUND_PRESETS[3].color);
    expect(restored.backgroundImageUri).toBe("file:///private/chat-backgrounds/chat.png");
  });

  it("falls back per field when saved colors are not in the supported palette", () => {
    const restored = restoreChatAppearance(
      JSON.stringify({
        background: "#ffffff",
        chatBackground: BACKGROUND_PRESETS[1].color,
      }),
    );
    expect(restored.background).toBe(BACKGROUND_PRESETS[1].color);
  });

  it("falls back safely from malformed or unexpected storage", () => {
    expect(restoreChatAppearance("{broken")).toEqual(DEFAULT_CHAT_APPEARANCE);
    expect(restoreChatAppearance(JSON.stringify(null))).toEqual(DEFAULT_CHAT_APPEARANCE);
  });

  it("restores only private local image URIs", () => {
    const restored = restoreChatAppearance(
      JSON.stringify({
        backgroundImageUri: "https://example.com/photo.jpg",
        chatBackgroundImageUri: "file:///private/chat-backgrounds/chat-photo.jpg",
      }),
    );
    expect(restored.backgroundImageUri).toBe("file:///private/chat-backgrounds/chat-photo.jpg");
  });
});
