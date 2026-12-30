export type LocalModelId =
  | "llama"
  | "personal"
  | "orionort-lite"
  | "orionort-lite-v2"
  | "orionort-nova"
  | "orion-qwen-lua"
  | "orionort-apex";

export interface LocalModelOption {
  id: LocalModelId;
  label: string;
  detail: string;
  detailKey: string;
  labelKey?: string;
  filename: string;
  bytes: number;
  downloadUrl: string;
  sha256: string;
  contextSize: number;
  parameters?: number;
  downloadable?: boolean;
}

export const MODEL_SELECTION_STORAGE_KEY = "orionort.model-selection.v1";
export const DEFAULT_LOCAL_MODEL_ID: LocalModelId = "llama";

export const LOCAL_MODELS: readonly LocalModelOption[] = [
  {
    id: "llama",
    label: "Llama 3.2 1B Instruct",
    detail: "Download separato · disponibile offline dopo l’installazione",
    detailKey: "modelDetail.llama",
    filename: "llama-3.2-1b-instruct-q4_k_m.gguf",
    bytes: 807690656,
    downloadUrl:
      "https://huggingface.co/hugging-quants/Llama-3.2-1B-Instruct-Q4_K_M-GGUF/resolve/39ba0224812e8139187a155573a27d1004ef716f/llama-3.2-1b-instruct-q4_k_m.gguf",
    sha256: "1d0e9419ec4e12aef73ccf4ffd122703e94c48344a96bc7c5f0f2772c2152ce3",
    contextSize: 8192,
  },
  {
    id: "orionort-lite",
    label: "ORIONORT-lite · 30M",
    detail: "Prototipo sperimentale · download separato · 29,99M parametri",
    detailKey: "modelDetail.orionort-lite",
    filename: "orionort-lite.gguf",
    bytes: 119993760,
    downloadUrl:
      "https://llamachat-8pqom7fb.manus.space/manus-storage/public/orionort-lite-30m-download_6ada95be.gguf",
    sha256: "694bdc0c6ff0d03109c4d153b0e69612cc283a8f9c0cef7af50a9e00bde78684",
    contextSize: 512,
    parameters: 29994281,
    downloadable: false,
  },
  {
    id: "orionort-lite-v2",
    label: "ORIONORT-lite v2 · 97M",
    detail:
      "GPT-2 · GGUF F16 · 97.737.216 parametri · contesto 512 · download separato",
    detailKey: "modelDetail.orionort-lite-v2",
    filename: "orionort-lite-v2.gguf",
    bytes: 197063008,
    downloadUrl:
      "https://files.manuscdn.com/user_upload_by_module/session_file/310519663973100343/sBaFidtouANrPrwb",
    sha256: "1ee5aa8f9938e6bd33b7c2f92d7e0af5ecfd671ea310d8eb6905e30f175e57ac",
    contextSize: 512,
    parameters: 97737216,
    downloadable: false,
  },
  {
    id: "orionort-nova",
    label: "Qwen3-4B-Instruct-2507 · 4B",
    detail:
      "Q4_K_M · 4.022.468.096 parametri · Apache 2.0 · contesto app 8192 token · download separato",
    detailKey: "modelDetail.orionort-nova",
    filename: "orionort-nova-4b.gguf",
    bytes: 2497280736,
    downloadUrl:
      "https://files.manuscdn.com/user_upload_by_module/session_file/310519663973100343/CJRuVysoHRaAVuxr",
    sha256: "2fde00ce69dd4899c70d020845e2638353015bba0fdf161b3eb965f2bca4464e",
    contextSize: 8192,
    parameters: 4022468096,
  },
  {
    id: "orion-qwen-lua",
    label: "Orion-Qwen2.5-1.5B-Lua-IT · Q8_0",
    detail:
      "GGUF Q8_0 · 1.646.579.360 byte · contesto app 8192 · Apache 2.0 upstream · download separato",
    detailKey: "modelDetail.orion-qwen-lua",
    filename: "Orion-Qwen2.5-1.5B-Lua-IT.Q8_0.gguf",
    bytes: 1646579360,
    downloadUrl:
      "https://github.com/etisairevolution-cyber/OrionORT-/releases/download/orion-qwen25-lua-it-q8-0/Orion-Qwen2.5-1.5B-Lua-IT",
    sha256: "8f7daa206863d282cdb7f2405e15ceaa85ec53dec23a50658bb3965ffeec94af",
    contextSize: 8192,
    parameters: 1540000000,
  },
  {
    id: "orionort-apex",
    label: "ORIONORT-APEX · SFT step 180 · FP16",
    detail:
      "Prototipo sperimentale · 119.566.080 parametri · contesto app 2048 · download separato",
    detailKey: "modelDetail.orionort-apex",
    filename: "ORIONORT-APEX-step180-FP16.gguf",
    bytes: 239324960,
    downloadUrl:
      "https://github.com/etisairevolution-cyber/OrionORT-/releases/download/orionort-apex-sft180/ORIONORT-APEX-step180-FP16.gguf",
    sha256: "2219100bc9f35cd52acdeecfc8cedd26c705218d596d480705578ee487a66865",
    contextSize: 2048,
    parameters: 119566080,
    downloadable: true,
  },
];

const PERSONAL_MODEL_OPTION: LocalModelOption = {
  id: "personal",
  label: "Assistente personale GGUF",
  labelKey: "modelLabel.personal",
  detail: "File importato dalla memoria privata del dispositivo",
  detailKey: "modelDetail.personal",
  filename: "personal-assistant.gguf",
  bytes: 0,
  downloadUrl: "",
  sha256: "",
  contextSize: 8192,
};

export function restoreLocalModelId(value: string | null): LocalModelId {
  return value === "personal" ||
    value === "orionort-lite" ||
    value === "orionort-lite-v2" ||
    value === "orionort-nova" ||
    value === "orion-qwen-lua" ||
    value === "orionort-apex"
    ? value
    : DEFAULT_LOCAL_MODEL_ID;
}

export function getLocalModelOption(modelId: LocalModelId): LocalModelOption {
  if (modelId === "personal") return PERSONAL_MODEL_OPTION;
  return LOCAL_MODELS.find((model) => model.id === modelId) ?? LOCAL_MODELS[0];
}
