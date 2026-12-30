import { Directory, DownloadTask, File, Paths } from "expo-file-system";
import { getFreeDiskStorageAsync } from "expo-file-system/legacy";

import {
  downloadModelStreaming,
  sha256OfFileInChunks,
} from "./model-download-streaming";

import {
  getLocalModelOption,
  LOCAL_MODELS,
  type LocalModelId,
} from "./model-catalog";
import {
  getActivePersonalAssistant,
  getActivePersonalAssistantUri,
} from "./personal-assistants";

export type ModelDownloadProgress = {
  bytesWritten: number;
  totalBytes: number;
  percent: number | null;
};

const activeDownloads = new Map<LocalModelId, DownloadTask>();
const activeStreamingControllers = new Map<LocalModelId, AbortController>();

/**
 * Sopra i 2 GiB il percorso nativo (DownloadTask + digest sull'intero file)
 * va in overflow `Int` lato Android e crasha: si usa lo streaming JS con
 * ripresa Range e rename atomico (una sola copia su disco).
 */
const LARGE_MODEL_STREAMING_THRESHOLD = 2 * 1024 * 1024 * 1024;
const LARGE_MODEL_FREE_SPACE_MARGIN = 512 * 1024 * 1024;
const verifiedFileSnapshots = new Map<
  string,
  { size: number; modificationTime: number }
>();

function modelFile(modelId: LocalModelId): File {
  return new File(Paths.document, getLocalModelOption(modelId).filename);
}

function verificationFile(modelId: LocalModelId): File {
  return new File(
    Paths.document,
    `${getLocalModelOption(modelId).filename}.sha256`,
  );
}

function removeIfPresent(file: File): void {
  try {
    if (file.exists) file.delete();
  } catch {
    // The next verification will reject any leftover partial file.
  }
}

export class LocalModelNotInstalledError extends Error {
  constructor(modelId: LocalModelId) {
    const model = getLocalModelOption(modelId);
    super(`DOWNLOAD_ERROR:notInstalled:${model.label}`);
    this.name = "LocalModelNotInstalledError";
  }
}

export async function getVerifiedLocalModelFile(
  modelId: LocalModelId,
): Promise<File | null> {
  if (modelId === "personal") {
    const assistant = await getActivePersonalAssistant();
    if (!assistant) return null;
    const file = new File(assistant.uri);
    const size = file.info().size;
    return file.exists && size === assistant.bytes ? file : null;
  }

  const model = getLocalModelOption(modelId);
  const file = modelFile(modelId);
  if (!file.exists) return null;

  const info = file.info();
  const size = info.size;
  if (size !== model.bytes) {
    verifiedFileSnapshots.delete(file.uri);
    removeIfPresent(file);
    removeIfPresent(verificationFile(modelId));
    return null;
  }

  if (typeof info.modificationTime === "number") {
    const cached = verifiedFileSnapshots.get(file.uri);
    if (
      cached?.size === size &&
      cached.modificationTime === info.modificationTime
    ) {
      return file;
    }
  }

  const marker = verificationFile(modelId);
  // Anche la verifica di un modello già presente deve evitare digest nativo:
  // su Android il percorso può usare lunghezze/array non sicuri oltre 2 GiB.
  const actualHash =
    model.bytes > LARGE_MODEL_STREAMING_THRESHOLD
      ? await sha256OfFileInChunks(file, model.bytes)
      : await file.digest("SHA-256");
  if (actualHash.toLowerCase() !== model.sha256.toLowerCase()) {
    verifiedFileSnapshots.delete(file.uri);
    removeIfPresent(file);
    removeIfPresent(marker);
    return null;
  }

  await marker.write(`${model.sha256}\n`);
  if (typeof info.modificationTime === "number") {
    verifiedFileSnapshots.set(file.uri, {
      size,
      modificationTime: info.modificationTime,
    });
  }
  return file;
}

export async function getVerifiedLocalModelUri(
  modelId: LocalModelId,
): Promise<string | null> {
  const file = await getVerifiedLocalModelFile(modelId);
  return file?.uri ?? null;
}

export async function getInstalledLocalModels(): Promise<Record<LocalModelId, boolean>> {
  const entries = await Promise.all(
    LOCAL_MODELS.map(async (model) => [
      model.id,
      Boolean(await getVerifiedLocalModelFile(model.id)),
    ] as const),
  );
  return {
    ...Object.fromEntries(entries),
    personal: Boolean(await getActivePersonalAssistantUri()),
  } as Record<LocalModelId, boolean>;
}

async function assertEnoughFreeSpace(modelBytes: number, label: string): Promise<void> {
  try {
    const free = await getFreeDiskStorageAsync();
    // Il file parziale resta sul disco durante il download e la verifica;
    // lasciare anche 512 MiB evita che Android termini il processo quando
    // lo spazio si esaurisce durante l'ultima parte del modello.
    const required = modelBytes + LARGE_MODEL_FREE_SPACE_MARGIN;
    if (free > 0 && free < required) {
      throw new Error(
        `DOWNLOAD_ERROR:notEnoughSpace:${Math.round(free / 1_000_000_000)}:${Math.ceil(required / 1_000_000_000)}:${label}`,
      );
    }
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("DOWNLOAD_ERROR:notEnoughSpace:")) throw error;
    // Se la lettura dello spazio fallisce, si procede comunque.
  }
}

