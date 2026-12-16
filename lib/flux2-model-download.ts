import { Directory, DownloadTask, File, Paths } from "expo-file-system";

import {
  FLUX2_RUNTIME_COMPONENTS,
  type ImageGeneratorComponent,
} from "./generator-catalog";

export type Flux2RuntimeComponentId =
  (typeof FLUX2_RUNTIME_COMPONENTS)[number]["id"];

export type Flux2DownloadProgress = {
  componentId: Flux2RuntimeComponentId;
  bytesWritten: number;
  totalBytes: number;
  percent: number | null;
};

const activeDownloads = new Map<Flux2RuntimeComponentId, DownloadTask>();
const verifiedFileSnapshots = new Map<
  string,
  { size: number; modificationTime: number }
>();

function getComponent(
  componentId: Flux2RuntimeComponentId,
): ImageGeneratorComponent {
  const component = FLUX2_RUNTIME_COMPONENTS.find(
    (item) => item.id === componentId,
  );
  if (!component) throw new Error("Componente FLUX.2 non trovato.");
  return component;
}

function componentsDirectory(): Directory {
  return new Directory(
    new Directory(Paths.document, "image-generator-models"),
    "flux2-runtime",
  );
}

function componentFile(componentId: Flux2RuntimeComponentId): File {
  return new File(componentsDirectory(), getComponent(componentId).filename);
}

function verificationFile(componentId: Flux2RuntimeComponentId): File {
  const component = getComponent(componentId);
  return new File(
    componentsDirectory(),
    `${component.filename}.sha256`,
  );
}

function removeIfPresent(file: File): void {
  try {
    if (file.exists) file.delete();
  } catch {
    // The next integrity check will reject a partial or stale component.
  }
}

export async function getVerifiedFlux2ComponentFile(
  componentId: Flux2RuntimeComponentId,
): Promise<File | null> {
  const component = getComponent(componentId);
  const file = componentFile(componentId);
  if (!file.exists) return null;

  const info = file.info();
  if (info.size !== component.bytes) {
    verifiedFileSnapshots.delete(file.uri);
    removeIfPresent(file);
    removeIfPresent(verificationFile(componentId));
    return null;
  }

  if (typeof info.modificationTime === "number") {
    const cached = verifiedFileSnapshots.get(file.uri);
    if (
      cached?.size === info.size &&
      cached.modificationTime === info.modificationTime
    ) {
      return file;
    }
  }

  const actualHash = await file.digest("SHA-256");
  if (actualHash.toLowerCase() !== component.sha256.toLowerCase()) {
    verifiedFileSnapshots.delete(file.uri);
    removeIfPresent(file);
    removeIfPresent(verificationFile(componentId));
    return null;
  }

  await verificationFile(componentId).write(`${component.sha256}\n`);
  if (typeof info.modificationTime === "number") {
    verifiedFileSnapshots.set(file.uri, {
      size: info.size ?? component.bytes,
      modificationTime: info.modificationTime,
    });
  }
  return file;
}

export async function getVerifiedFlux2RuntimeFiles(): Promise<
  Partial<Record<Flux2RuntimeComponentId, File>>
> {
  const files: Partial<Record<Flux2RuntimeComponentId, File>> = {};
  for (const component of FLUX2_RUNTIME_COMPONENTS) {
    const file = await getVerifiedFlux2ComponentFile(
      component.id as Flux2RuntimeComponentId,
    );
    if (file) files[component.id as Flux2RuntimeComponentId] = file;
  }
  return files;
}

export async function downloadFlux2RuntimeComponent(
  componentId: Flux2RuntimeComponentId,
  onProgress?: (progress: Flux2DownloadProgress) => void,
): Promise<void> {
  if (activeDownloads.has(componentId)) {
    throw new Error("Il download di questo componente è già in corso.");
  }

  const existing = await getVerifiedFlux2ComponentFile(componentId);
  if (existing) return;

  const component = getComponent(componentId);
  const directory = componentsDirectory();
  if (!directory.exists) directory.create({ intermediates: true });

  const freeBytes = Paths.availableDiskSpace;
  const safetyMargin = 256 * 1024 * 1024;
  if (
    typeof freeBytes === "number" &&
    freeBytes < component.bytes + safetyMargin
  ) {
    throw new Error(
      `Spazio libero insufficiente per ${component.title}: servono almeno ${(component.bytes + safetyMargin) / 1_000_000_000 > 1 ? `${((component.bytes + safetyMargin) / 1_000_000_000).toFixed(2)} GB` : "più spazio"} liberi.`,
    );
  }

  const destination = componentFile(componentId);
  const temporaryFile = new File(
    directory,
    `${component.filename}.download-partial`,
  );
  removeIfPresent(temporaryFile);

  const task = new DownloadTask(component.downloadUrl, temporaryFile, {
    onProgress: ({ bytesWritten, totalBytes }) => {
      onProgress?.({
        componentId,
        bytesWritten,
        totalBytes,
        percent:
          totalBytes > 0
            ? Math.max(0, Math.min(100, (bytesWritten / totalBytes) * 100))
            : null,
      });
    },
  });
  activeDownloads.set(componentId, task);

  try {
    const downloadedFile = await task.downloadAsync();
    if (!downloadedFile) {
      throw new Error("Il download del componente è stato annullato.");
    }

    const downloadedSize = downloadedFile.info().size;
    if (downloadedSize !== component.bytes) {
      throw new Error(
        `Dimensione non valida per ${component.title}: ricevuti ${downloadedSize ?? 0} byte, attesi ${component.bytes}.`,
      );
    }

    const actualHash = await downloadedFile.digest("SHA-256");
    if (actualHash.toLowerCase() !== component.sha256.toLowerCase()) {
      throw new Error(`Il controllo SHA-256 di ${component.title} non è riuscito.`);
    }

    // Each filename includes its pinned upstream revision; this never overwrites
    // the previously catalogued Unsloth Q8_0 model or unrelated user files.
    removeIfPresent(destination);
    await downloadedFile.move(destination, { overwrite: false });
    await verificationFile(componentId).write(`${component.sha256}\n`);

    const installedInfo = destination.info();
    if (typeof installedInfo.modificationTime === "number") {
      verifiedFileSnapshots.set(destination.uri, {
        size: installedInfo.size ?? component.bytes,
        modificationTime: installedInfo.modificationTime,
      });
    }
  } catch (error) {
    removeIfPresent(temporaryFile);
    throw error;
  } finally {
    activeDownloads.delete(componentId);
    task.release();
  }
}

export function cancelFlux2RuntimeComponentDownload(
  componentId: Flux2RuntimeComponentId,
): void {
  activeDownloads.get(componentId)?.cancel();
}

export async function removeFlux2RuntimeComponent(
  componentId: Flux2RuntimeComponentId,
): Promise<void> {
  if (activeDownloads.has(componentId)) {
    throw new Error("Annulla prima il download del componente.");
  }
  removeIfPresent(componentFile(componentId));
  removeIfPresent(verificationFile(componentId));
  verifiedFileSnapshots.delete(componentFile(componentId).uri);
}
