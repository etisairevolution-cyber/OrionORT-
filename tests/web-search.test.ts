import { describe, expect, it } from "vitest";

import {
  appendWebSources,
  fitWebSearchPrompt,
  buildWebSearchPrompt,
  type WebSearchResult,
} from "../lib/web-search";

const results: WebSearchResult[] = Array.from({ length: 7 }, (_, index) => ({
  title: `Fonte ${index + 1}`,
  url: `https://example.com/${index + 1}`,
  content: `Contenuto della pagina ${index + 1}`,
}));

describe("web search context", () => {
  it("preserves the exact question and includes short excerpts from up to five results", () => {
    const question = "com’è si fa la pasta?  ";
    const prompt = buildWebSearchPrompt(question, results);

    expect(prompt.startsWith(`Domanda esatta dell’utente: ${question}`)).toBe(
      true,
    );
    expect(prompt).toContain("Fonte 1");
    expect(prompt).toContain("Fonte 5");
    expect(prompt).not.toContain("Fonte 6");
    expect(prompt).toContain("Contenuto della pagina 5");
  });

  it("fits excerpts to a token budget without changing the exact question", async () => {
    const question = "  com’è si fa la pasta?  ";
    const longResults = results.map((result) => ({
      ...result,
      content: `${"testo ".repeat(40)}fine`,
    }));
    const fitted = await fitWebSearchPrompt(
      question,
      longResults,
      500,
      async (text) => Array.from(text, (_, index) => index),
    );

    expect(fitted.fits).toBe(true);
    expect(fitted.tokenCount).toBeLessThanOrEqual(500);
    expect(fitted.prompt).toContain(`Domanda esatta dell’utente: ${question}`);
    expect(fitted.prompt).not.toContain("fine");
  });

  it("shows no more than five source citations", () => {
    const answer = appendWebSources("Risposta", results);

    expect(answer).toContain("Fonti consultate:");
    expect(answer).toContain("https://example.com/5");
    expect(answer).not.toContain("https://example.com/6");
  });
});
