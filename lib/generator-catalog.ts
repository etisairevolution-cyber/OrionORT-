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

export interface ImageGeneratorComponent {
  id: string;
  role: "diffusion" | "text-encoder" | "vae";
  title: string;
  filename: string;
  remotePath: string;
  bytes: number;
  sha256: string;
  revision: string;
  quantization: string;
  license: string;
  developer: string;
  downloadUrl: string;
  filePageUrl: string;
  modelCardUrl: string;
}

/**
 * The existing Q8_0 Unsloth file remains catalogued and untouched. Its loader
 * compatibility has not been validated, so the app uses the separate, pinned
 * Q4_0 pipeline below for native inference.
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
      "La distribuzione Q8_0 di Unsloth è conservata, ma non è ancora stata verificata con il loader Android scelto.",
    ],
    strengths: [
      "Modello di generazione visiva da circa 4 miliardi di parametri.",
      "Formato GGUF Q8_0, file mantenuto separato dal codice e dall’APK.",
      "Il modello base dichiara licenza Apache 2.0.",
    ],
    limitations: [
      "Il file GGUF da solo non completa la pipeline: servono encoder testuale, VAE e un runtime diffusion compatibile.",
      "La compatibilità di questa specifica quantizzazione Q8_0 con stable-diffusion.cpp non è stata dimostrata.",
      "La memoria e le prestazioni su smartphone dipendono dal dispositivo e richiedono test reali.",
      "Il testo nell’immagine può essere impreciso e l’output può non seguire interamente il prompt.",
    ],
    appStatus:
      "File Q8_0 storico conservato; compatibilità del loader non verificata e non selezionato per la pipeline Android integrata.",
    downloadUrl:
      "https://huggingface.co/unsloth/FLUX.2-klein-4B-GGUF/resolve/8342a6a97b2d18acae5d62124735c39ba23060e2/flux-2-klein-4B-Q8_0.gguf?download=true",
    filePageUrl:
      "https://huggingface.co/unsloth/FLUX.2-klein-4B-GGUF/blob/8342a6a97b2d18acae5d62124735c39ba23060e2/flux-2-klein-4B-Q8_0.gguf",
    modelCardUrl: "https://huggingface.co/unsloth/FLUX.2-klein-4B-GGUF",
    officialModelCardUrl: "https://huggingface.co/black-forest-labs/FLUX.2-klein-4B",
    licenseUrl: "https://www.apache.org/licenses/LICENSE-2.0",
  },
] as const;

/**
 * Pinned pipeline inputs for stable-diffusion.cpp FLUX.2 Klein 4B. Each file is
 * downloaded to the app's private documents directory and SHA-256 checked.
 */
