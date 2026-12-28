import { describe, expect, it } from "vitest";

import { markdownToPlainText, parseInlineMarkdown, parseMarkdownBlocks } from "../lib/chat-markdown";

describe("chat markdown", () => {
  it("parses bold, italic and inline code as separate runs", () => {
    expect(parseInlineMarkdown("**forte**, *corsivo* e `x = 1`")).toEqual([
      { text: "forte", style: "bold" },
      { text: ", ", style: "text" },
      { text: "corsivo", style: "italic" },
      { text: " e ", style: "text" },
      { text: "x = 1", style: "code" },
    ]);
  });

  it("parses headings, unordered and ordered lists, and fenced code blocks", () => {
    expect(parseMarkdownBlocks("## Titolo\n\n- primo\n- secondo\n\n```ts\nconst x = 1;\n```\n\n1. uno\n2. due")).toEqual([
      { type: "heading", level: 2, text: "Titolo" },
      { type: "list", ordered: false, items: ["primo", "secondo"] },
      { type: "code", language: "ts", text: "const x = 1;" },
      { type: "list", ordered: true, items: ["uno", "due"] },
    ]);
  });

  it("keeps code in a code block even when the model never closes the fence", () => {
    const blocks = parseMarkdownBlocks("Ecco lo script:\n\n```python\nprint('ciao')\nx = 1");
    expect(blocks).toContainEqual({ type: "code", language: "python", text: "print('ciao')\nx = 1" });
  });

  it("keeps inline-start code on the fence line inside a code block", () => {
    const blocks = parseMarkdownBlocks("```python print('ciao')");
    expect(blocks[0]).toEqual({ type: "code", language: "python", text: "print('ciao')" });
  });

  it("returns readable copy text without markdown markers and preserves code", () => {
    expect(markdownToPlainText("**Ciao** *mondo*\n\n- uno\n- `due`\n\n```js\nconst x = 1;\n```"))
      .toBe("Ciao mondo\n\n• uno\n• due\n\nconst x = 1;");
  });
});
