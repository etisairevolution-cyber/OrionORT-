import AsyncStorage from "@react-native-async-storage/async-storage";
import * as FileSystem from "expo-file-system/legacy";

import {
  decodeBase64,
  hasGgufMagicBytes,
  normalizeGgufFileName,
} from "./gguf-format";

export interface PersonalAssistant {
  id: string;
  name: string;
  originalFileName: string;
  uri: string;
  bytes: number;
  importedAt: number;
  /**
   * `true` quando il modello è collegato al file originale sul telefono
   * (nessuna seconda copia da 5 GB): l'app usa direttamente quel file.
   * `false`/assente = copia privata storica dentro l'app.
   */
  linkedToOriginal?: boolean;
  /** URI originale (Downloads/Documenti) quando collegato senza copia. */
  sourceUri?: string;
}

const ASSISTANTS_KEY = "orionort.personal-assistants.v1";
const ACTIVE_ASSISTANT_KEY = "orionort.personal-assistants.active.v1";
const PERSONAL_DIRECTORY = FileSystem.documentDirectory
  ? `${FileSystem.documentDirectory}orionort-personal-models/`
  : null;

function createId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function getReportedFileSize(info: unknown): number | undefined {
  if (typeof info !== "object" || info === null) return undefined;
  const size = (info as { size?: unknown }).size;
  return typeof size === "number" ? size : undefined;
}

async function readStoredAssistants(): Promise<PersonalAssistant[]> {
  try {
    const raw = await AsyncStorage.getItem(ASSISTANTS_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is PersonalAssistant =>
      Boolean(
        item &&
          typeof item.id === "string" &&
          typeof item.name === "string" &&
          typeof item.uri === "string" &&
          typeof item.bytes === "number",
      ),
    );
  } catch {
    return [];
  }
}

async function saveAssistants(items: PersonalAssistant[]): Promise<void> {
  await AsyncStorage.setItem(ASSISTANTS_KEY, JSON.stringify(items));
}

export async function getPersonalAssistants(): Promise<PersonalAssistant[]> {
  return readStoredAssistants();
}

export async function getActivePersonalAssistant(): Promise<PersonalAssistant | null> {
  const assistants = await readStoredAssistants();
  if (!assistants.length) return null;
  const activeId = await AsyncStorage.getItem(ACTIVE_ASSISTANT_KEY);
  return assistants.find((item) => item.id === activeId) ?? assistants[0] ?? null;
}

export async function getActivePersonalAssistantUri(): Promise<string | null> {
  const assistant = await getActivePersonalAssistant();
  if (!assistant) return null;
  try {
    const info = await FileSystem.getInfoAsync(assistant.uri);
    const size = getReportedFileSize(info);
    if (!info.exists || (typeof size === "number" && size !== assistant.bytes)) return null;
    return assistant.uri;
  } catch {
    return null;
  }
}

