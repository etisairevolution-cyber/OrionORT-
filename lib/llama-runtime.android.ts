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
import { splitThinkingContent } from "./chat-reasoning";
import { formatApexPrompt } from "./apex-prompt";

import type {
  GenerationParameters,
  InitializationProgress,
  LocalModelOutput,
  LocalModelSession,
  PromptMessage,
} from "./llama-runtime";

export type {
  ChatMessage,
  ChatRole,
  GenerationParameters,
  InitializationProgress,
  LocalModelOutput,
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
      let rawStream = "";
      const usesPlainTextPrompt =
        modelId === "orionort-lite" ||
        modelId === "orionort-lite-v2" ||
        modelId === "orionort-apex";
      const completionInput =
        usesPlainTextPrompt
          ? {
              prompt:
                modelId === "orionort-apex"
                  ? formatApexPrompt(messages)
                  : formatPlainTextPrompt(messages),
            }
          : {
              messages: messages as Array<{ role: string; content: string }>,
            };
      // Un GGUF personale può essere un modello chat normale oppure un
      // reasoning model: non abbiamo metadati affidabili per identificarlo.
      // Forzare enable_thinking sui modelli normali consumava l'output nel
      // riquadro di ragionamento e lasciava "Non è stata generata...".
      // Il thinking viene quindi attivato solo per il modello catalogato come
      // reasoning; gli assistenti personali usano il comportamento nativo.
      const isReasoningModel = modelId === "orionort-nova";
      const result = await context.completion(
        {
          ...completionInput,
          // Mai illimitato in chat: un tetto reale ferma i loop infiniti
          // dei modelli con ragionamento (bug "ciao" che non finisce mai).
          n_predict:
            parameters.maxTokens > 0
              ? parameters.maxTokens
              : 1024,
          temperature: parameters.temperature,
          top_p: parameters.topP,
          top_k: parameters.topK ?? 40,
          min_p: parameters.minP ?? 0.05,
          penalty_last_n: parameters.penaltyLastN ?? 256,
          penalty_repeat: parameters.repeatPenalty ?? 1.12,
          penalty_freq: parameters.frequencyPenalty ?? 0.05,
          penalty_present: parameters.presencePenalty ?? 0.05,
          dry_multiplier: parameters.dryMultiplier ?? 0.8,
          ...(isReasoningModel
            ? parameters.disableThinking
              ? { enable_thinking: false, reasoning_format: "none" as const }
              : { enable_thinking: true, reasoning_format: "auto" as const }
            : {}),
          stop:
            modelId === "orionort-apex"
              ? [...STOP_TOKENS, "[/RISPOSTA]"]
              : usesPlainTextPrompt
              ? [...STOP_TOKENS, "\n\nUtente:"]
              : STOP_TOKENS,
        },
        (data) => {
          if (
            typeof data.content === "string" ||
            typeof data.reasoning_content === "string"
          ) {
            const parsed = splitThinkingContent(data.content ?? "");
            const reasoningContent =
              data.reasoning_content?.trim() || parsed.reasoningContent;
            onToken({
              content: parsed.content,
              reasoningContent,
            });
            return;
          }

          if (data.token) {
            rawStream += data.token;
            onToken(splitThinkingContent(rawStream));
          }
        },
      );
      const hasParsedChatOutput =
        !usesPlainTextPrompt &&
        (typeof result.content === "string" ||
          typeof result.reasoning_content === "string");
      const parsed = splitThinkingContent(
        hasParsedChatOutput ? (result.content ?? "") : (result.text ?? ""),
      );
      const reasoningContent =
        result.reasoning_content?.trim() || parsed.reasoningContent;
      const output: LocalModelOutput = {
        content: parsed.content,
        ...(reasoningContent ? { reasoningContent } : {}),
      };
      return output;
    },
    stop: () => context.stopCompletion(),
    release: () => context.release(),
  };
}
