export interface ImageGeneratorModel {
  id: string;
  title: string;
  developer: string;
  architecture: string;
  parameters: number;
  filename: string;
  bytes: number;
  quantization: string;
  sha256: string;
  license: string;
  features: readonly string[];
  strengths: readonly string[];
  limitations: readonly string[];
  appStatus: string;
  downloadUrl: string;
  filePageUrl: string;
  modelCardUrl: string;
  officialModelCardUrl: string;
  licenseUrl: string;
}

/**
 * Single source of truth for image-generator cards in Aggiuntive and
 * Riferimenti & modelli. Add future image generators here to expose them in
 * both screens without duplicating their technical details.
 */
export const IMAGE_GENERATOR_MODELS: readonly ImageGeneratorModel[] = [
  {
    id: "flux2-klein-4b-q8_0",
    title: "FLUX.2 [klein] 4B · Q8_0 GGUF",
    developer: "Black Forest Labs (modello base); quantizzazione distribuita da Unsloth",
    architecture: "Rectified Flow Transformer",
    parameters: 4_000_000_000,
    filename: "flux-2-klein-4b-Q8_0.gguf",
    bytes: 4_300_644_928,
    quantization: "GGUF Q8_0 · Unsloth Dynamic 2.0",
    sha256: "24a812e8f9b640e21c784164ea48571d8017ca22873696f4badeeabb006d509c",
    license: "Apache 2.0",
    features: [
      "Text-to-image: generazione di immagini da una descrizione testuale.",
      "Image-to-image ed editing multi-reference secondo la scheda del modello base.",
      "La scheda BFL descrive una variante distillata a 4 passi; la pipeline nell’app non è ancora implementata.",
    ],
    strengths: [
      "Modello di generazione visiva da circa 4 miliardi di parametri.",
      "Formato GGUF Q8_0, file disponibile separatamente dal codice e dall’APK.",
      "Licenza Apache 2.0 dichiarata dal repository GGUF e dal modello base BFL.",
    ],
    limitations: [
      "Il file GGUF da solo non completa la pipeline: servono encoder testuale, VAE e un runtime diffusion compatibile.",
      "La scheda BFL indica circa 13 GB di VRAM per la pipeline completa; non è una compatibilità mobile garantita.",
      "L’app OrionORT attuale non include un runtime FLUX/diffusion: al momento non può generare immagini con questo modello.",
      "Il testo nell’immagine può essere impreciso e l’output può non seguire interamente il prompt.",
    ],
    appStatus:
      "Il download locale del GGUF è disponibile; il runtime di generazione Android non è ancora integrato.",
    downloadUrl:
      "https://huggingface.co/unsloth/FLUX.2-klein-4B-GGUF/resolve/8342a6a97b2d18acae5d62124735c39ba23060e2/flux-2-klein-4b-Q8_0.gguf?download=true",
    filePageUrl:
      "https://huggingface.co/unsloth/FLUX.2-klein-4B-GGUF/blob/8342a6a97b2d18acae5d62124735c39ba23060e2/flux-2-klein-4b-Q8_0.gguf",
    modelCardUrl: "https://huggingface.co/unsloth/FLUX.2-klein-4B-GGUF",
    officialModelCardUrl: "https://huggingface.co/black-forest-labs/FLUX.2-klein-4B",
    licenseUrl: "https://www.apache.org/licenses/LICENSE-2.0",
  },
] as const;

export const GENERATOR_CATEGORY_CARDS = [
  {
    id: "image",
    title: "Generatore immagini",
    subtitle: "FLUX.2 Klein 4B · modello scaricabile a parte",
    icon: "images-outline",
  },
  {
    id: "video",
    title: "Generatore video",
    subtitle: "Prossimamente",
    icon: "videocam-outline",
  },
] as const;

export const GENERATOR_NO_QUOTA_NOTE =
  "Nessuna quota online per generazione imposta da un provider: modelli, prompt e immagini sono gestiti sul dispositivo. Il primo download richiede Internet e spazio libero sufficiente.";
