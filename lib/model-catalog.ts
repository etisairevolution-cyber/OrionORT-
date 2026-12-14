export type LocalModelId =
  | "llama"
  | "orionort-lite"
  | "orionort-lite-v2"
  | "orionort-lite-v2-sft-updated"
  | "orionort-nova"
  | "qwen35-9b"
  | "eurollm-9b";

export type LocalModelGroupId = "orionort" | "assistants";

export interface LocalModelOption {
  id: LocalModelId;
  group: LocalModelGroupId;
  label: string;
  detail: string;
  filename: string;
  bytes: number;
  downloadUrl: string;
  sha256: string;
  contextSize: number;
  parameters?: number;
  strengths: readonly string[];
  limitations: readonly string[];
}

export interface LocalModelGroup {
  id: LocalModelGroupId;
  title: string;
  subtitle: string;
  description: string;
  icon: "sparkles-outline" | "people-outline";
}

export const MODEL_GROUPS: readonly LocalModelGroup[] = [
  {
    id: "orionort",
    title: "ORIONORT",
    subtitle: "Modelli del progetto",
    description:
      "Prototipi e varianti ORIONORT-lite: consulta le caratteristiche, i progressi e i limiti di ogni versione.",
    icon: "sparkles-outline",
  },
  {
    id: "assistants",
    title: "Assistenti AI",
    subtitle: "Llama, Qwen ed EuroLLM",
    description:
      "Modelli di terze parti da scaricare separatamente. Le capacità effettive dipendono dal file e dal dispositivo.",
    icon: "people-outline",
  },
];

export const MODEL_SELECTION_STORAGE_KEY = "orionort.model-selection.v1";
export const DEFAULT_LOCAL_MODEL_ID: LocalModelId = "llama";

