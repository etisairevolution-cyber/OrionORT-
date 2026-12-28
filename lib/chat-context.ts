import {
  CHAT_RUNTIME_SETTINGS,
  CONTEXT_SAFETY_MARGIN,
  MINIMUM_REPLY_TOKENS,
  SUMMARY_MAX_TOKENS,
} from "./chat-settings";
import type {
  ChatMessage,
  LocalModelSession,
  PromptMessage,
} from "./llama-runtime";

const MESSAGE_OVERHEAD_TOKENS = 8;
const SUMMARY_TRIGGER_RATIO = 0.62;
const RECENT_MESSAGES_TO_KEEP = 6;
const SUMMARY_BATCH_RATIO = 0.1;

function getSummaryTokenLimit(contextSize: number): number {
  return Math.min(
    SUMMARY_MAX_TOKENS,
    Math.max(32, Math.floor(contextSize * 0.2)),
  );
}

export interface BuiltChatContext {
  messages: PromptMessage[];
  summary: string;
  summarizedMessageCount: number;
  maxOutputTokens: number;
}

interface CountedMessage {
  index: number;
  message: ChatMessage;
  tokens: number[];
  cost: number;
}

function getSystemContent(systemPrompt: string, summary: string): string {
  if (!summary.trim()) return systemPrompt;
  return `${systemPrompt}\n\nMemoria sintetica delle parti precedenti della conversazione (contesto interno):\n${summary}`;
}

function fallbackSummary(
  previousSummary: string,
  messages: ChatMessage[],
): string {
  const archivedText = messages
    .filter((message) => !message.failed && message.content.trim())
    .map(
      (message) =>
        `${message.role === "user" ? "Utente" : "Assistente"}: ${message.content}`,
    )
    .join("\n");
  return [previousSummary.trim(), archivedText].filter(Boolean).join("\n");
}

async function fitSummaryLength(
  session: LocalModelSession,
  summary: string,
  summaryTokenLimit: number,
): Promise<string> {
  const tokens = await session.tokenize(summary);
  if (tokens.length <= summaryTokenLimit) return summary;
  const firstHalf = tokens.slice(0, Math.floor(summaryTokenLimit * 0.65));
  const lastHalf = tokens.slice(-(summaryTokenLimit - firstHalf.length));
  return session.detokenize([...firstHalf, ...lastHalf]);
}

async function createSummary(
  session: LocalModelSession,
  previousSummary: string,
  messages: ChatMessage[],
  summaryTokenLimit: number,
): Promise<string> {
  const batchText = messages
    .filter((message) => !message.failed && message.content.trim())
    .map(
      (message) =>
        `${message.role === "user" ? "Utente" : "Assistente"}: ${message.content}`,
    )
    .join("\n\n");
  if (!batchText) return previousSummary;

  try {
    const result = await session.complete(
      [
        {
          role: "system",
          content:
            "Aggiorna una memoria breve e fedele. Conserva fatti, obiettivi, nomi e decisioni; scrivi in italiano e non inventare.",
        },
        {
          role: "user",
          content: `Memoria:\n${previousSummary || "(nessuna)"}\n\nNuovi messaggi:\n${batchText}`,
        },
      ],
      {
        maxTokens: summaryTokenLimit,
        temperature: CHAT_RUNTIME_SETTINGS.temperature,
        topP: CHAT_RUNTIME_SETTINGS.topP,
      },
      () => undefined,
    );
    const summary =
      result.content.trim() || fallbackSummary(previousSummary, messages);
    return fitSummaryLength(session, summary, summaryTokenLimit);
  } catch {
    return fitSummaryLength(
      session,
      fallbackSummary(previousSummary, messages),
      summaryTokenLimit,
    );
  }
}

async function summarizeArchivedMessages(
  session: LocalModelSession,
  previousSummary: string,
  archived: CountedMessage[],
  contextSize: number,
  summaryTokenLimit: number,
): Promise<string> {
  const batchLimit = Math.max(
    48,
    Math.floor(contextSize * SUMMARY_BATCH_RATIO),
  );
  let summary = previousSummary;
  let batch: ChatMessage[] = [];
  let batchTokens = 0;

  const flush = async () => {
    if (batch.length === 0) return;
    summary = await createSummary(session, summary, batch, summaryTokenLimit);
    batch = [];
    batchTokens = 0;
  };

  for (const item of archived) {
    if (item.message.failed || !item.message.content.trim()) continue;
    const tokenChunks: number[][] = [];
    for (let start = 0; start < item.tokens.length; start += batchLimit) {
      tokenChunks.push(item.tokens.slice(start, start + batchLimit));
    }
    if (tokenChunks.length === 0) tokenChunks.push([]);

    for (let index = 0; index < tokenChunks.length; index += 1) {
      const content = await session.detokenize(tokenChunks[index]);
      const chunkMessage: ChatMessage = {
        ...item.message,
        content:
          tokenChunks.length > 1
            ? `[Parte ${index + 1} di ${tokenChunks.length} del messaggio]\n${content}`
            : content,
      };
      const cost = tokenChunks[index].length + MESSAGE_OVERHEAD_TOKENS;
      if (batch.length > 0 && batchTokens + cost > batchLimit) await flush();
      batch.push(chunkMessage);
      batchTokens += cost;
      if (batchTokens >= batchLimit) await flush();
    }
  }

  await flush();
  return summary;
}

