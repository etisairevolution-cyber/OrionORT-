import { copyFileAssets, DocumentDirectoryPath, stat } from "@dr.pogodin/react-native-fs";
import { initLlama } from "llama.rn";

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
  LocalModelSession,
  PromptMessage,
} from "./llama-runtime";

const MODEL_FILENAME = "llama-3.2-1b-instruct-q4_k_m.gguf";
const MODEL_ASSET_PATH = `models/${MODEL_FILENAME}`;
const MODEL_LOCAL_PATH = `${DocumentDirectoryPath}/${MODEL_FILENAME}`;
const MODEL_BYTES = 807690656;

const STOP_TOKENS = ["<|eot_id|>", "<|end_of_text|>", "<|end|>", "</s>"];

export function isNativeInferenceAvailable(): boolean {
  return true;
}

async function getLocalModelUri(): Promise<string> {
  try {
    const existing = await stat(MODEL_LOCAL_PATH);
    if (existing.size === MODEL_BYTES) {
      return `file://${MODEL_LOCAL_PATH}`;
    }
  } catch {
    // First launch: copy the model from the APK's native assets.
  }

  try {
    await copyFileAssets(MODEL_ASSET_PATH, MODEL_LOCAL_PATH);
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    throw new Error(
      `Non riesco a copiare il modello incluso nella memoria privata dell’app. Verifica di avere almeno 1 GB libero. ${detail}`,
    );
  }

  const copied = await stat(MODEL_LOCAL_PATH);
  if (copied.size !== MODEL_BYTES) {
    throw new Error(
      `La copia locale del modello è incompleta (${copied.size} byte invece di ${MODEL_BYTES}).`,
    );
  }

  return `file://${MODEL_LOCAL_PATH}`;
}

export async function loadLocalModel(
  contextSize: number,
  onProgress?: InitializationProgress,
): Promise<LocalModelSession> {
  const modelUri = await getLocalModelUri();
  const context = await initLlama(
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

  return {
    tokenize: async (text) => (await context.tokenize(text)).tokens,
    detokenize: (tokens) => context.detokenize(tokens),
    complete: async (messages, parameters, onToken) => {
      const result = await context.completion(
        {
          messages: messages as Array<{ role: string; content: string }>,
          n_predict: parameters.maxTokens,
          temperature: parameters.temperature,
          top_p: parameters.topP,
          stop: STOP_TOKENS,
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
