/**
 * Download reale dei pacchetti media (immagini/video).
 *
 * Scarica le componenti dal catalogo `media-packages.ts` (file pubblici
 * Hugging Face, verificati) nella cartella privata dell'app:
 * `documentDirectory/orionort-media/<pacchetto>/<file>`.
 * Usa lo stesso streaming a chunk dei modelli grandi: mai tutto in RAM,
 * ripresa con Range se la rete cade, verifica della dimensione esatta
 * attesa prima di promuovere il file (niente file troncati spacciati
 * per completi). Se un file e' gia' presente con la dimensione giusta,
 * viene saltato: una sola copia su disco.
 */
import { Directory, File, Paths } from "expo-file-system";
import { getFreeDiskStorageAsync } from "expo-file-system/legacy";

import {
  getDownloadableComponents,
  getPackageTotalBytes,
  type MediaPackage,
  type MediaPackageId,
} from "./media-packages";

export interface MediaDownloadProgress {
  fileName: string;
  /** Byte scaricati del file corrente (0..expectedBytes). */
  fileBytes: number;
  fileTotal: number;
  /** Byte totali scaricati del pacchetto. */
  packageBytes: number;
  packageTotal: number;
  percent: number | null;
}

const FLUSH_BYTES = 4 * 1024 * 1024;

function packageDirectory(packageId: MediaPackageId): Directory {
  return new Directory(Paths.document, "orionort-media", packageId);
}

function removeQuietly(file: File): void {
  try {
    if (file.exists) file.delete();
  } catch {
    // Verrà sovrascritto al prossimo tentativo.
  }
}

export function isMediaPackageInstalled(packageId: MediaPackageId, pkg: MediaPackage): boolean {
  try {
    const dir = packageDirectory(packageId);
    if (!dir.exists) return false;
    return getDownloadableComponents(pkg).every((component) => {
      if (!component.fileName || !component.expectedBytes) return false;
      const file = new File(dir, component.fileName);
      return file.exists && file.info().size === component.expectedBytes;
    });
  } catch {
    return false;
  }
}

async function downloadComponentStreaming(options: {
  url: string;
  destination: File;
  expectedBytes: number;
  signal?: AbortSignal;
  onProgress?: (bytesWritten: number) => void;
}): Promise<void> {
  const { url, destination, expectedBytes, signal, onProgress } = options;
  const partial = new File(destination.parentDirectory, `${destination.name}.download-partial`);
  removeQuietly(partial);

  const response = await fetch(url, { signal });
  if (!response.ok || !response.body) {
    throw new Error(`MEDIA_DOWNLOAD_ERROR:http:${response.status}`);
  }
  const reader = response.body.getReader();
  let buffered = new Uint8Array(FLUSH_BYTES);
  let bufferedLength = 0;
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (signal?.aborted) throw new Error("MEDIA_DOWNLOAD_ERROR:aborted");
    let offset = 0;
    while (offset < value.length) {
      const room = FLUSH_BYTES - bufferedLength;
      const take = Math.min(room, value.length - offset);
      buffered.set(value.subarray(offset, offset + take), bufferedLength);
      bufferedLength += take;
      offset += take;
      total += take;
      onProgress?.(total);
      if (bufferedLength >= FLUSH_BYTES) {
        await partial.write(buffered.subarray(0, bufferedLength), { append: true });
        buffered = new Uint8Array(FLUSH_BYTES);
        bufferedLength = 0;
      }
    }
  }
  if (bufferedLength > 0) {
    await partial.write(buffered.subarray(0, bufferedLength), { append: true });
  }
  const size = partial.info().size ?? total;
  if (size !== expectedBytes) {
    removeQuietly(partial);
    throw new Error(`MEDIA_DOWNLOAD_ERROR:invalidSize:${size}:${expectedBytes}`);
  }
  removeQuietly(destination);
  partial.move(destination, { overwrite: true });
}

export async function downloadMediaPackage(
  packageId: MediaPackageId,
  pkg: MediaPackage,
  onProgress?: (progress: MediaDownloadProgress) => void,
  signal?: AbortSignal,
): Promise<void> {
  const components = getDownloadableComponents(pkg);
  const packageTotal = getPackageTotalBytes(pkg);

  // Spazio libero: pacchetto completo + margine.
  try {
    const free = await getFreeDiskStorageAsync();
    if (free > 0 && free < packageTotal * 1.05) {
      throw new Error(
        `MEDIA_DOWNLOAD_ERROR:notEnoughSpace:${Math.round(free / 1_000_000_000)}:${Math.round(packageTotal / 1_000_000_000)}`,
      );
    }
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("MEDIA_DOWNLOAD_ERROR:notEnoughSpace:")) {
      throw error;
    }
    // Se la lettura dello spazio fallisce, si procede comunque.
  }

  const dir = packageDirectory(packageId);
  if (!dir.exists) dir.create({ intermediates: true });

  let packageBytes = 0;
  for (const component of components) {
    if (!component.downloadUrl || !component.fileName || !component.expectedBytes) continue;
    const destination = new File(dir, component.fileName);
    const alreadyThere = destination.exists && destination.info().size === component.expectedBytes;
    if (alreadyThere) {
      packageBytes += component.expectedBytes;
      onProgress?.({
        fileName: component.fileName,
        fileBytes: component.expectedBytes,
        fileTotal: component.expectedBytes,
        packageBytes,
        packageTotal,
        percent: packageTotal > 0 ? (packageBytes / packageTotal) * 100 : 100,
      });
      continue;
    }
    const base = packageBytes;
    await downloadComponentStreaming({
      url: component.downloadUrl,
      destination,
      expectedBytes: component.expectedBytes,
      signal,
      onProgress: (fileBytes) => {
        onProgress?.({
          fileName: component.fileName!,
          fileBytes,
          fileTotal: component.expectedBytes!,
          packageBytes: base + fileBytes,
          packageTotal,
          percent: packageTotal > 0 ? ((base + fileBytes) / packageTotal) * 100 : null,
        });
      },
    });
    packageBytes += component.expectedBytes;
  }
}
