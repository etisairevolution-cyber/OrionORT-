import { describe, expect, it } from "vitest";

import { CHAT_AUTO_SCROLL_THRESHOLD_PX, getChatBottomScrollOffset, isNearChatBottom } from "../lib/chat-scroll";

describe("smart chat auto-scroll threshold", () => {
  it("continues following while at the bottom or within 60 pixels", () => {
    expect(CHAT_AUTO_SCROLL_THRESHOLD_PX).toBe(60);
    expect(isNearChatBottom(500, 1000, 500)).toBe(true);
    expect(isNearChatBottom(440, 1000, 500)).toBe(true);
  });

  it("pauses after the user scrolls more than 60 pixels away", () => {
    expect(isNearChatBottom(439, 1000, 500)).toBe(false);
  });

  it("clamps overscroll beyond the end to the bottom state", () => {
    expect(isNearChatBottom(520, 1000, 500)).toBe(true);
  });

  it("scrolls to the last message at the bottom of a chronological list", () => {
    expect(getChatBottomScrollOffset(1000, 500)).toBe(500);
    expect(getChatBottomScrollOffset(400, 500)).toBe(0);
    expect(getChatBottomScrollOffset(0, 500)).toBe(0);
  });
});