export async function importPersonalAssistant(
  sourceUri: string,
  originalFileName: string,
  expectedBytes?: number | null,
): Promise<PersonalAssistant> {
  if (!PERSONAL_DIRECTORY) {
    throw new Error("LOCAL_ERROR:privateStorageUnavailable");
  }
  if (!sourceUri) throw new Error("LOCAL_ERROR:fileInaccessible");

  // Il controllo magic va fatto sui byte grezzi: leggere un GGUF da
  // parecchi GB come stringa UTF-8 poteva bloccare/crashare l'app
  // (bug segnalato: importazione che chiudeva l'app di colpo).
  let headerBytes: Uint8Array;
  try {
    const headerBase64 = await FileSystem.readAsStringAsync(sourceUri, {
      encoding: FileSystem.EncodingType.Base64,
      position: 0,
      length: 4,
    });
    headerBytes = decodeBase64(headerBase64);
  } catch {
    throw new Error("LOCAL_ERROR:fileUnreadable");
  }
  if (!hasGgufMagicBytes(headerBytes)) {
    throw new Error("LOCAL_ERROR:notGguf");
  }
  const storedFileName = normalizeGgufFileName(originalFileName);

  const folderInfo = await FileSystem.getInfoAsync(PERSONAL_DIRECTORY);
  if (!folderInfo.exists) {
    await FileSystem.makeDirectoryAsync(PERSONAL_DIRECTORY, { intermediates: true });
  }

  const id = createId();
  const uri = `${PERSONAL_DIRECTORY}${id}.gguf`;

  // Già presente? Se un assistente con stessa dimensione (e stesso nome
  // file) esiste già, non si crea un'altra copia: si riattiva quello.
  const sourceInfoForDedup = await FileSystem.getInfoAsync(sourceUri).catch(() => null);
  const sourceBytes = getReportedFileSize(sourceInfoForDedup) ?? expectedBytes ?? 0;
  if (sourceBytes > 0) {
    const existing = (await readStoredAssistants()).find(
      (item) =>
        item.bytes === sourceBytes &&
        item.originalFileName.toLowerCase() === storedFileName.toLowerCase(),
    );
    if (existing) {
      if (!(await AsyncStorage.getItem(ACTIVE_ASSISTANT_KEY))) {
        await AsyncStorage.setItem(ACTIVE_ASSISTANT_KEY, existing.id);
      }
      return existing;
    }
  }

  // Niente URI content:// temporanee: Android può revocare l'accesso dopo
  // la chiusura del picker. Il collegamento diretto è sicuro solo per file
  // già nello storage privato dell'app; i file esterni vengono trasferiti.
  const isCachePickerUri =
    sourceUri.includes("/cache/") || sourceUri.includes("cache%2F");
  const isAppPrivateUri = Boolean(
    FileSystem.documentDirectory && sourceUri.startsWith(FileSystem.documentDirectory),
  );
  if (!isCachePickerUri && isAppPrivateUri && sourceBytes > 0) {
    const assistant: PersonalAssistant = {
      id,
      name: storedFileName.replace(/\.gguf$/i, "").trim() || "Modello personale",
      originalFileName: storedFileName,
      uri: sourceUri,
      sourceUri,
      linkedToOriginal: true,
      bytes: sourceBytes,
      importedAt: Date.now(),
    };
    const current = await readStoredAssistants();
    await saveAssistants([assistant, ...current]);
    if (!(await AsyncStorage.getItem(ACTIVE_ASSISTANT_KEY))) {
      await AsyncStorage.setItem(ACTIVE_ASSISTANT_KEY, assistant.id);
    }
    return assistant;
  }

  try {
    // Quando DocumentPicker ha materializzato il file in cache, moveAsync
    // elimina la copia temporanea dopo il trasferimento. Se il provider non
    // consente il move, il fallback copia comunque senza leggere il GGUF in
    // una stringa o in un unico buffer JS.
    if (isCachePickerUri) {
      try {
        await FileSystem.moveAsync({ from: sourceUri, to: uri });
      } catch {
        await FileSystem.copyAsync({ from: sourceUri, to: uri });
      }
    } else {
      await FileSystem.copyAsync({ from: sourceUri, to: uri });
    }
    const info = await FileSystem.getInfoAsync(uri);
    const bytes = getReportedFileSize(info) ?? expectedBytes ?? 0;
    if (!info.exists || bytes <= 0) throw new Error("LOCAL_ERROR:ggufCopyEmpty");
    if (typeof expectedBytes === "number" && expectedBytes > 0 && bytes !== expectedBytes) {
      throw new Error("LOCAL_ERROR:ggufCopyIncomplete");
    }

    const assistant: PersonalAssistant = {
      id,
      name: storedFileName.replace(/\.gguf$/i, "").trim() || "Modello personale",
      originalFileName: storedFileName,
      uri,
      bytes,
      importedAt: Date.now(),
    };
    const current = await readStoredAssistants();
    await saveAssistants([assistant, ...current]);
    if (!(await AsyncStorage.getItem(ACTIVE_ASSISTANT_KEY))) {
      await AsyncStorage.setItem(ACTIVE_ASSISTANT_KEY, assistant.id);
    }
    return assistant;
  } catch (error) {
    await FileSystem.deleteAsync(uri, { idempotent: true }).catch(() => undefined);
    throw error;
  }
}

export async function setActivePersonalAssistant(id: string): Promise<void> {
  const assistant = (await readStoredAssistants()).find((item) => item.id === id);
  if (!assistant) throw new Error("LOCAL_ERROR:personalUnavailable");
  await AsyncStorage.setItem(ACTIVE_ASSISTANT_KEY, id);
}

export async function deletePersonalAssistant(id: string): Promise<void> {
  const current = await readStoredAssistants();
  const target = current.find((item) => item.id === id);
  if (!target) return;
  // Se collegato all'originale, si rimuove solo il collegamento:
  // il file dell'utente in Downloads resta intatto.
  if (!target.linkedToOriginal) {
    await FileSystem.deleteAsync(target.uri, { idempotent: true }).catch(() => undefined);
  }
  const remaining = current.filter((item) => item.id !== id);
  await saveAssistants(remaining);
  const activeId = await AsyncStorage.getItem(ACTIVE_ASSISTANT_KEY);
  if (activeId === id) {
    if (remaining[0]) await AsyncStorage.setItem(ACTIVE_ASSISTANT_KEY, remaining[0].id);
    else await AsyncStorage.removeItem(ACTIVE_ASSISTANT_KEY);
  }
}
