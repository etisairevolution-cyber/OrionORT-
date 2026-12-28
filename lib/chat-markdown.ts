export type InlineMarkdownPart = {
  text: string;
  style: "text" | "bold" | "italic" | "code";
};

export type MarkdownBlock =
  | { type: "paragraph"; text: string }
  | { type: "heading"; text: string; level: number }
  | { type: "list"; ordered: boolean; items: string[] }
  | { type: "code"; language: string; text: string };

const INLINE_MARKDOWN_PATTERN = /\*\*[^*]+\*\*|__[^_]+__|`[^`]+`|\*[^*\n]+\*|_[^_\n]+_/g;

export function parseInlineMarkdown(text: string): InlineMarkdownPart[] {
  const parts: InlineMarkdownPart[] = [];
  let cursor = 0;
  let match: RegExpExecArray | null;

  while ((match = INLINE_MARKDOWN_PATTERN.exec(text)) !== null) {
    if (match.index > cursor) {
      parts.push({ text: text.slice(cursor, match.index), style: "text" });
    }
    const token = match[0];
    if (token.startsWith("**") || token.startsWith("__")) {
      parts.push({ text: token.slice(2, -2), style: "bold" });
    } else if (token.startsWith("`")) {
      parts.push({ text: token.slice(1, -1), style: "code" });
    } else {
      parts.push({ text: token.slice(1, -1), style: "italic" });
    }
    cursor = match.index + token.length;
  }

  if (cursor < text.length) parts.push({ text: text.slice(cursor), style: "text" });
  return parts.length ? parts : [{ text, style: "text" }];
}

const isListItem = (line: string) => /^\s*(?:[-*+]\s+|\d+[.)]\s+)/.test(line);
const isSpecialBlock = (line: string) =>
  /^\s*```/.test(line) || /^\s{0,3}#{1,6}\s+/.test(line) || isListItem(line);

export function parseMarkdownBlocks(markdown: string): MarkdownBlock[] {
  const lines = markdown.replace(/\r\n?/g, "\n").split("\n");
  const blocks: MarkdownBlock[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index] ?? "";
    if (!line.trim()) {
      index += 1;
      continue;
    }

    const fence = line.match(/^\s*```\s*([^\s`]*)?.*$/);
    // Bug fix: alcuni modelli aprono il fence con ```linguaggio ma non lo
    // chiudono mai, oppure scrivono ```codice sulla stessa riga. In entrambi
    // i casi il codice deve finire in un blocco copiabile, non nel testo.
    if (fence && !fence[0].includes("```\n") && line.replace(/^\s*```/, "").trim() && !line.trim().startsWith("```\n")) {
      const rest = line.replace(/^\s*```\s*([^\s`]*)?/, "");
      if (rest.trim()) {
        blocks.push({ type: "code", language: fence[1] ?? "", text: rest.trim() });
        index += 1;
        continue;
      }
    }
    if (fence) {
      const language = fence[1] ?? "";
      const code: string[] = [];
      index += 1;
      while (index < lines.length && !/^\s*```\s*[^\s`]*\s*$/.test(lines[index] ?? "")) {
        code.push(lines[index] ?? "");
        index += 1;
      }
      if (index < lines.length) index += 1;
      blocks.push({ type: "code", language, text: code.join("\n") });
      continue;
    }

    const heading = line.match(/^\s{0,3}(#{1,6})\s+(.+?)\s*#*\s*$/);
    if (heading) {
      blocks.push({ type: "heading", level: heading[1]?.length ?? 1, text: heading[2] ?? "" });
      index += 1;
      continue;
    }

    if (isListItem(line)) {
      const firstOrdered = /^\s*\d+[.)]\s+/.test(line);
      const items: string[] = [];
      while (index < lines.length && isListItem(lines[index] ?? "")) {
        const item = (lines[index] ?? "").replace(/^\s*(?:[-*+]\s+|\d+[.)]\s+)/, "");
        items.push(item);
        index += 1;
      }
      blocks.push({ type: "list", ordered: firstOrdered, items });
      continue;
    }

    const paragraph: string[] = [];
    while (index < lines.length) {
      const current = lines[index] ?? "";
      if (!current.trim() || (paragraph.length > 0 && isSpecialBlock(current))) break;
      paragraph.push(current.trim());
      index += 1;
    }
    blocks.push({ type: "paragraph", text: paragraph.join("\n") });
  }

  return blocks;
}

export function markdownToPlainText(markdown: string): string {
  return parseMarkdownBlocks(markdown)
    .map((block) => {
      if (block.type === "code") return block.text;
      if (block.type === "list") {
        return block.items
          .map((item, index) => `${block.ordered ? `${index + 1}.` : "•"} ${inlineToPlainText(item)}`)
          .join("\n");
      }
      return inlineToPlainText(block.text);
    })
    .filter(Boolean)
    .join("\n\n");
}

function inlineToPlainText(text: string): string {
  return parseInlineMarkdown(text)
    .map((part) => part.style === "code"
      ? part.text
      : part.text
          .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
          .replace(/\[([^\]]+)\]\(([^)]*)\)/g, "$1")
          .replace(/<https?:\/\/[^>]+>/g, (url) => url.slice(1, -1))
          .replace(/<[^>]+>/g, "")
          .replace(/~~/g, ""))
    .join("")
    .trim();
}
