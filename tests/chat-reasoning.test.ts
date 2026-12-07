import { describe, expect, it } from "vitest";

import { splitThinkingContent } from "../lib/chat-reasoning";

describe("splitThinkingContent", () => {
  it("separates a closed think block from the final answer", () => {
    expect(
      splitThinkingContent(
        "<think>Valuto la domanda.</think>\n\nCiao! Come posso aiutarti?",
      ),
    ).toEqual({
      content: "\n\nCiao! Come posso aiutarti?",
      reasoningContent: "Valuto la domanda.",
    });
  });

  it("keeps an open streaming think block out of the answer", () => {
    expect(splitThinkingContent("<think>Sto ancora ragionando")).toEqual({
      content: "",
      reasoningContent: "Sto ancora ragionando",
    });
  });

  it("leaves ordinary text unchanged", () => {
    expect(splitThinkingContent("Ciao!")).toEqual({ content: "Ciao!" });
  });

  it("collects multiple thinking blocks and preserves surrounding answer text", () => {
    expect(
      splitThinkingContent(
        "Prima <think>Passaggio uno.</think>Risposta <think>Passaggio due.</think> finale",
      ),
    ).toEqual({
      content: "Prima Risposta  finale",
      reasoningContent: "Passaggio uno.\n\nPassaggio due.",
    });
  });
});
