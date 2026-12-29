import { describe, expect, it } from "vitest";

import {
  needsThinkingDisabledRetry,
  resolveVisibleGenerationText,
  splitThinkingContent,
} from "../lib/chat-reasoning";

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

describe("empty visible answer recovery", () => {
  it("shows the thinking text instead of an empty answer when only reasoning was produced", () => {
    const parsed = splitThinkingContent(
      "<think>Devo creare prima la lista degli oggetti per Roblox Studio.</think>",
    );
    expect(parsed.content).toBe("");
    expect(
      resolveVisibleGenerationText(
        { content: parsed.content, reasoningContent: parsed.reasoningContent },
        "",
        parsed.reasoningContent,
      ),
    ).toBe("Devo creare prima la lista degli oggetti per Roblox Studio.");
  });

  it("keeps the visible answer when the model answered normally", () => {
    expect(
      resolveVisibleGenerationText(
        { content: "Passo 1 pronto.", reasoningContent: "Pensiero breve." },
        "",
        "Pensiero breve.",
      ),
    ).toBe("Passo 1 pronto.");
  });

  it("requests a no-thinking retry only for reasoning-only output", () => {
    expect(
      needsThinkingDisabledRetry(
        { content: "", reasoningContent: "Solo pensiero" },
        "",
        "Solo pensiero",
      ),
    ).toBe(true);
    expect(
      needsThinkingDisabledRetry(
        { content: "Risposta", reasoningContent: "Pensiero" },
        "",
        "Pensiero",
      ),
    ).toBe(false);
    expect(needsThinkingDisabledRetry({ content: "" }, "", "")).toBe(false);
  });
});
