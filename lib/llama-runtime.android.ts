import {
  addNativeLogListener,
  initLlama,
  toggleNativeLog,
} from "llama.rn";
import { getLocalModelOption, type LocalModelId } from "./model-catalog";
import {
  getVerifiedLocalModelUri,
  LocalModelNotInstalledError,
} from "./model-download";

import type {
  GenerationParameters,
  InitializationProgress,
  LocalModelSession,
  PromptMessage,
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

const STOP_TOKENS = [
  "<|eot_id|>",
  "<|end_of_text|>",
  "<|end|>",
  "<|im_end|>",
  "<|fim_suffix|>",
  "</s>",
];

function formatPlainTextPrompt(messages: PromptMessage[]): string {
  const turns = messages.map((message) => {
    const speaker =
      message.role === "system"
        ? "Istruzioni"
        : message.role === "user"
          ? "Utente"
          : "Assistente";
    return `${speaker}: ${message.content}`;
  });
  return `${turns.join("\n\n")}\n\nAssistente:`;
}

export function isNativeInferenceAvailable(): boolean {
  return true;
}

async function getLocalModelUri(modelId: LocalModelId): Promise<string> {
  const modelUri = await getVerifiedLocalModelUri(modelId);
  if (!modelUri) throw new LocalModelNotInstalledError(modelId);
  return modelUri;
}

export async function loadLocalModel(
  modelId: LocalModelId,
  contextSize: number,
  onProgress?: InitializationProgress,
): Promise<LocalModelSession> {
  const modelUri = await getLocalModelUri(modelId);
  let nativeDiagnostics = "";
  const nativeLogListener = addNativeLogListener((level, text) => {
    if (level !== "error" && level !== "warn") return;
    nativeDiagnostics = `${nativeDiagnostics}${text}`.slice(-2400);
  });

  let context;
  try {
    await toggleNativeLog(true);
    context = await initLlama(
      {
        model: modelUri,
        n_ctx: contextSize,
        n_batch: 256,
        n_parallel: 1,
        n_gpu_layers: 0,
        use_mmap: true,
        use_mlock: false,
      },
      onProgress,
    );
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    const detail = nativeDiagnostics.trim();
    throw new Error(
      detail ? `${reason}\n\nDettaglio llama.cpp: ${detail}` : reason,
    );
  } finally {
    nativeLogListener.remove();
    await toggleNativeLog(false).catch(() => undefined);
  }

  return {
    tokenize: async (text) => (await context.tokenize(text)).tokens,
    detokenize: (tokens) => context.detokenize(tokens),
    complete: async (messages, parameters, onToken) => {
      const completionInput =
        modelId === "orionort-lite"
          ? { prompt: formatPlainTextPrompt(messages) }
          : {
              messages: messages as Array<{ role: string; content: string }>,
            };
      const result = await context.completion(
        {
          ...completionInput,
          n_predict: parameters.maxTokens,
          temperature: parameters.temperature,
          top_p: parameters.topP,
          stop:
            modelId === "orionort-lite"
              ? [...STOP_TOKENS, "\n\nUtente:"]
              : STOP_TOKENS,
        },
        (data) => {
          if (data.token) onToken(data.token);
        },
      );
      return result.text ?? "";
    },
    stop: () => context.stopCompletion(),
    release: () => context.release(),
  };
}
