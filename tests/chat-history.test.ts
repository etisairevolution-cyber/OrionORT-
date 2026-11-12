import { describe, expect, it } from "vitest";

import {
  createNewConversation,
  NEW_CHAT_TITLE,
  restoreChatHistory,
  titleFromMessages,
} from "../lib/chat-history";
import type { ChatMessage } from "../lib/llama-runtime";

const legacyMessages: ChatMessage[] = [
  { id: "u1", role: "user", content: "Pianifica un fine settimana a Roma" },
  {
    id: "a1",
    role: "assistant",
    content: "Volentieri. Che date hai in mente?",
  },
];

describe("local chat history", () => {
  it("migrates the existing single-chat history without losing its messages", () => {
    const restored = restoreChatHistory(
      null,
      JSON.stringify(legacyMessages),
      1234,
    );
    const active = restored.conversations[0];

    expect(restored.activeConversationId).toBe("chat-migrated-1234");
    expect(active?.title).toBe("Pianifica un fine settimana a Roma");
    expect(active?.messages).toEqual(legacyMessages);
    expect(active?.summarizedMessageCount).toBe(0);
  });

  it("uses a valid multi-chat store before legacy data and restores the active conversation", () => {
    const older = {
      ...createNewConversation(100),
      id: "old",
      title: "Vecchia chat",
    };
    const current = {
      ...createNewConversation(200),
      id: "current",
      title: "Chat corrente",
      messages: legacyMessages,
      summary: "Preferisce risposte in italiano.",
      summarizedMessageCount: 1,
    };
    const saved = {
      version: 2,
      activeConversationId: "current",
      conversations: [older, current],
    };

    const restored = restoreChatHistory(
      JSON.stringify(saved),
      JSON.stringify([]),
      300,
    );

    expect(restored.activeConversationId).toBe("current");
    expect(restored.conversations).toHaveLength(2);
    expect(restored.conversations[1]?.summary).toBe(
      "Preferisce risposte in italiano.",
    );
    expect(restored.conversations[1]?.messages).toEqual(legacyMessages);
  });

  it("creates a new empty chat and derives titles from the first user message", () => {
    const conversation = createNewConversation(42);

    expect(conversation.title).toBe(NEW_CHAT_TITLE);
    expect(titleFromMessages(legacyMessages)).toBe(
      "Pianifica un fine settimana a Roma",
    );
    expect(titleFromMessages([])).toBe(NEW_CHAT_TITLE);
    expect(
      titleFromMessages([
        {
          ...legacyMessages[0]!,
          content: "Una domanda molto lunga ".repeat(5),
        },
      ]),
    ).toHaveLength(42);
  });

  it("falls back safely from malformed storage", () => {
    const restored = restoreChatHistory("{broken", "not-json", 99);

    expect(restored.conversations).toHaveLength(1);
    expect(restored.conversations[0]?.messages).toEqual([]);
    expect(restored.activeConversationId).toBe(restored.conversations[0]?.id);
  });
});
