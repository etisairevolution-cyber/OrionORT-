import type {
  InitializationProgress,
  LocalModelId,
  LocalModelSession,
} from "./llama-runtime";

export type {
  ChatMessage,
  ChatRole,
  GenerationParameters,
  InitializationProgress,
  LocalModelId,
  LocalModelSession,
  PromptMessage,
} from "./llama-runtime";

export function isNativeInferenceAvailable(): boolean {
  return false;
}

export async function loadLocalModel(
  _modelId: LocalModelId,
  _contextSize: number,
  _onProgress?: InitializationProgress,
): Promise<LocalModelSession> {
  throw new Error(
    "L’inferenza locale richiede l’APK Android: l’anteprima Web non carica il modello GGUF.",
  );
}
