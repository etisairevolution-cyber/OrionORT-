import { Directory, File, Paths } from "expo-file-system";

export const MAX_CHAT_BACKGROUND_BYTES = 10_000_000;
const CHAT_BACKGROUND_DIRECTORY = "chat-backgrounds";

function fileExtension(sourceUri: string, mimeType?: string): string {
  const mimeExtension = mimeType?.split("/")[1]?.split(";")[0]?.toLowerCase();
  if (mimeExtension && /^[a-z0-9]{1,8}$/.test(mimeExtension)) {
    return mimeExtension === "jpeg" ? "jpg" : mimeExtension;
  }
  const lastSegment = sourceUri.split(/[?#]/)[0]?.split("/").pop() ?? "";
  const extension = lastSegment.split(".").pop()?.toLowerCase();
  return extension && /^[a-z0-9]{1,8}$/.test(extension) ? extension : "img";
}

export async function saveChatBackgroundImage(
  sourceUri: string,
  fileSizeHint?: number,
  mimeType?: string,
): Promise<{ uri: string; bytes: number }> {
  const source = new File(sourceUri);
  if (!source.exists) {
    throw new Error("Non riesco ad aprire l’immagine selezionata.");
  }

  const actualSourceBytes = source.info().size;
  const sourceBytes = actualSourceBytes ?? fileSizeHint;
  if (!Number.isSafeInteger(sourceBytes) || !sourceBytes || sourceBytes <= 0) {
    throw new Error("Non riesco a verificare la dimensione dell’immagine.");
  }
  if (sourceBytes > MAX_CHAT_BACKGROUND_BYTES) {
    throw new Error("L’immagine supera il limite massimo di 10 MB.");
  }

  const directory = new Directory(Paths.document, CHAT_BACKGROUND_DIRECTORY);
  if (!directory.exists) {
    directory.create({ intermediates: true });
  }

  const extension = fileExtension(sourceUri, mimeType);
  const name = `background-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extension}`;
  const destination = new File(directory, name);
  await source.copy(destination);

  const copiedBytes = destination.info().size;
  if (copiedBytes !== sourceBytes || copiedBytes > MAX_CHAT_BACKGROUND_BYTES) {
    try {
      destination.delete();
    } catch {
      // Do not retain an oversized or incomplete image if cleanup itself fails.
    }
    throw new Error("La copia dell’immagine non è completa o supera 10 MB.");
  }

  return { uri: destination.uri, bytes: copiedBytes };
}

export function deleteChatBackgroundImage(uri: string | null | undefined): void {
  if (!uri || !uri.startsWith("file:") || !uri.includes(`/${CHAT_BACKGROUND_DIRECTORY}/`)) {
    return;
  }
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch {
    // Removing an old image is best-effort; preferences are still updated.
  }
}
