export type ChatRole = "user" | "assistant";
export type { LocalModelId } from "./model-catalog";

export interface ChatMessage {
  id: string;
  role: ChatRole;
  content: string;
  reasoningContent?: string;
  failed?: boolean;
}

export interface PromptMessage {
  role: "system" | ChatRole;
  content: string;
}

export interface GenerationParameters {
  maxTokens: number;
  temperature: number;
  topP: number;
  topK?: number;
  minP?: number;
  /** Penalita' di ripetizione (llama.cpp: penalty_repeat). */
  repeatPenalty?: number;
  /** Quanti token recenti considerare per la penalita' (penalty_last_n). */
  penaltyLastN?: number;
  presencePenalty?: number;
  frequencyPenalty?: number;
  /** DRY: blocca le ripetizioni di sequenze gia' viste. */
  dryMultiplier?: number;
  /** Se true, i modelli con ragionamento NON devono pensare (niente <think>). */
  disableThinking?: boolean;
}

export interface LocalModelOutput {
  content: string;
  reasoningContent?: string;
}

export interface LocalModelSession {
  tokenize(text: string): Promise<number[]>;
  detokenize(tokens: number[]): Promise<string>;
  complete(
    messages: PromptMessage[],
    parameters: GenerationParameters,
    onToken: (output: LocalModelOutput) => void,
  ): Promise<LocalModelOutput>;
  stop(): Promise<void>;
  release(): Promise<void>;
}

export type InitializationProgress = (progress: number) => void;

export function isNativeInferenceAvailable(): boolean {
  return false;
}

export async function loadLocalModel(
  _modelId: import("./model-catalog").LocalModelId,
  _contextSize: number,
  _onProgress?: InitializationProgress,
): Promise<LocalModelSession> {
  throw new Error(
    "LOCAL_ERROR:localInferenceWeb",
  );
}
