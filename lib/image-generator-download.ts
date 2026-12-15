import { Directory, DownloadTask, File, Paths } from "expo-file-system";

import {
  IMAGE_GENERATOR_MODELS,
  type ImageGeneratorModel,
} from "./generator-catalog";

export type ImageGeneratorDownloadProgress = {
  bytesWritten: number;
  totalBytes: number;
  percent: number | null;
};

export type ImageGeneratorModelId = (typeof IMAGE_GENERATOR_MODELS)[number]["id"];

const activeDownloads = new Map<ImageGeneratorModelId, DownloadTask>();
const verifiedFileSnapshots = new Map<
  string,
  { size: number; modificationTime: number }
>();

function getModel(modelId: ImageGeneratorModelId): ImageGeneratorModel {
  const model = IMAGE_GENERATOR_MODELS.find((item) => item.id === modelId);
  if (!model) throw new Error("Modello generatore non trovato.");
  return model;
}

function imageModelsDirectory(): Directory {
  return new Directory(Paths.document, "image-generator-models");
}

function modelFile(modelId: ImageGeneratorModelId): File {
  return new File(imageModelsDirectory(), getModel(modelId).filename);
}

function verificationFile(modelId: ImageGeneratorModelId): File {
  const model = getModel(modelId);
  return new File(imageModelsDirectory(), `${model.filename}.sha256`);
}

function removeIfPresent(file: File): void {
  try {
    if (file.exists) file.delete();
  } catch {
    // A later integrity check will reject any leftover partial file.
  }
}

export async function getVerifiedImageGeneratorModelFile(
  modelId: ImageGeneratorModelId,
): Promise<File | null> {
  const model = getModel(modelId);
  const file = modelFile(modelId);
  if (!file.exists) return null;

  const info = file.info();
  if (info.size !== model.bytes) {
    verifiedFileSnapshots.delete(file.uri);
    removeIfPresent(file);
    removeIfPresent(verificationFile(modelId));
    return null;
  }

  if (typeof info.modificationTime === "number") {
    const cached = verifiedFileSnapshots.get(file.uri);
    if (cached?.size === info.size && cached.modificationTime === info.modificationTime) {
      return file;
    }
  }

  const actualHash = await file.digest("SHA-256");
  if (actualHash.toLowerCase() !== model.sha256.toLowerCase()) {
    verifiedFileSnapshots.delete(file.uri);
    removeIfPresent(file);
    removeIfPresent(verificationFile(modelId));
    return null;
  }

  await verificationFile(modelId).write(`${model.sha256}\n`);
  if (typeof info.modificationTime === "number") {
    verifiedFileSnapshots.set(file.uri, {
      size: info.size ?? model.bytes,
      modificationTime: info.modificationTime,
    });
  }
  return file;
}

export async function downloadImageGeneratorModel(
  modelId: ImageGeneratorModelId,
  onProgress?: (progress: ImageGeneratorDownloadProgress) => void,
): Promise<void> {
  if (activeDownloads.has(modelId)) {
    throw new Error("Il download di questo modello è già in corso.");
  }

  const model = getModel(modelId);
  const directory = imageModelsDirectory();
  if (!directory.exists) directory.create({ intermediates: true });

  const destination = modelFile(modelId);
  const temporaryFile = new File(directory, `${model.filename}.download-partial`);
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
      throw new Error("Il download è stato annullato prima di terminare.");
    }

    const downloadedSize = downloadedFile.info().size;
    if (downloadedSize !== model.bytes) {
      throw new Error(
        `Dimensione non valida per ${model.title}: ricevuti ${downloadedSize ?? 0} byte, attesi ${model.bytes}.`,
      );
    }

    const actualHash = await downloadedFile.digest("SHA-256");
    if (actualHash.toLowerCase() !== model.sha256.toLowerCase()) {
      throw new Error(`Il controllo SHA-256 di ${model.title} non è riuscito.`);
    }

    await downloadedFile.move(destination, { overwrite: true });
    await verificationFile(modelId).write(`${model.sha256}\n`);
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

export function cancelImageGeneratorModelDownload(
  modelId: ImageGeneratorModelId,
): void {
  activeDownloads.get(modelId)?.cancel();
}

export async function removeImageGeneratorModel(
  modelId: ImageGeneratorModelId,
): Promise<void> {
  if (activeDownloads.has(modelId)) {
    throw new Error("Annulla prima il download del modello.");
  }
  removeIfPresent(modelFile(modelId));
  removeIfPresent(verificationFile(modelId));
  verifiedFileSnapshots.delete(modelFile(modelId).uri);
}