export const LOCAL_MODELS: readonly LocalModelOption[] = [
  {
    id: "orionort-lite",
    group: "orionort",
    label: "ORIONORT-lite · 30M",
    detail: "Prototipo sperimentale · 29,99M parametri · download separato",
    filename: "orionort-lite.gguf",
    bytes: 119993760,
    downloadUrl:
      "https://llamachat-8pqom7fb.manus.space/manus-storage/public/orionort-lite-30m-download_6ada95be.gguf",
    sha256: "694bdc0c6ff0d03109c4d153b0e69612cc283a8f9c0cef7af50a9e00bde78684",
    contextSize: 512,
    parameters: 29994281,
    strengths: [
      "È il modello ORIONORT più piccolo: 29.994.281 parametri.",
      "Adattato con 65.798 voci italiane in esempi di definizione.",
      "Il GGUF è più leggero delle altre varianti ORIONORT-lite disponibili.",
    ],
    limitations: [
      "Prototipo: in una prova la definizione era solo parzialmente coerente.",
      "Non è stata completata una valutazione indipendente su dati separati.",
      "Non è un modello affidabile per domande aperte o decisioni importanti.",
    ],
  },
  {
    id: "orionort-lite-v2",
    group: "orionort",
    label: "ORIONORT-lite v2 · 97M",
    detail:
      "GPT-2 · GGUF F16 · 97.737.216 parametri · contesto 512 · download separato",
    filename: "orionort-lite-v2.gguf",
    bytes: 197063008,
    downloadUrl:
      "https://files.manuscdn.com/user_upload_by_module/session_file/310519663973100343/sBaFidtouANrPrwb",
    sha256: "1ee5aa8f9938e6bd33b7c2f92d7e0af5ecfd671ea310d8eb6905e30f175e57ac",
    contextSize: 512,
    parameters: 97737216,
    strengths: [
      "GPT-2 decoder-only da 97.737.216 parametri, con architettura documentata.",
      "Esperimento di training da pesi casuali su quattro testi italiani classici.",
      "Il file F16 resta installabile separatamente dal modello 30M.",
    ],
    limitations: [
      "Solo 200 passi di training su circa 102.400 token e contesto app 512.",
      "Non è instruction-tuned e non è stato dimostrato un miglioramento nella chat.",
      "Le generazioni possono essere incoerenti, ripetitive o antiquate.",
    ],
  },
  {
    id: "orionort-lite-v2-sft-updated",
    group: "orionort",
    label: "ORIONORT-lite v2 SFT aggiornato · 97M",
    detail:
      "Continued pretraining + SFT CPU · GGUF F16 · test 0/8 coerenti · download separato",
    filename: "orionort-lite-v2-SFT-CPU-F16-updated.gguf",
    bytes: 197062976,
    downloadUrl:
      "https://github.com/etisairevolution-cyber/OrionORT-/releases/download/orionort-lite-v2-sft-updated-2026-12-14/orionort-lite-v2-SFT-CPU-F16-updated.gguf",
    sha256: "4f11c821c6b1de3d2661ea0cbc76df0c287655fef69653ff10490e2aec7dd00a",
    contextSize: 512,
    parameters: 97737216,
    strengths: [
      "Aggiunge continued pretraining su FineWeb-2 e un instruction fine-tuning su esempi italiani filtrati da OASST1/OASST2.",
      "Nel test riportato produce più parole riconoscibili del checkpoint SFT precedente.",
      "Il report documenta separatamente le loss di validazione delle due fasi.",
    ],
    limitations: [
      "Il test side-by-side riporta 0 risposte corrette e coerenti su 8 prompt.",
      "La maggiore verbosità (119 parole alfabetiche riconoscibili complessive) non dimostra coerenza o qualità superiore.",
      "Il corpus SFT contiene 494 esempi di training e 38 di validazione; non è un assistente affidabile.",
      "Contesto app 512; memoria e prestazioni non sono state provate su un telefono.",
    ],
  },
  {
    id: "llama",
    group: "assistants",
    label: "Llama 3.2 1B Instruct",
    detail: "Q4_K_M · download separato · disponibile offline dopo l’installazione",
    filename: "llama-3.2-1b-instruct-q4_k_m.gguf",
    bytes: 807690656,
    downloadUrl:
      "https://huggingface.co/hugging-quants/Llama-3.2-1B-Instruct-Q4_K_M-GGUF/resolve/39ba0224812e8139187a155573a27d1004ef716f/llama-3.2-1b-instruct-q4_k_m.gguf",
    sha256: "1d0e9419ec4e12aef73ccf4ffd122703e94c48344a96bc7c5f0f2772c2152ce3",
    contextSize: 4096,
    strengths: [
      "Variante Instruct pensata per seguire richieste e dialogare.",
      "Quantizzazione Q4_K_M e file da circa 808 MB, relativamente compatto rispetto ai modelli da 4–9B presenti.",
      "Dopo il download verificato può essere usato offline.",
    ],
    limitations: [
      "Il modello è più grande di ORIONORT-lite e richiede memoria aggiuntiva per runtime e contesto.",
      "Le risposte possono contenere errori e non sostituiscono una verifica delle informazioni.",
      "Prestazioni e compatibilità dipendono dal telefono e non sono state misurate su ogni dispositivo.",
    ],
  },
  {
    id: "orionort-nova",
    group: "assistants",
    label: "Qwen3-4B-Instruct-2507 · 4B",
    detail:
      "Q4_K_M · 4.022.468.096 parametri · Apache 2.0 · contesto app 4096 token · download separato",
    filename: "orionort-nova-4b.gguf",
    bytes: 2497280736,
    downloadUrl:
      "https://files.manuscdn.com/user_upload_by_module/session_file/310519663973100343/CJRuVysoHRaAVuxr",
    sha256: "2fde00ce69dd4899c70d020845e2638353015bba0fdf161b3eb965f2bca4464e",
    contextSize: 4096,
    parameters: 4022468096,
    strengths: [
      "Modello Instruct da circa 4B parametri, più grande di Llama 1B.",
      "Quantizzazione Q4_K_M; contesto configurato nell’app a 4096 token.",
      "La scheda upstream dichiara supporto multilingue e licenza Apache 2.0.",
    ],
    limitations: [
      "Il file occupa circa 2,50 GB, oltre alla memoria richiesta dal runtime.",
      "L’app usa un contesto prudenziale di 4096 token, non la massima finestra upstream.",
      "Compatibilità e velocità possono variare in base alla RAM e al processore del telefono.",
    ],
  },
  {
    id: "qwen35-9b",
    group: "assistants",
    label: "Qwen3.5-9B · Q3_K_M",
    detail:
      "GGUF · 4,35 GiB · contesto app 4096 token · solo testo · download separato",
    filename: "qwen3.5-9b-q3_k_m.gguf",
    bytes: 4673643744,
    downloadUrl:
      "https://llamachat-8pqom7fb.manus.space/manus-storage/public/Qwen3.5-9B-Q3_K_M_2d3766da.gguf",
    sha256: "8fed90306e4f019e2bf35f3766470b7bc59ea1a9dae00f5ceb20b43cb5514393",
    contextSize: 4096,
    parameters: 8953803264,
    strengths: [
      "Modello della famiglia Qwen3.5 con circa 8,95 miliardi di parametri nel GGUF verificato.",
      "Quantizzazione Q3_K_M e contesto nell’app configurato a 4096 token.",
      "Dopo un download riuscito può essere usato offline.",
    ],
    limitations: [
      "Il file pesa oltre 4,6 GB e può richiedere molta RAM libera e tempo di caricamento.",
      "Nell’app è disponibile solo la chat testuale: immagini, video e tool calling non sono attivi.",
      "Inferenza e prestazioni non sono state verificate su telefoni.",
    ],
  },
  {
    id: "eurollm-9b",
    group: "assistants",
    label: "EuroLLM-9B-Instruct · Q3_K_L",
    detail:
      "GGUF · 4,91 GB · Apache 2.0 · contesto app 4096 token · testo · download separato",
    filename: "eurollm-9b-instruct-q3_k_l.gguf",
    bytes: 4913847008,
    downloadUrl:
      "https://llamachat-8pqom7fb.manus.space/manus-storage/public/EuroLLM-9B-Instruct-Q3_K_L_81645fae.gguf",
    sha256: "8b81c00366fd6e8edb1ebddfa96b5f17d6e266cd6d4984afe9b669eeb3699d3c",
    contextSize: 4096,
    parameters: 9152319488,
    strengths: [
      "Modello Instruct europeo che dichiara supporto per 35 lingue, incluso l’italiano.",
      "La scheda upstream dichiara licenza Apache 2.0.",
      "Il file GGUF è disponibile separatamente e l’app usa la chat testuale.",
    ],
    limitations: [
      "Il file supera 4,9 GB, senza includere la memoria aggiuntiva per runtime e contesto.",
      "Contesto prudenziale app 4096 token.",
      "Compatibilità, velocità e memoria effettiva non sono state testate su telefono.",
    ],
  },
];

export function restoreLocalModelId(value: string | null): LocalModelId {
  return value === "orionort-lite" ||
    value === "orionort-lite-v2" ||
    value === "orionort-lite-v2-sft-updated" ||
    value === "orionort-nova" ||
    value === "qwen35-9b" ||
    value === "eurollm-9b"
    ? value
    : DEFAULT_LOCAL_MODEL_ID;
}

export function getLocalModelOption(modelId: LocalModelId): LocalModelOption {
  return LOCAL_MODELS.find((model) => model.id === modelId) ?? LOCAL_MODELS[0];
}
