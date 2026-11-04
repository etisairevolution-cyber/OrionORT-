import type { ChatMessage, LocalModelSession, PromptMessage } from "./llama-runtime";

const MESSAGE_OVERHEAD_TOKENS = 8;
const CONTEXT_SAFETY_MARGIN = 96;

/** Build a newest-first sliding prompt that reserves room for the system prompt and answer. */
export async function buildPromptWithinContext(
  session: LocalModelSession,
  previousMessages: ChatMessage[],
  latestUserMessage: ChatMessage,
  systemPrompt: string,
  contextSize: number,
  maxOutputTokens: number,
): Promise<PromptMessage[]> {
  const promptBudget = Math.max(
    32,
    contextSize - maxOutputTokens - CONTEXT_SAFETY_MARGIN,
  );
  const systemTokenCount = (await session.tokenize(systemPrompt)).length;
  let usedTokens = systemTokenCount + MESSAGE_OVERHEAD_TOKENS;

  const latestTokens = await session.tokenize(latestUserMessage.content);
  const latestBudget = Math.max(
    1,
    promptBudget - usedTokens - MESSAGE_OVERHEAD_TOKENS - 16,
  );
  let latestContent = latestUserMessage.content;
  if (latestTokens.length > latestBudget) {
    const tail = await session.detokenize(latestTokens.slice(-latestBudget));
    latestContent = `[Inizio abbreviato per rientrare nel contesto]\n${tail}`;
    usedTokens = promptBudget;
  } else {
    usedTokens += latestTokens.length + MESSAGE_OVERHEAD_TOKENS;
  }

  const history: PromptMessage[] = [
    { role: "user", content: latestContent },
  ];

  for (let index = previousMessages.length - 1; index >= 0; index -= 1) {
    const message = previousMessages[index];
    if (message.failed || !message.content.trim()) continue;

    const messageTokens = (await session.tokenize(message.content)).length;
    const total = messageTokens + MESSAGE_OVERHEAD_TOKENS;
    if (usedTokens + total > promptBudget) break;

    history.unshift({ role: message.role, content: message.content });
    usedTokens += total;
  }

  return [{ role: "system", content: systemPrompt }, ...history];
}
