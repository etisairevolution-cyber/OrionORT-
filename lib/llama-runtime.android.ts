import { File, Paths } from "expo-file-system";
import {
  addNativeLogListener,
  initLlama,
  toggleNativeLog,
} from "llama.rn";
import { getLocalModelOption, type LocalModelId } from "./model-catalog";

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

const STOP_TOKENS = ["<|eot_id|>", "<|end_of_text|>", "<|end|>", "</s>"];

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

async function getLocalModelUri(modelId: LocalModelId): Promise<string> {
  const model = getLocalModelOption(modelId);
  const localModel = new File(Paths.document, model.filename);
  if (getFileSize(localModel) === model.bytes) {
    return localModel.uri;
  }

  const assetPath = `models/${model.filename}`;
  const bundledModel = new File(Paths.bundle, assetPath);
  if (!bundledModel.exists) {
    throw new Error(
      `Il modello selezionato non è disponibile negli asset APK (${assetPath}).`,
    );
  }

  try {
    await bundledModel.copy(localModel, { overwrite: true });
  } catch (error) {
    removePartialModel(localModel);
    const detail = error instanceof Error ? error.message : String(error);
    throw new Error(
      `Non riesco a copiare ${model.label} nella memoria privata dell’app. Verifica di avere spazio libero sufficiente. ${detail}`,
    );
  }

  const copiedBytes = getFileSize(localModel);
  if (copiedBytes !== model.bytes) {
    removePartialModel(localModel);
    throw new Error(
      `La copia locale di ${model.label} è incompleta (${copiedBytes ?? 0} byte invece di ${model.bytes}).`,
    );
  }

  return localModel.uri;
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