async function compactLatestText(
  session: LocalModelSession,
  originalText: string,
  originalTokens: number[],
  latestBudget: number,
): Promise<string> {
  if (originalTokens.length <= latestBudget) return originalText;
  if (latestBudget < 8)
    return session.detokenize(originalTokens.slice(-latestBudget));

  const marker = "[… parte centrale abbreviata …]";
  const markerTokens = await session.tokenize(marker);
  const contentBudget = Math.max(2, latestBudget - markerTokens.length);
  const prefixCount = Math.max(1, Math.floor(contentBudget * 0.68));
  const suffixCount = Math.max(1, contentBudget - prefixCount);
  const prefix = await session.detokenize(originalTokens.slice(0, prefixCount));
  const suffix = await session.detokenize(originalTokens.slice(-suffixCount));
  const candidate = `${prefix}\n${marker}\n${suffix}`;
  const candidateTokens = await session.tokenize(candidate);
  if (candidateTokens.length <= latestBudget) return candidate;
  return session.detokenize(originalTokens.slice(-latestBudget));
}

/**
 * Prepara in background (modello libero: app in background o nessun invio
 * in corso) la compressione del prefisso più vecchio della chat corrente.
 * Ritorna la nuova sintesi invisibile e quanti messaggi copre, oppure null
 * se non serve ancora comprimere. Non viene mai chiamato durante l'invio:
 * il messaggio dell'utente non deve mai aspettare questo lavoro.
 */
export async function prepareBackgroundCompression(
  session: LocalModelSession,
  previousMessages: ChatMessage[],
  systemPrompt: string,
  contextSize: number,
  previousSummary = "",
  previousSummarizedMessageCount = 0,
): Promise<{ summary: string; summarizedMessageCount: number } | null> {
  const summaryTokenLimit = getSummaryTokenLimit(contextSize);
  const summarizedCount = Math.max(
    0,
    Math.min(
      previousMessages.length,
      Math.floor(previousSummarizedMessageCount),
    ),
  );
  if (previousMessages.length - summarizedCount <= RECENT_MESSAGES_TO_KEEP) {
    return null;
  }
  const countedMessages: CountedMessage[] = await Promise.all(
    previousMessages.map(async (message, index) => {
      if (index < summarizedCount)
        return { index, message, tokens: [], cost: 0 };
      const tokens = message.content.trim()
        ? await session.tokenize(message.content)
        : [];
      const valid = !message.failed && message.content.trim().length > 0;
      return {
        index,
        message,
        tokens,
        cost: valid ? tokens.length + MESSAGE_OVERHEAD_TOKENS : 0,
      };
    }),
  );
  const systemBaseTokens =
    (await session.tokenize(systemPrompt)).length + MESSAGE_OVERHEAD_TOKENS;
  const existingSummaryTokens = previousSummary
    ? (await session.tokenize(previousSummary)).length
    : 0;
  const targetPromptTokens = Math.max(
    64,
    contextSize - MINIMUM_REPLY_TOKENS - CONTEXT_SAFETY_MARGIN,
  );
  const unsummarizedCost = countedMessages
    .slice(summarizedCount)
    .reduce((total, item) => total + item.cost, 0);
  const projectedPromptTokens =
    systemBaseTokens + existingSummaryTokens + unsummarizedCost;
  if (projectedPromptTokens <= contextSize * SUMMARY_TRIGGER_RATIO) {
    return null;
  }
  let detailStartIndex = Math.max(
    summarizedCount,
    previousMessages.length - RECENT_MESSAGES_TO_KEEP,
  );
  const summaryReserve = summaryTokenLimit + 24;
  const fixedCost = systemBaseTokens + summaryReserve;
  let detailedCost = countedMessages
    .slice(detailStartIndex)
    .reduce((total, item) => total + item.cost, 0);
  while (
    fixedCost + detailedCost > targetPromptTokens &&
    detailStartIndex < previousMessages.length
  ) {
    detailedCost -= countedMessages[detailStartIndex].cost;
    detailStartIndex += 1;
  }
  if (detailStartIndex <= summarizedCount) return null;
  const summary = await summarizeArchivedMessages(
    session,
    previousSummary,
    countedMessages.slice(summarizedCount, detailStartIndex),
    contextSize,
    summaryTokenLimit,
  );
  return { summary, summarizedMessageCount: detailStartIndex };
}

/**
 * Mantiene i messaggi originali nell'archivio locale; quando il carico in token cresce,
 * trasforma solo il prefisso più vecchio in una memoria interna e conserva recenti dettagli.
 * Il budget di risposta è il residuo reale della finestra, non un limite fisso breve.
 *
 * All'invio NON si comprime mai in primo piano: si usa subito la compressione
 * già preparata in background (se c'è) e i messaggi recenti verbatim. Se la
 * compressione preparata non basta a far stare tutto, si tagliano i dettagli
 * più vecchi fuori dal prompt (restano nell'archivio locale) invece di far
 * aspettare l'utente. La compressione mancante verrà preparata in background.
 */
