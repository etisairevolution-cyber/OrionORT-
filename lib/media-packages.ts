/**
 * Pacchetti completi per la generazione di immagini e video.
 *
 * Licenze verificate su Hugging Face (29/12/2026):
 * - FLUX.1-schnell (black-forest-labs): Apache 2.0 — modello immagine
 *   veloce/distillato usato al posto di SDXL-Lightning, la cui licenza
 *   ufficiale ByteDance/SDXL-Lightning e stabilityai/stable-diffusion-xl
 *   e' OpenRAIL++ (NON MIT/Apache), quindi non includibile qui.
 * - CLIP (openai/clip-vit-large-patch14): MIT.
 * - TAESDXL (madebyollin/taesdxl): MIT.
 * - Wan 2.1 1.3B (Wan-AI/Wan2.1-T2V-1.3B): Apache 2.0.
 * - UMT5-XXL (google/umt5-xxl): Apache 2.0.
 * - Wan VAE: parte di Wan-AI/Wan2.1 (Apache 2.0).
 * - ComfyUI (motore): GPL-3.0 sul repository ufficiale, dichiarata a
 *   parte; le componenti modello sopra restano MIT/Apache 2.0.
 *
 * I pacchetti sono predisposti nell'app: ComfyUI e' un motore per
 * PC/server e non gira dentro l'app Android. Nessun URL di download
 * viene inventato: finche' un pacchetto non e' pubblicato, lo stato
 * resta "predisposto/in arrivo" e l'avvio richiede il motore esterno.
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

export const MEDIA_PACKAGES: Record<MediaPackageId, MediaPackage> = {
  image: {
    id: "image",
    titleKey: "media.imagePackageTitle",
    detailKey: "media.imagePackageDetail",
    readyNoteKey: "media.packagePrepared",
    engineNoteKey: "media.engineNoteImage",
    components: [
      {
        nameKey: "media.compImageModel",
        roleKey: "media.compImageModelRole",
        source: "black-forest-labs/FLUX.1-schnell",
        license: "Apache 2.0",
        mitApache: true,
      },
      {
        nameKey: "media.compClip",
        roleKey: "media.compClipRole",
        source: "openai/clip-vit-large-patch14",
        license: "MIT",
        mitApache: true,
      },
      {
        nameKey: "media.compTaesdxl",
        roleKey: "media.compTaesdxlRole",
        source: "madebyollin/taesdxl",
        license: "MIT",
        mitApache: true,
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
    readyNoteKey: "media.packagePrepared",
    engineNoteKey: "media.engineNoteVideo",
    engineArgs: "--lowvram --fp8_e4m3fn-unet --fp8_e4m3fn-text-enc",
    components: [
      {
        nameKey: "media.compVideoModel",
        roleKey: "media.compVideoModelRole",
        source: "Wan-AI/Wan2.1-T2V-1.3B",
        license: "Apache 2.0",
        mitApache: true,
      },
      {
        nameKey: "media.compUmt5",
        roleKey: "media.compUmt5Role",
        source: "google/umt5-xxl",
        license: "Apache 2.0",
        mitApache: true,
      },
      {
        nameKey: "media.compWanVae",
        roleKey: "media.compWanVaeRole",
        source: "Wan-AI/Wan2.1",
        license: "Apache 2.0",
        mitApache: true,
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
