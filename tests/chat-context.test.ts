import { describe, expect, it } from "vitest";

import { buildPromptWithinContext } from "../lib/chat-context";
import type {
  ChatMessage,
  LocalModelSession,
  PromptMessage,
} from "../lib/llama-runtime";

function createMockSession() {
  let nextTokenId = 1;
  const tokenText = new Map<number, string>();
  const calls: Array<{
    messages: PromptMessage[];
    maxTokens: number;
    temperature: number;
    topP: number;
  }> = [];

  const session: LocalModelSession = {
    async tokenize(text) {
      const words = text.trim() ? text.trim().split(/\s+/) : [];
      return words.map((word) => {
        const id = nextTokenId++;
        tokenText.set(id, word);
        return id;
      });
    },
    async detokenize(tokens) {
      return tokens.map((token) => tokenText.get(token) ?? "token").join(" ");
    },
    async complete(messages, parameters, onToken) {
      calls.push({ messages, ...parameters });
      const summary = "Memoria aggiornata: obiettivi, fatti e decisioni utili.";
      onToken(summary);
      return summary;
    },
    async stop() {},
    async release() {},
  };

  return { session, calls };
}

function message(
  id: string,
  role: "user" | "assistant",
  content: string,
): ChatMessage {
  return { id, role, content };
}

describe("progressive local chat context", () => {
  it("derives output capacity from free context instead of a fixed short preset", async () => {
    const { session } = createMockSession();
    const built = await buildPromptWithinContext(
      session,
      [],
      message("latest", "user", "Ciao"),
      "Sei Llama, rispondi in italiano.",
      2048,
    );

    expect(built.maxOutputTokens).toBeGreaterThan(1000);
    expect(built.maxOutputTokens).toBeLessThan(2048);
    expect(built.messages.at(-1)?.content).toBe("Ciao");
  });

  it("summarizes the oldest content when token load grows and keeps recent turns verbatim", async () => {
    const { session, calls } = createMockSession();
    const history = Array.from({ length: 20 }, (_, index) =>
      message(
        `m-${index}`,
        index % 2 === 0 ? "user" : "assistant",
        `${index < 10 ? "inizio" : "recente"} ${`dettaglio-${index} `.repeat(48)}`,
      ),
    );
    const latest = message("latest", "user", "Quali erano i punti principali?");

    const first = await buildPromptWithinContext(
      session,
      history,
      latest,
      "Sei Llama, rispondi in italiano.",
      1024,
    );

    expect(first.summarizedMessageCount).toBeGreaterThan(0);
    expect(first.summary).toContain("Memoria aggiornata");
    expect(first.messages[0]?.content).toContain("Memoria sintetica");
    expect(first.messages.at(-1)?.content).toBe(latest.content);
    expect(
      first.messages.some((item) => item.content.includes("recente")),
    ).toBe(true);
    expect(first.maxOutputTokens).toBeGreaterThan(0);
    expect(calls.length).toBeGreaterThan(0);
    expect(calls[0]).toMatchObject({
      maxTokens: 256,
      temperature: 0.5,
      topP: 0.8,
    });
  });

  it("extends the existing summary as new turns push older details out of the context", async () => {
    const { session } = createMockSession();
    const history = Array.from({ length: 20 }, (_, index) =>
      message(
        `m-${index}`,
        index % 2 === 0 ? "user" : "assistant",
        `fatto-${index} `.repeat(50),
      ),
    );
    const first = await buildPromptWithinContext(
      session,
      history,
      message("u-1", "user", "Continua"),
      "Sei Llama.",
      1024,
    );
    const extendedHistory = [
      ...history,
      message("u-2", "user", "Aggiungo un altro dettaglio."),
      message("a-2", "assistant", "Ricevuto, lo terrò presente."),
    ];
    const second = await buildPromptWithinContext(
      session,
      extendedHistory,
      message("u-3", "user", "Cosa ricordi?"),
      "Sei Llama.",
      1024,
      first.summary,
      first.summarizedMessageCount,
    );

    expect(second.summarizedMessageCount).toBeGreaterThanOrEqual(
      first.summarizedMessageCount,
    );
    expect(second.summary).toContain("Memoria aggiornata");
    expect(second.maxOutputTokens).toBeGreaterThan(0);
  });
});
