export type LocalModelId =
  | "llama"
  | "personal"
  | "orionort-lite"
  | "orionort-lite-v2"
  | "orionort-nova"
  | "orion-qwen-lua"
  | "orionort-apex"
  | "phi-2-q6"
  | "phi-2-q8"
  | "granite-1b-q6"
  | "granite-3b-q6"
  | "smollm-360m-q6"
  | "smollm-3b-q6"
  | "deepseek-coder-q6"
  | "deepseek-coder-q8"
  | "starcoder-1b-q6";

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
    label: "ORIONORT-APEX 1.1",
    detail:
      "(with Qwen 2.5) · prototipo sperimentale · 119.566.080 parametri · contesto app 2048 · download separato",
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
  {
    id: "phi-2-q6",
    label: "Phi-2 · Q6_K · efficiente",
    detail: "2,29 GB · 2,7B parametri · Apache 2.0 · contesto app 2048 · download separato",
    detailKey: "modelDetail.phi",
    filename: "phi-2.Q6_K.gguf",
    bytes: 2285067296,
    downloadUrl: "https://huggingface.co/RichardErkhov/unsloth_-_phi-2-gguf/resolve/main/phi-2.Q6_K.gguf?download=true",
    sha256: "359dd1f0a39ca38190a104a9360cbf204bc48e214e7aa951574ed5bcdae5c1d3",
    contextSize: 2048,
    parameters: 2700000000,
  },
  {
    id: "phi-2-q8",
    label: "Phi-2 · Q8_0 · potente",
    detail: "2,96 GB · 2,7B parametri · Apache 2.0 · contesto app 2048 · download separato",
    detailKey: "modelDetail.phi",
    filename: "phi-2.Q8_0.gguf",
    bytes: 2958040096,
    downloadUrl: "https://huggingface.co/RichardErkhov/unsloth_-_phi-2-gguf/resolve/main/phi-2.Q8_0.gguf?download=true",
    sha256: "2cd5ac8a6526c3111836160ef73d53f6ed9cbccb46896a233a6a4cf6ea3226d1",
    contextSize: 2048,
    parameters: 2700000000,
  },
  {
    id: "granite-1b-q6",
    label: "Granite-4.0-H-1B · Q6_K · efficiente",
    detail: "1,21 GB · 1B parametri · Apache 2.0 · contesto app 8192 · download separato",
    detailKey: "modelDetail.granite",
    filename: "granite-4.0-h-1b-Q6_K.gguf",
    bytes: 1205163488,
    downloadUrl: "https://huggingface.co/ibm-granite/granite-4.0-h-1b-GGUF/resolve/main/granite-4.0-h-1b-Q6_K.gguf?download=true",
    sha256: "93ef6ecaa8b5006153a3518d346a760f38a81607cfbf57c3a8140a0cac72b175",
    contextSize: 8192,
    parameters: 1000000000,
  },
  {
    id: "granite-3b-q6",
    label: "Granite-4.0-Micro · Q6_K · potente",
    detail: "2,80 GB · 3B parametri · Apache 2.0 · contesto app 8192 · download separato",
    detailKey: "modelDetail.granite",
    filename: "granite-4.0-micro-Q6_K.gguf",
    bytes: 2795618048,
    downloadUrl: "https://huggingface.co/unsloth/granite-4.0-micro-GGUF/resolve/main/granite-4.0-micro-Q6_K.gguf?download=true",
    sha256: "f55d3414e2c8650c1a1d718d5e6cbf0b06b78f17668d047d28b69ab82445ba0d",
    contextSize: 8192,
    parameters: 3000000000,
  },
  {
    id: "smollm-360m-q6",
    label: "SmolLM2 360M · Q6_K · efficiente",
    detail: "367 MB · 360M parametri · Apache 2.0 · contesto app 8192 · download separato",
    detailKey: "modelDetail.smollm",
    filename: "SmolLM2-360M-Instruct-Q6_K.gguf",
    bytes: 367358560,
    downloadUrl: "https://huggingface.co/unsloth/SmolLM2-360M-Instruct-GGUF/resolve/main/SmolLM2-360M-Instruct-Q6_K.gguf",
    sha256: "228455ecf8de8093ec793c5f458b995e68d90d1a6b4864441f026719312d08ed",
    contextSize: 8192,
    parameters: 360000000,
  },
  {
    id: "smollm-3b-q6",
    label: "SmolLM3 3B · Q6_K · potente",
    detail: "2,53 GB · 3B parametri · Apache 2.0 · contesto app 8192 · download separato",
    detailKey: "modelDetail.smollm",
    filename: "SmolLM3-3B-128K-Q6_K.gguf",
    bytes: 2530861664,
    downloadUrl: "https://huggingface.co/unsloth/SmolLM3-3B-128K-GGUF/resolve/main/SmolLM3-3B-128K-Q6_K.gguf",
    sha256: "a7f8e2b61c48d769c6b568b15d532ce1702d7ccbbaaaa01e00e5bc831512b160",
    contextSize: 8192,
    parameters: 3000000000,
  },
  {
    id: "deepseek-coder-q6",
    label: "DeepSeek Coder 1.3B Kexer · Q6_K · efficiente",
    detail: "1,17 GB · 1,3B parametri · Apache 2.0 · Kotlin · contesto app 8192 · download separato",
    detailKey: "modelDetail.deepseek",
    filename: "deepseek-coder-1.3B-kexer.Q6_K.gguf",
    bytes: 1171536352,
    downloadUrl: "https://huggingface.co/QuantFactory/deepseek-coder-1.3B-kexer-GGUF/resolve/main/deepseek-coder-1.3B-kexer.Q6_K.gguf?download=true",
    sha256: "3da490fa2c294cd8fd0c77607486ec32416f334fe38ac2d19a8670a36bb9b5df",
    contextSize: 8192,
    parameters: 1300000000,
  },
  {
    id: "deepseek-coder-q8",
    label: "DeepSeek Coder 1.3B Kexer · Q8_0 · potente",
    detail: "1,43 GB · 1,3B parametri · Apache 2.0 · Kotlin · contesto app 8192 · download separato",
    detailKey: "modelDetail.deepseek",
    filename: "deepseek-coder-1.3B-kexer.Q8_0.gguf",
    bytes: 1432091104,
    downloadUrl: "https://huggingface.co/QuantFactory/deepseek-coder-1.3B-kexer-GGUF/resolve/main/deepseek-coder-1.3B-kexer.Q8_0.gguf?download=true",
    sha256: "39bbfc0522ec3a41bd82b49f9087353c722b54a905707f2561e7b2b58a6749cb",
    contextSize: 8192,
    parameters: 1300000000,
  },
  {
    id: "starcoder-1b-q6",
    label: "StarCoderBase 1B · Q6_K",
    detail: "990 MB · 1B parametri · Apache 2.0 · contesto app 8192 · download separato",
    detailKey: "modelDetail.starcoder",
    filename: "starcoderbase1b.Q6_K.gguf",
    bytes: 989699584,
    downloadUrl: "https://huggingface.co/mradermacher/starcoderbase1b-GGUF/resolve/main/starcoderbase1b.Q6_K.gguf",
    sha256: "5f216a13c4e2f7944d384ebf26399642c8ed69d007b130cefe4ed5e1bd279385",
    contextSize: 8192,
    parameters: 1000000000,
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
    value === "orionort-apex" ||
    value === "phi-2-q6" || value === "phi-2-q8" ||
    value === "granite-1b-q6" || value === "granite-3b-q6" ||
    value === "smollm-360m-q6" || value === "smollm-3b-q6" ||
    value === "deepseek-coder-q6" || value === "deepseek-coder-q8" ||
    value === "starcoder-1b-q6"
    ? value
    : DEFAULT_LOCAL_MODEL_ID;
}

export function getLocalModelOption(modelId: LocalModelId): LocalModelOption {
  if (modelId === "personal") return PERSONAL_MODEL_OPTION;
  return LOCAL_MODELS.find((model) => model.id === modelId) ?? LOCAL_MODELS[0];
}
