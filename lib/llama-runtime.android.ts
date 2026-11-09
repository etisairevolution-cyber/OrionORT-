import { File, Paths } from "expo-file-system";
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
const MODEL_BYTES = 807690656;

const STOP_TOKENS = ["<|eot_id|>", "<|end_of_text|>", "<|end|>", "</s>"];

export function isNativeInferenceAvailable(): boolean {
  return true;
}

function getFileSize(file: File): number | null {
  try {
    if (!file.exists) return null;
    return file.info().size ?? null;
  } catch {
    return null;
  }
}

function removePartialModel(file: File): void {
  try {
    if (file.exists) file.delete();
  } catch {
    // Best-effort cleanup; the next launch will retry the verified asset copy.
  }
}

async function getLocalModelUri(): Promise<string> {
  const localModel = new File(Paths.document, MODEL_FILENAME);
  if (getFileSize(localModel) === MODEL_BYTES) {
    return localModel.uri;
  }

  const bundledModel = new File(Paths.bundle, MODEL_ASSET_PATH);
  if (!bundledModel.exists) {
    throw new Error(
      `Il modello incluso nell’APK non è disponibile negli asset (${MODEL_ASSET_PATH}).`,
    );
  }

  try {
    await bundledModel.copy(localModel, { overwrite: true });
  } catch (error) {
    removePartialModel(localModel);
    const detail = error instanceof Error ? error.message : String(error);
    throw new Error(
      `Non riesco a copiare il modello incluso nella memoria privata dell’app. Verifica di avere almeno 1 GB libero. ${detail}`,
    );
  }

  const copiedBytes = getFileSize(localModel);
  if (copiedBytes !== MODEL_BYTES) {
    removePartialModel(localModel);
    throw new Error(
      `La copia locale del modello è incompleta (${copiedBytes ?? 0} byte invece di ${MODEL_BYTES}).`,
    );
  }

  return localModel.uri;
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
