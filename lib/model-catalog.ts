export type LocalModelId = "llama" | "orionort-lite";

export interface LocalModelOption {
  id: LocalModelId;
  label: string;
  detail: string;
  filename: string;
  bytes: number;
  downloadUrl: string;
  sha256: string;
  contextSize: number;
}

export const MODEL_SELECTION_STORAGE_KEY = "orionort.model-selection.v1";
export const DEFAULT_LOCAL_MODEL_ID: LocalModelId = "llama";

export const LOCAL_MODELS: readonly LocalModelOption[] = [
  {
    id: "llama",
    label: "Llama 3.2 1B Instruct",
    detail: "Download separato · disponibile offline dopo l’installazione",
    filename: "llama-3.2-1b-instruct-q4_k_m.gguf",
    bytes: 807690656,
    downloadUrl:
      "https://huggingface.co/hugging-quants/Llama-3.2-1B-Instruct-Q4_K_M-GGUF/resolve/39ba0224812e8139187a155573a27d1004ef716f/llama-3.2-1b-instruct-q4_k_m.gguf",
    sha256: "1d0e9419ec4e12aef73ccf4ffd122703e94c48344a96bc7c5f0f2772c2152ce3",
    contextSize: 4096,
  },
  {
    id: "orionort-lite",
    label: "ORIONORT-lite · 30M",
    detail: "Prototipo sperimentale · download separato · 29,99M parametri",
    filename: "orionort-lite.gguf",
    bytes: 119993760,
    downloadUrl:
      "https://llamachat-8pqom7fb.manus.space/manus-storage/public/orionort-lite-30m-download_6ada95be.gguf",
    sha256: "694bdc0c6ff0d03109c4d153b0e69612cc283a8f9c0cef7af50a9e00bde78684",
    contextSize: 512,
  },
];

export function restoreLocalModelId(value: string | null): LocalModelId {
  return value === "orionort-lite" ? "orionort-lite" : DEFAULT_LOCAL_MODEL_ID;
}

export function getLocalModelOption(modelId: LocalModelId): LocalModelOption {
  return LOCAL_MODELS.find((model) => model.id === modelId) ?? LOCAL_MODELS[0];
}
