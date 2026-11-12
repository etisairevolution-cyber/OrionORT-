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
