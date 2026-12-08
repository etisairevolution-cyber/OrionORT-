export interface SplitThinkingContent {
  content: string;
  reasoningContent?: string;
}

/**
 * Separates Qwen-style <think> blocks from the user-facing answer. An open
 * block is treated as reasoning while tokens are still streaming.
 */
export function splitThinkingContent(text: string): SplitThinkingContent {
  const thinkBlock = /<think\s*>([\s\S]*?)(?:<\/think\s*>|$)/gi;
  const reasoningParts: string[] = [];
  let content = "";
  let cursor = 0;
  let match: RegExpExecArray | null;

  while ((match = thinkBlock.exec(text)) !== null) {
    content += text.slice(cursor, match.index);
    const reasoningPart = match[1]?.trim();
    if (reasoningPart) reasoningParts.push(reasoningPart);
    cursor = thinkBlock.lastIndex;
  }

  content += text.slice(cursor);
  content = content.replace(/<\/think\s*>/gi, "");
  const reasoningContent = reasoningParts.join("\n\n").trim();

  return {
    content,
    ...(reasoningContent ? { reasoningContent } : {}),
  };
}