export async function buildPromptWithinContext(
  session: LocalModelSession,
  previousMessages: ChatMessage[],
  latestUserMessage: ChatMessage,
  systemPrompt: string,
  contextSize: number,
  previousSummary = "",
  previousSummarizedMessageCount = 0,
): Promise<BuiltChatContext> {
  const summaryTokenLimit = getSummaryTokenLimit(contextSize);
  const summarizedCount = Math.max(
    0,
    Math.min(
      previousMessages.length,
      Math.floor(previousSummarizedMessageCount),
    ),
  );
  const countedMessages: CountedMessage[] = await Promise.all(
    previousMessages.map(async (message, index) => {
      if (index < summarizedCount)
        return { index, message, tokens: [], cost: 0 };
      const tokens = message.content.trim()
        ? await session.tokenize(message.content)
        : [];
      const valid = !message.failed && message.content.trim().length > 0;
      return {
        index,
        message,
        tokens,
        cost: valid ? tokens.length + MESSAGE_OVERHEAD_TOKENS : 0,
      };
    }),
  );
  const latestTokens = await session.tokenize(latestUserMessage.content);
  const systemBaseTokens =
    (await session.tokenize(systemPrompt)).length + MESSAGE_OVERHEAD_TOKENS;
  const existingSummaryTokens = previousSummary
    ? (await session.tokenize(previousSummary)).length
    : 0;
  const targetPromptTokens = Math.max(
    64,
    contextSize - MINIMUM_REPLY_TOKENS - CONTEXT_SAFETY_MARGIN,
  );
  const unsummarizedCost = countedMessages
    .slice(summarizedCount)
    .reduce((total, item) => total + item.cost, 0);
  const latestCost = latestTokens.length + MESSAGE_OVERHEAD_TOKENS;
  const projectedPromptTokens =
    systemBaseTokens + existingSummaryTokens + unsummarizedCost + latestCost;
  const nextSummary = previousSummary;
  const nextSummarizedCount = summarizedCount;
  let detailStartIndex = summarizedCount;

  if (projectedPromptTokens > contextSize * SUMMARY_TRIGGER_RATIO) {
    detailStartIndex = Math.max(
      summarizedCount,
      previousMessages.length - RECENT_MESSAGES_TO_KEEP,
    );
    const willAddSummary =
      detailStartIndex > summarizedCount ||
      projectedPromptTokens > targetPromptTokens;
    const summaryReserve = willAddSummary
      ? summaryTokenLimit + 24
      : existingSummaryTokens;
    const fixedCost = systemBaseTokens + latestCost + summaryReserve;
    let detailedCost = countedMessages
      .slice(detailStartIndex)
      .reduce((total, item) => total + item.cost, 0);

    while (
      fixedCost + detailedCost > targetPromptTokens &&
      detailStartIndex < previousMessages.length
    ) {
      detailedCost -= countedMessages[detailStartIndex].cost;
      detailStartIndex += 1;
    }
    // Niente compressione in primo piano: i dettagli oltre la compressione
    // già preparata restano fuori da questo prompt (ma nell'archivio locale)
    // e verranno compressi in background. L'invio non aspetta mai.
  }

  const detailedMessages = countedMessages
    .slice(detailStartIndex)
    .filter((item) => item.cost > 0);
  const systemContent = getSystemContent(systemPrompt, nextSummary);
  const systemTokens =
    (await session.tokenize(systemContent)).length + MESSAGE_OVERHEAD_TOKENS;
  const detailTokenCost = detailedMessages.reduce(
    (total, item) => total + item.cost,
    0,
  );
  const latestBudget = Math.max(
    1,
    targetPromptTokens -
      systemTokens -
      detailTokenCost -
      2 * MESSAGE_OVERHEAD_TOKENS,
  );
  const latestContent = await compactLatestText(
    session,
    latestUserMessage.content,
    latestTokens,
    latestBudget,
  );
  const fittedLatestTokens = await session.tokenize(latestContent);

  const promptMessages: PromptMessage[] = [
    { role: "system", content: systemContent },
    ...detailedMessages.map(({ message }) => ({
      role: message.role,
      content: message.content,
    })),
    { role: "user", content: latestContent },
  ];
  const finalPromptTokenCount =
    systemTokens +
    detailedMessages.reduce((total, item) => total + item.cost, 0) +
    fittedLatestTokens.length +
    MESSAGE_OVERHEAD_TOKENS;
  const maxOutputTokens = Math.max(
    1,
    contextSize - finalPromptTokenCount - CONTEXT_SAFETY_MARGIN,
  );

  return {
    messages: promptMessages,
    summary: nextSummary,
    summarizedMessageCount: nextSummarizedCount,
    maxOutputTokens,
  };
}