/** Rimuove i `.download-partial` dei modelli già installati (doppia copia). */
export async function cleanupStaleModelPartials(): Promise<void> {
  for (const model of LOCAL_MODELS) {
    const partial = new File(Paths.document, `${model.filename}.download-partial`);
    const installed = modelFile(model.id);
    try {
      if (partial.exists && installed.exists) removeIfPresent(partial);
    } catch {
      // Pulizia best-effort.
    }
  }
}

export async function downloadLocalModel(
  modelId: LocalModelId,
  onProgress?: (progress: ModelDownloadProgress) => void,
): Promise<void> {
  if (modelId === "personal") {
    throw new Error("DOWNLOAD_ERROR:personalImport");
  }
  if (activeDownloads.has(modelId)) {
    throw new Error("DOWNLOAD_ERROR:alreadyRunning");
  }

  const model = getLocalModelOption(modelId);
  const directory = new Directory(Paths.document);
  if (!directory.exists) directory.create({ intermediates: true });

  // Modelli grandi (> 2 GiB, in pratica quelli sopra i 4 GB): streaming con
  // ripresa e una sola copia su disco. Niente DownloadTask nativo/digest.
  if (model.bytes > LARGE_MODEL_STREAMING_THRESHOLD) {
    await assertEnoughFreeSpace(model.bytes, model.label);
    const controller = new AbortController();
    activeStreamingControllers.set(modelId, controller);
    try {
      const downloaded = await downloadModelStreaming({
        url: model.downloadUrl,
        fileName: model.filename,
        expectedBytes: model.bytes,
        expectedSha256: model.sha256,
        label: model.label,
        signal: controller.signal,
        onProgress,
      });
      const marker = verificationFile(modelId);
      await marker.write(`${model.sha256}\n`);
      const installedInfo = downloaded.info();
      if (typeof installedInfo.modificationTime === "number") {
        verifiedFileSnapshots.set(downloaded.uri, {
          size: installedInfo.size ?? model.bytes,
          modificationTime: installedInfo.modificationTime,
        });
      }
      return;
    } finally {
      activeStreamingControllers.delete(modelId);
    }
  }

  const destination = modelFile(modelId);
  const temporaryFile = new File(
    Paths.document,
    `${model.filename}.download-partial`,
  );
  removeIfPresent(temporaryFile);

  const task = new DownloadTask(model.downloadUrl, temporaryFile, {
    onProgress: ({ bytesWritten, totalBytes }) => {
      onProgress?.({
        bytesWritten,
        totalBytes,
        percent:
          totalBytes > 0
            ? Math.max(0, Math.min(100, (bytesWritten / totalBytes) * 100))
            : null,
      });
    },
  });
  activeDownloads.set(modelId, task);

  try {
    const downloadedFile = await task.downloadAsync();
    if (!downloadedFile) {
      throw new Error("DOWNLOAD_ERROR:paused");
    }

    const downloadedSize = downloadedFile.info().size;
    if (downloadedSize !== model.bytes) {
      throw new Error(
        `DOWNLOAD_ERROR:invalidSize:${model.label}:${downloadedSize ?? 0}:${model.bytes}`,
      );
    }

    const actualHash = await downloadedFile.digest("SHA-256");
    if (actualHash.toLowerCase() !== model.sha256.toLowerCase()) {
      throw new Error(`DOWNLOAD_ERROR:shaFailed:${model.label}`);
    }

    await downloadedFile.move(destination, { overwrite: true });
    const marker = verificationFile(modelId);
    await marker.write(`${model.sha256}\n`);
    const installedInfo = destination.info();
    if (typeof installedInfo.modificationTime === "number") {
      verifiedFileSnapshots.set(destination.uri, {
        size: installedInfo.size ?? model.bytes,
        modificationTime: installedInfo.modificationTime,
      });
    }
  } catch (error) {
    removeIfPresent(temporaryFile);
    throw error;
  } finally {
    activeDownloads.delete(modelId);
    task.release();
  }
}

export function cancelLocalModelDownload(modelId: LocalModelId): void {
  activeDownloads.get(modelId)?.cancel();
  activeStreamingControllers.get(modelId)?.abort();
}

export async function removeLocalModel(modelId: LocalModelId): Promise<void> {
  if (modelId === "personal") {
    throw new Error("DOWNLOAD_ERROR:managePersonal");
  }
  if (activeDownloads.has(modelId) || activeStreamingControllers.has(modelId)) {
    throw new Error("DOWNLOAD_ERROR:cancelFirst");
  }
  removeIfPresent(modelFile(modelId));
  removeIfPresent(verificationFile(modelId));
  verifiedFileSnapshots.delete(modelFile(modelId).uri);
}
