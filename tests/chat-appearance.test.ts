import { describe, expect, it } from "vitest";

import {
  APP_BACKGROUND_PRESETS,
  CHAT_BACKGROUND_PRESETS,
  DEFAULT_CHAT_APPEARANCE,
  restoreChatAppearance,
} from "../lib/chat-appearance";

describe("local chat appearance", () => {
  it("uses the default app and chat backgrounds when nothing has been saved", () => {
    expect(restoreChatAppearance(null)).toEqual(DEFAULT_CHAT_APPEARANCE);
  });

  it("restores independently selected app and chat backgrounds", () => {
    const appearance = {
      appBackground: APP_BACKGROUND_PRESETS[2].color,
      chatBackground: CHAT_BACKGROUND_PRESETS[3].color,
      appBackgroundImageUri: "file:///private/chat-backgrounds/app.jpg",
      chatBackgroundImageUri: "file:///private/chat-backgrounds/chat.png",
    };

    expect(restoreChatAppearance(JSON.stringify(appearance))).toEqual(
      appearance,
    );
  });

  it("falls back per field when saved colors are not in the supported palettes", () => {
    expect(
      restoreChatAppearance(
        JSON.stringify({
          appBackground: "#ffffff",
          chatBackground: CHAT_BACKGROUND_PRESETS[1].color,
        }),
      ),
    ).toEqual({
      ...DEFAULT_CHAT_APPEARANCE,
      appBackground: DEFAULT_CHAT_APPEARANCE.appBackground,
      chatBackground: CHAT_BACKGROUND_PRESETS[1].color,
    });
  });

  it("falls back safely from malformed or unexpected storage", () => {
    expect(restoreChatAppearance("{broken")).toEqual(DEFAULT_CHAT_APPEARANCE);
    expect(restoreChatAppearance(JSON.stringify(null))).toEqual(
      DEFAULT_CHAT_APPEARANCE,
    );
  });

  it("restores only private local image URIs", () => {
    const restored = restoreChatAppearance(
      JSON.stringify({
        appBackgroundImageUri: "https://example.com/photo.jpg",
        chatBackgroundImageUri:
          "file:///private/chat-backgrounds/chat-photo.jpg",
      }),
    );

    expect(restored.appBackgroundImageUri).toBeNull();
    expect(restored.chatBackgroundImageUri).toBe(
      "file:///private/chat-backgrounds/chat-photo.jpg",
    );
  });
});
