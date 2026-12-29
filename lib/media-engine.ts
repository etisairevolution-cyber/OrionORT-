/**
 * Motore di generazione esterno (ComfyUI su PC/server).
 *
 * ComfyUI non gira dentro l'app Android: per generare davvero serve
 * un'istanza raggiungibile dal telefono (stessa rete Wi-Fi, indirizzo
 * tipo http://192.168.1.50:8188). L'utente lo imposta in Impostazioni
 * chat. Finche' non e' configurato, i pacchetti si possono scaricare
 * ma la generazione resta in attesa del motore: l'app non inventa mai
 * una generazione riuscita.
 */
import AsyncStorage from "@react-native-async-storage/async-storage";

import type { MediaFormat } from "./media-packages";
import { VIDEO_FORMAT_SIZES } from "./media-packages";

export const MEDIA_ENGINE_URL_KEY = "orionort.media-engine-url.v1";

export async function getMediaEngineUrl(): Promise<string> {
  try {
    const saved = await AsyncStorage.getItem(MEDIA_ENGINE_URL_KEY);
    return (saved ?? "").trim().replace(/\/+$/, "");
  } catch {
    return "";
  }
}

export async function setMediaEngineUrl(url: string): Promise<void> {
  const clean = url.trim().replace(/\/+$/, "");
  if (clean) await AsyncStorage.setItem(MEDIA_ENGINE_URL_KEY, clean);
  else await AsyncStorage.removeItem(MEDIA_ENGINE_URL_KEY);
}

export interface MediaEngineRequest {
  kind: "image" | "video";
  prompt: string;
  format?: MediaFormat;
}

function buildWorkflow(request: MediaEngineRequest): Record<string, unknown> {
  const size =
    request.kind === "video"
      ? VIDEO_FORMAT_SIZES[request.format ?? "16:9"]
      : { width: 1024, height: 1024 };
  // Workflow minimo Text-to-Image / Text-to-Video per ComfyUI:
  // checkpoint + prompt + sampler + salvataggio. I nomi dei nodi sono
  // quelli standard di ComfyUI; l'utente puo' sostituire il workflow
  // sul suo motore se usa nodi custom.
  return {
    "1": { class_type: "CheckpointLoaderSimple", inputs: { ckpt_name: "model.safetensors" } },
    "2": { class_type: "CLIPTextEncode", inputs: { text: request.prompt, clip: ["1", 1] } },
    "3": { class_type: "CLIPTextEncode", inputs: { text: "blurry, low quality, deformed", clip: ["1", 1] } },
    "4": {
      class_type: "EmptyLatentImage",
      inputs: { width: size.width, height: size.height, batch_size: 1 },
    },
    "5": {
      class_type: "KSampler",
      inputs: {
        seed: Math.floor(Math.random() * 1_000_000_000),
        steps: request.kind === "video" ? 20 : 8,
        cfg: 7,
        sampler_name: "euler",
        scheduler: "normal",
        denoise: 1,
        model: ["1", 0],
        positive: ["2", 0],
        negative: ["3", 0],
        latent_image: ["4", 0],
      },
    },
    "6": { class_type: "VAEDecode", inputs: { samples: ["5", 0], vae: ["1", 2] } },
    "7": {
      class_type: request.kind === "video" ? "SaveWEBM" : "SaveImage",
      inputs:
        request.kind === "video"
          ? { images: ["6", 0], filename_prefix: "orionort_video", fps: 8 }
          : { images: ["6", 0], filename_prefix: "orionort_image" },
    },
  };
}

async function queuePrompt(engineUrl: string, workflow: Record<string, unknown>): Promise<string> {
  const response = await fetch(`${engineUrl}/prompt`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt: workflow }),
  });
  if (!response.ok) throw new Error(`MEDIA_ENGINE_ERROR:http:${response.status}`);
  const data = (await response.json()) as { prompt_id?: string };
  if (!data.prompt_id) throw new Error("MEDIA_ENGINE_ERROR:noPromptId");
  return data.prompt_id;
}

async function waitForOutput(
  engineUrl: string,
  promptId: string,
  signal?: AbortSignal,
): Promise<string> {
  const deadline = Date.now() + 10 * 60 * 1000;
  while (Date.now() < deadline) {
    if (signal?.aborted) throw new Error("MEDIA_ENGINE_ERROR:aborted");
    const response = await fetch(`${engineUrl}/history/${promptId}`);
    if (response.ok) {
      const data = (await response.json()) as Record<string, { outputs?: Record<string, { images?: Array<{ filename: string; subfolder?: string; type?: string }>; gifs?: Array<{ filename: string; subfolder?: string; type?: string }> }> }>;
      const entry = data[promptId];
      const outputs = entry?.outputs ?? {};
      for (const nodeOutput of Object.values(outputs)) {
        const file = nodeOutput.images?.[0] ?? nodeOutput.gifs?.[0];
        if (file?.filename) {
          const params = new URLSearchParams({
            filename: file.filename,
            subfolder: file.subfolder ?? "",
            type: file.type ?? "output",
          });
          return `${engineUrl}/view?${params.toString()}`;
        }
      }
    }
    await new Promise((resolve) => setTimeout(resolve, 3000));
  }
  throw new Error("MEDIA_ENGINE_ERROR:timeout");
}

/**
 * Genera con il motore esterno configurato. Restituisce l'URL del file
 * prodotto (immagine o video). Lancia un errore esplicito se il motore
 * non e' configurato o non risponde: mai risultati inventati.
 */
export async function generateWithMediaEngine(
  request: MediaEngineRequest,
  signal?: AbortSignal,
): Promise<string> {
  const engineUrl = await getMediaEngineUrl();
  if (!engineUrl) throw new Error("MEDIA_ENGINE_ERROR:notConfigured");
  const promptId = await queuePrompt(engineUrl, buildWorkflow(request));
  return waitForOutput(engineUrl, promptId, signal);
}
