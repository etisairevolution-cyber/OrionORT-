import type { ChatMessage } from "./llama-runtime";

export const NEW_CHAT_TITLE = "Nuova chat";

export interface ChatConversation {
  id: string;
  title: string;
  updatedAt: number;
  messages: ChatMessage[];
  /** Sintesi privata usata solo per ricostruire il contesto del modello. */
  summary?: string;
  /** Numero di messaggi iniziali già inclusi in summary. I messaggi originali restano archiviati. */
  summarizedMessageCount: number;
}

export interface ChatHistoryState {
  version: 2;
  activeConversationId: string;
  conversations: ChatConversation[];
}

function createId(now: number): string {
  return `chat-${now}-${Math.random().toString(36).slice(2, 8)}`;
}

export function createNewConversation(now = Date.now()): ChatConversation {
  return {
    id: createId(now),
    title: NEW_CHAT_TITLE,
    updatedAt: now,
    messages: [],
    summarizedMessageCount: 0,
  };
}

export function titleFromMessages(messages: ChatMessage[]): string {
  const firstUserMessage = messages.find(
    (message) => message.role === "user" && message.content.trim().length > 0,
  );
  if (!firstUserMessage) return NEW_CHAT_TITLE;

  const oneLine = firstUserMessage.content.replace(/\s+/g, " ").trim();
  return oneLine.length > 42 ? `${oneLine.slice(0, 41).trimEnd()}…` : oneLine;
}

function parseMessages(value: unknown): ChatMessage[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (item): item is ChatMessage =>
      !!item &&
      typeof item === "object" &&
      ((item as ChatMessage).role === "user" ||
        (item as ChatMessage).role === "assistant") &&
      typeof (item as ChatMessage).content === "string" &&
      typeof (item as ChatMessage).id === "string",
  );
}

function parseConversation(value: unknown): ChatConversation | null {
  if (!value || typeof value !== "object") return null;
  const candidate = value as Partial<ChatConversation>;
  if (
    typeof candidate.id !== "string" ||
    typeof candidate.title !== "string" ||
    !Number.isFinite(candidate.updatedAt)
  ) {
    return null;
  }

  const messages = parseMessages(candidate.messages);
  const summarizedMessageCount = Number.isFinite(
    candidate.summarizedMessageCount,
  )
    ? Math.max(
        0,
        Math.min(
          messages.length,
          Math.floor(candidate.summarizedMessageCount as number),
        ),
      )
    : 0;

  return {
    id: candidate.id,
    title: candidate.title || titleFromMessages(messages),
    updatedAt: candidate.updatedAt as number,
    messages,
    summary:
      typeof candidate.summary === "string" ? candidate.summary : undefined,
    summarizedMessageCount,
  };
}

function parseJson(raw: string | null): unknown {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
}

export function restoreChatHistory(
  savedStateJson: string | null,
  legacyMessagesJson: string | null,
  now = Date.now(),
): ChatHistoryState {
  const saved = parseJson(savedStateJson);
  if (
    saved &&
    typeof saved === "object" &&
    Array.isArray((saved as ChatHistoryState).conversations)
  ) {
    const stored = saved as Partial<ChatHistoryState>;
    const conversations = (stored.conversations ?? [])
      .map(parseConversation)
      .filter(
        (conversation): conversation is ChatConversation =>
          conversation !== null,
      );

    if (conversations.length > 0) {
      const requestedActiveId = stored.activeConversationId;
      const activeConversationId = conversations.some(
        (conversation) => conversation.id === requestedActiveId,
      )
        ? (requestedActiveId as string)
        : [...conversations].sort(
            (left, right) => right.updatedAt - left.updatedAt,
          )[0].id;
      return { version: 2, activeConversationId, conversations };
    }
  }

  const legacyMessages = parseMessages(parseJson(legacyMessagesJson));
  if (legacyMessages.length > 0) {
    const legacyConversation: ChatConversation = {
      id: `chat-migrated-${now}`,
      title: titleFromMessages(legacyMessages),
      updatedAt: now,
      messages: legacyMessages,
      summarizedMessageCount: 0,
    };
    return {
      version: 2,
      activeConversationId: legacyConversation.id,
      conversations: [legacyConversation],
    };
  }

  const newConversation = createNewConversation(now);
  return {
    version: 2,
    activeConversationId: newConversation.id,
    conversations: [newConversation],
  };
}

/**
 * Serializzazione compatta stile WhatsApp per lo spazio su disco:
 * chiavi corte, campi vuoti omessi, messaggi come tuple
 * [id, ruolo(0/1), contenuto, eventuale reasoning]. Il formato in memoria
 * resta invariato; cambia solo come viene salvato in AsyncStorage.
 * `restoreChatHistory` continua ad accettare anche il vecchio formato.
 */
export interface CompactChatHistoryState {
  v: 1;
  a: string;
  c: {
    i: string;
    t: string;
    u: number;
    m: [string, 0 | 1, string, string?][];
    s?: string;
    n?: number;
  }[];
}

export function serializeChatHistoryCompact(state: ChatHistoryState): string {
  const compact: CompactChatHistoryState = {
    v: 1,
    a: state.activeConversationId,
    c: state.conversations.map((conversation) => ({
      i: conversation.id,
      t: conversation.title,
      u: conversation.updatedAt,
      m: conversation.messages.map((message) =>
        message.reasoningContent
          ? [message.id, message.role === "user" ? 0 : 1, message.content, message.reasoningContent]
          : [message.id, message.role === "user" ? 0 : 1, message.content],
      ),
      ...(conversation.summary ? { s: conversation.summary } : {}),
      ...(conversation.summarizedMessageCount > 0
        ? { n: conversation.summarizedMessageCount }
        : {}),
    })),
  };
  return JSON.stringify(compact);
}

export function deserializeChatHistoryCompact(raw: string | null): ChatHistoryState | null {
  if (!raw) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== "object") return null;
  const record = parsed as Partial<CompactChatHistoryState>;
  if (record.v !== 1 || !Array.isArray(record.c)) return null;
  const conversations: ChatConversation[] = record.c.map((item) => ({
    id: item.i,
    title: item.t,
    updatedAt: item.u,
    messages: (item.m ?? []).map(([id, role, content, reasoningContent]) => ({
      id,
      role: role === 0 ? ("user" as const) : ("assistant" as const),
      content,
      ...(reasoningContent ? { reasoningContent } : {}),
    })),
    summary: item.s,
    summarizedMessageCount: item.n ?? 0,
  }));
  const activeConversationId =
    conversations.find((conversation) => conversation.id === record.a)?.id ??
    conversations[0]?.id ??
    "";
  if (!activeConversationId) return null;
  return { version: 2, activeConversationId, conversations };
}