export const FLUX2_RUNTIME_COMPONENTS: readonly ImageGeneratorComponent[] = [
  {
    id: "flux2-klein-4b-q4_0",
    role: "diffusion",
    title: "FLUX.2 Klein 4B · diffusion model",
    filename: "flux-2-klein-4b-Q4_0-3b1f5a9d.gguf",
    remotePath: "flux-2-klein-4b-Q4_0.gguf",
    bytes: 2_460_378_560,
    sha256: "d1023499ef3f2f82ff7c50e6778495195c1b6cc34835741778868428111f9ff4",
    revision: "3b1f5a9dc3abb32238b053aeb3d823c30afdacbd",
    quantization: "GGUF Q4_0",
    license: "Apache 2.0 (modello base BFL)",
    developer: "Black Forest Labs; file GGUF distribuito da Leejet",
    downloadUrl:
      "https://huggingface.co/leejet/FLUX.2-klein-4B-GGUF/resolve/3b1f5a9dc3abb32238b053aeb3d823c30afdacbd/flux-2-klein-4b-Q4_0.gguf?download=true",
    filePageUrl:
      "https://huggingface.co/leejet/FLUX.2-klein-4B-GGUF/blob/3b1f5a9dc3abb32238b053aeb3d823c30afdacbd/flux-2-klein-4b-Q4_0.gguf",
    modelCardUrl: "https://huggingface.co/black-forest-labs/FLUX.2-klein-4B",
  },
  {
    id: "qwen3-4b-q4_k_m",
    role: "text-encoder",
    title: "Qwen3 4B · text encoder",
    filename: "Qwen3-4B-Q4_K_M-22c9fc8a.gguf",
    remotePath: "Qwen3-4B-Q4_K_M.gguf",
    bytes: 2_497_281_312,
    sha256: "f6f851777709861056efcdad3af01da38b31223a3ba26e61a4f8bf3a2195813a",
    revision: "22c9fc8a8c7700b76a1789366280a6a5a1ad1120",
    quantization: "GGUF Q4_K_M",
    license: "Apache 2.0",
    developer: "Alibaba Cloud Qwen; quantizzazione distribuita da Unsloth",
    downloadUrl:
      "https://huggingface.co/unsloth/Qwen3-4B-GGUF/resolve/22c9fc8a8c7700b76a1789366280a6a5a1ad1120/Qwen3-4B-Q4_K_M.gguf?download=true",
    filePageUrl:
      "https://huggingface.co/unsloth/Qwen3-4B-GGUF/blob/22c9fc8a8c7700b76a1789366280a6a5a1ad1120/Qwen3-4B-Q4_K_M.gguf",
    modelCardUrl: "https://huggingface.co/Qwen/Qwen3-4B",
  },
  {
    id: "flux2-vae",
    role: "vae",
    title: "FLUX.2 VAE",
    filename: "flux2-klein-vae-e7b7dc27.safetensors",
    remotePath: "vae/diffusion_pytorch_model.safetensors",
    bytes: 168_120_878,
    sha256: "ca70d2202afe6415bdbcb8793ba8cd99fd159cfe6192381504d6c4d3036e0f04",
    revision: "e7b7dc27f91deacad38e78976d1f2b499d76a294",
    quantization: "Safetensors",
    license: "Apache 2.0",
    developer: "Black Forest Labs · repository ufficiale FLUX.2 Klein 4B",
    downloadUrl:
      "https://huggingface.co/black-forest-labs/FLUX.2-klein-4B/resolve/e7b7dc27f91deacad38e78976d1f2b499d76a294/vae/diffusion_pytorch_model.safetensors?download=true",
    filePageUrl:
      "https://huggingface.co/black-forest-labs/FLUX.2-klein-4B/blob/e7b7dc27f91deacad38e78976d1f2b499d76a294/vae/diffusion_pytorch_model.safetensors",
    modelCardUrl: "https://huggingface.co/black-forest-labs/FLUX.2-klein-4B",
  },
] as const;

export const FLUX2_RUNTIME_TOTAL_BYTES = FLUX2_RUNTIME_COMPONENTS.reduce(
  (total, component) => total + component.bytes,
  0,
);

export const FLUX2_RUNTIME_HARDWARE_NOTE =
  "Stima prudenziale non misurata su smartphone: Android 7.0+ (API 24), CPU ARM64 (arm64-v8a), 12 GB di RAM fisica come soglia minima teorica e 16 GB consigliati. Possibile minimo: smartphone Android ARM64 con 12 GB di RAM; nessun modello è stato testato o confermato compatibile.";

export const FLUX2_RUNTIME_DESCRIPTION =
  "Pipeline FLUX.2 Klein 4B per stable-diffusion.cpp: modello diffusion Q4_0, encoder Qwen3 4B Q4_K_M e VAE dalla repository ufficiale FLUX.2 Klein 4B. Sono tre file distinti, scaricati e verificati separatamente; occupano insieme circa 5,13 GB (4,77 GiB). Tutti e tre i componenti usano repository/modelli dichiarati Apache 2.0. Il vecchio GGUF Q8_0 Unsloth resta intatto, ma la sua compatibilità con questo loader non è verificata.";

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
