/**
 * Pacchetti completi per la generazione di immagini e video.
 *
 * Componenti e licenze VERIFICATE su Hugging Face (29/12/2026), solo
 * MIT / Apache 2.0 per le componenti modello e scaricabili SENZA login
 * (verificato con HEAD: HTTP 200):
 * - Immagini: segmind/SSD-1B (Apache 2.0, checkpoint unico
 *   SSD-1B.safetensors, 4.465.671.506 byte). Sostituisce FLUX.1-schnell
 *   perche' i file black-forest-labs rispondono 401 senza autenticazione
 *   e non sarebbero scaricabili dall'app; SDXL-Lightning/Stability sono
 *   OpenRAIL++ (non MIT/Apache) e quindi esclusi.
 * - TAESDXL decoder (madebyollin/taesdxl): MIT, 4.895.612 byte.
 * - Video: Comfy-Org/Wan_2.1_ComfyUI_repackaged (Apache 2.0):
 *   wan2.1_t2v_1.3B_bf16.safetensors (2.838.104.528 byte; il repo non
 *   pubblica un FP8 del 1.3B, quindi il pacchetto dichiara BF16),
 *   umt5_xxl_fp8_e4m3fn_scaled.safetensors (6.735.906.897 byte, FP8),
 *   wan_2.1_vae.safetensors (253.815.318 byte).
 * - ComfyUI (motore esterno): GPL-3.0 sul repository ufficiale,
 *   dichiarato a parte; le componenti modello restano MIT/Apache 2.0.
 *
 * I download sono REALI (file HF pubblici con controllo dimensione).
 * La generazione vera richiede il motore ComfyUI in esecuzione su
 * PC/server raggiungibile dal telefono: l'utente puo' impostare
 * l'indirizzo del motore in Impostazioni chat; finche' non e'
 * configurato, l'app scarica il pacchetto e lo dichiara onestamente
 * in chat senza inventare una generazione riuscita.
 */

export type MediaPackageId = "image" | "video";
export type MediaFormat = "16:9" | "9:16" | "1:1";

export interface MediaPackageComponent {
  /** Chiave i18n del nome mostrato. */
  nameKey: string;
  /** Chiave i18n del ruolo nel pacchetto. */
  roleKey: string;
  /** Identificativo Hugging Face verificato (o nome del motore). */
  source: string;
  license: string;
  /** true se la licenza e' MIT o Apache 2.0 (regola del pacchetto). */
  mitApache: boolean;
  /** URL di download diretto (vuoto per il motore esterno). */
  downloadUrl?: string;
  /** Nome file locale dentro la cartella del pacchetto. */
  fileName?: string;
  /** Dimensione esatta attesa in byte (verifica post-download). */
  expectedBytes?: number;
}

export interface MediaPackage {
  id: MediaPackageId;
  titleKey: string;
  detailKey: string;
  /** Chiave i18n dell'avviso che il pacchetto e' predisposto. */
  readyNoteKey: string;
  engineNoteKey: string;
  engineArgs?: string;
  components: MediaPackageComponent[];
}

const HF = "https://huggingface.co";

export const MEDIA_PACKAGES: Record<MediaPackageId, MediaPackage> = {
  image: {
    id: "image",
    titleKey: "media.imagePackageTitle",
    detailKey: "media.imagePackageDetail",
    readyNoteKey: "media.packageDownloaded",
    engineNoteKey: "media.engineNoteImage",
    components: [
      {
        nameKey: "media.compImageModel",
        roleKey: "media.compImageModelRole",
        source: "segmind/SSD-1B",
        license: "Apache 2.0",
        mitApache: true,
        downloadUrl: `${HF}/segmind/SSD-1B/resolve/main/SSD-1B.safetensors`,
        fileName: "ssd-1b.safetensors",
        expectedBytes: 4465671506,
      },
      {
        nameKey: "media.compTaesdxl",
        roleKey: "media.compTaesdxlRole",
        source: "madebyollin/taesdxl",
        license: "MIT",
        mitApache: true,
        downloadUrl: `${HF}/madebyollin/taesdxl/resolve/main/taesdxl_decoder.safetensors`,
        fileName: "taesdxl_decoder.safetensors",
        expectedBytes: 4895612,
      },
      {
        nameKey: "media.compComfyui",
        roleKey: "media.compComfyuiRole",
        source: "ComfyUI",
        license: "GPL-3.0",
        mitApache: false,
      },
    ],
  },
  video: {
    id: "video",
    titleKey: "media.videoPackageTitle",
    detailKey: "media.videoPackageDetail",
    readyNoteKey: "media.packageDownloaded",
    engineNoteKey: "media.engineNoteVideo",
    engineArgs: "--lowvram --fp8_e4m3fn-unet --fp8_e4m3fn-text-enc",
    components: [
      {
        nameKey: "media.compVideoModel",
        roleKey: "media.compVideoModelRole",
        source: "Comfy-Org/Wan_2.1_ComfyUI_repackaged",
        license: "Apache 2.0",
        mitApache: true,
        downloadUrl: `${HF}/Comfy-Org/Wan_2.1_ComfyUI_repackaged/resolve/main/split_files/diffusion_models/wan2.1_t2v_1.3B_bf16.safetensors`,
        fileName: "wan2.1_t2v_1.3B_bf16.safetensors",
        expectedBytes: 2838104528,
      },
      {
        nameKey: "media.compUmt5",
        roleKey: "media.compUmt5Role",
        source: "Comfy-Org/Wan_2.1_ComfyUI_repackaged",
        license: "Apache 2.0",
        mitApache: true,
        downloadUrl: `${HF}/Comfy-Org/Wan_2.1_ComfyUI_repackaged/resolve/main/split_files/text_encoders/umt5_xxl_fp8_e4m3fn_scaled.safetensors`,
        fileName: "umt5_xxl_fp8_e4m3fn_scaled.safetensors",
        expectedBytes: 6735906897,
      },
      {
        nameKey: "media.compWanVae",
        roleKey: "media.compWanVaeRole",
        source: "Comfy-Org/Wan_2.1_ComfyUI_repackaged",
        license: "Apache 2.0",
        mitApache: true,
        downloadUrl: `${HF}/Comfy-Org/Wan_2.1_ComfyUI_repackaged/resolve/main/split_files/vae/wan_2.1_vae.safetensors`,
        fileName: "wan_2.1_vae.safetensors",
        expectedBytes: 253815318,
      },
      {
        nameKey: "media.compComfyui",
        roleKey: "media.compComfyuiRole",
        source: "ComfyUI",
        license: "GPL-3.0",
        mitApache: false,
      },
    ],
  },
};

export const VIDEO_FORMATS: readonly MediaFormat[] = ["16:9", "9:16", "1:1"];

/** Dimensioni consigliate per formato (anteprima/predisposizione). */
export const VIDEO_FORMAT_SIZES: Record<MediaFormat, { width: number; height: number }> = {
  "16:9": { width: 832, height: 480 },
  "9:16": { width: 480, height: 832 },
  "1:1": { width: 640, height: 640 },
};

/** Componenti scaricabili di un pacchetto (escluso il motore esterno). */
export function getDownloadableComponents(pkg: MediaPackage): MediaPackageComponent[] {
  return pkg.components.filter(
    (component) => Boolean(component.downloadUrl && component.fileName),
  );
}

/** Dimensione totale attesa del pacchetto in byte. */
export function getPackageTotalBytes(pkg: MediaPackage): number {
  return getDownloadableComponents(pkg).reduce(
    (total, component) => total + (component.expectedBytes ?? 0),
    0,
  );
}
