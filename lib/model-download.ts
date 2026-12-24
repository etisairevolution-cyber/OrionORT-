import { Directory, DownloadTask, File, Paths } from "expo-file-system";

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
    super(`${model.label} non è installato. Scaricalo dalla sezione Aggiuntive.`);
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
  const actualHash = await file.digest("SHA-256");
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

export async function downloadLocalModel(
  modelId: LocalModelId,
  onProgress?: (progress: ModelDownloadProgress) => void,
): Promise<void> {
  if (modelId === "personal") {
    throw new Error("Importa i GGUF personali dalla sezione Assistenti personali.");
  }
  if (activeDownloads.has(modelId)) {
    throw new Error("Il download di questo modello è già in corso.");
  }

  const model = getLocalModelOption(modelId);
  const directory = new Directory(Paths.document);
  if (!directory.exists) directory.create({ intermediates: true });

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
      throw new Error("Il download è stato messo in pausa prima di terminare.");
    }

    const downloadedSize = downloadedFile.info().size;
    if (downloadedSize !== model.bytes) {
      throw new Error(
        `Dimensione non valida per ${model.label}: ricevuti ${downloadedSize ?? 0} byte, attesi ${model.bytes}.`,
      );
    }

    const actualHash = await downloadedFile.digest("SHA-256");
    if (actualHash.toLowerCase() !== model.sha256.toLowerCase()) {
      throw new Error(`Il controllo SHA-256 di ${model.label} non è riuscito.`);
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
}

export async function removeLocalModel(modelId: LocalModelId): Promise<void> {
  if (modelId === "personal") {
    throw new Error("Gestisci i GGUF personali dalla sezione Assistenti personali.");
  }
  if (activeDownloads.has(modelId)) {
    throw new Error("Annulla prima il download del modello.");
  }
  removeIfPresent(modelFile(modelId));
  removeIfPresent(verificationFile(modelId));
  verifiedFileSnapshots.delete(modelFile(modelId).uri);
}
