export interface ChatSettings {
  contextSize: 1024 | 2048 | 4096;
  temperature: number;
  topP: number;
  maxTokens: 128 | 256 | 512;
}

export const DEFAULT_CHAT_SETTINGS: ChatSettings = {
  contextSize: 2048,
  temperature: 0.7,
  topP: 0.9,
  maxTokens: 256,
};

const CONTEXT_CHOICES: ChatSettings["contextSize"][] = [1024, 2048, 4096];
const OUTPUT_CHOICES: ChatSettings["maxTokens"][] = [128, 256, 512];

export function normalizeChatSettings(value: unknown): ChatSettings {
  if (!value || typeof value !== "object") return DEFAULT_CHAT_SETTINGS;
  const candidate = value as Partial<Record<keyof ChatSettings, unknown>>;
  const contextSize = Number(candidate.contextSize);
  const maxTokens = Number(candidate.maxTokens);
  const temperature = Number(candidate.temperature);
  const topP = Number(candidate.topP);

  return {
    contextSize: CONTEXT_CHOICES.includes(contextSize as ChatSettings["contextSize"])
      ? (contextSize as ChatSettings["contextSize"])
      : DEFAULT_CHAT_SETTINGS.contextSize,
    maxTokens: OUTPUT_CHOICES.includes(maxTokens as ChatSettings["maxTokens"])
      ? (maxTokens as ChatSettings["maxTokens"])
      : DEFAULT_CHAT_SETTINGS.maxTokens,
    temperature: Number.isFinite(temperature)
      ? Math.max(0, Math.min(2, temperature))
      : DEFAULT_CHAT_SETTINGS.temperature,
    topP: Number.isFinite(topP) ? Math.max(0.1, Math.min(1, topP)) : DEFAULT_CHAT_SETTINGS.topP,
  };
}
