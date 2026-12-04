export type LocalModelId = "llama" | "orionort-lite";

export interface LocalModelOption {
  id: LocalModelId;
  label: string;
  detail: string;
  filename: string;
  bytes: number;
  contextSize: number;
}

export const MODEL_SELECTION_STORAGE_KEY = "orionort.model-selection.v1";
export const DEFAULT_LOCAL_MODEL_ID: LocalModelId = "llama";

export const LOCAL_MODELS: readonly LocalModelOption[] = [
  {
    id: "llama",
    label: "Llama 3.2 1B Instruct",
    detail: "Modello Llama incluso nell’app",
    filename: "llama-3.2-1b-instruct-q4_k_m.gguf",
    bytes: 807690656,
    contextSize: 4096,
  },
  {
    id: "orionort-lite",
    label: "ORIONORT-lite · 30M",
    detail: "Prototipo sperimentale italiano · 29,99M parametri",
    filename: "orionort-lite.gguf",
    bytes: 119993760,
    contextSize: 512,
  },
];

export function restoreLocalModelId(value: string | null): LocalModelId {
  return value === "orionort-lite" ? "orionort-lite" : DEFAULT_LOCAL_MODEL_ID;
}

export function getLocalModelOption(modelId: LocalModelId): LocalModelOption {
  return LOCAL_MODELS.find((model) => model.id === modelId) ?? LOCAL_MODELS[0];
}
