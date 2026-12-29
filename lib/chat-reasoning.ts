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

/**
 * Taglia i loop di ripetizione: se la stessa frase/paragrafo si ripete
 * molte volte di seguito (modelli con ragionamento bloccati), tiene solo
 * le prime occorrenze e tronca il resto. Usato sia in streaming finale
 * sia come rete di sicurezza sul testo completo.
 */
export function truncateRepetitiveLoops(text: string): string {
  if (!text) return text;
  const paragraphs = text.split(/\n{2,}/);
  const seen = new Map<string, number>();
  const kept: string[] = [];
  for (const paragraph of paragraphs) {
    const key = paragraph.trim().toLowerCase().replace(/\s+/g, " ");
    if (key.length >= 12) {
      const count = (seen.get(key) ?? 0) + 1;
      seen.set(key, count);
      if (count > 2) break;
    }
    kept.push(paragraph);
  }
  let result = kept.join("\n\n");
  // Loop di frasi corte sulla stessa riga (es. "ciao ciao ciao ...").
  const lines = result.split("\n");
  const lineSeen = new Map<string, number>();
  const keptLines: string[] = [];
  for (const line of lines) {
    const key = line.trim().toLowerCase().replace(/\s+/g, " ");
    if (key.length >= 8) {
      const count = (lineSeen.get(key) ?? 0) + 1;
      lineSeen.set(key, count);
      if (count > 3) break;
    }
    keptLines.push(line);
  }
  result = keptLines.join("\n");
  return result.trim() ? result : text;
}

/** True se il blocco ragionamento e' rimasto aperto a lungo senza risposta. */
export function hasUnclosedThinking(text: string): boolean {
  const open = (text.match(/<think/gi) ?? []).length;
  const close = (text.match(/<\/think/gi) ?? []).length;
  return open > close;
}

export interface RecoverableGenerationOutput {
  content: string;
  reasoningContent?: string;
}

/**
 * Risolve il testo finale da mostrare dopo una generazione locale.
 *
 * Se il modello ha prodotto una risposta visibile, quella vince. Se invece
 * ha consumato l'intero budget restando solo nel blocco di ragionamento,
 * il ragionamento diventa la risposta mostrata: e' molto meglio di
 * sostituirlo con "Non e' stata generata una risposta." (bug segnalato
 * con prompt lunghi e vincolanti, anche ripetendo Rigenera).
 */
export function resolveVisibleGenerationText(
  output: RecoverableGenerationOutput,
  streamedContent = "",
  streamedReasoning = "",
): string {
  const visible = output.content.trim() || streamedContent.trim();
  if (visible) return truncateRepetitiveLoops(visible);
  const reasoning =
    output.reasoningContent?.trim() || streamedReasoning.trim();
  return reasoning ? truncateRepetitiveLoops(reasoning) : "";
}

/** True quando il primo giro ha prodotto solo ragionamento, senza risposta. */
export function needsThinkingDisabledRetry(
  output: RecoverableGenerationOutput,
  streamedContent = "",
  streamedReasoning = "",
): boolean {
  const visible = output.content.trim() || streamedContent.trim();
  if (visible) return false;
  const reasoning =
    output.reasoningContent?.trim() || streamedReasoning.trim();
  return reasoning.length > 0;
}
