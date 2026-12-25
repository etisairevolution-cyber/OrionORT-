import AsyncStorage from "@react-native-async-storage/async-storage";
import * as FileSystem from "expo-file-system/legacy";

import { hasGgufMagic, normalizeGgufFileName } from "./gguf-format";

export interface PersonalAssistant {
  id: string;
  name: string;
  originalFileName: string;
  uri: string;
  bytes: number;
  importedAt: number;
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
    throw new Error("La memoria locale privata non è disponibile su questo dispositivo.");
  }
  if (!sourceUri) throw new Error("Il file selezionato non è accessibile.");

  let header: string;
  try {
    header = await FileSystem.readAsStringAsync(sourceUri, {
      encoding: "utf8",
      position: 0,
      length: 4,
    });
  } catch {
    throw new Error("Non riesco a leggere il file selezionato. Scarica il GGUF sul telefono e riprova.");
  }
  if (!hasGgufMagic(header)) {
    throw new Error("Il file selezionato non contiene la firma GGUF. Scegli il file GGUF completo, non un .bin, .pt o archivio.");
  }
  const storedFileName = normalizeGgufFileName(originalFileName);

  const folderInfo = await FileSystem.getInfoAsync(PERSONAL_DIRECTORY);
  if (!folderInfo.exists) {
    await FileSystem.makeDirectoryAsync(PERSONAL_DIRECTORY, { intermediates: true });
  }

  const id = createId();
  const uri = `${PERSONAL_DIRECTORY}${id}.gguf`;
  try {
    await FileSystem.copyAsync({ from: sourceUri, to: uri });
    const info = await FileSystem.getInfoAsync(uri);
    const bytes = getReportedFileSize(info) ?? expectedBytes ?? 0;
    if (!info.exists || bytes <= 0) throw new Error("Il file GGUF copiato risulta vuoto o non leggibile.");
    if (typeof expectedBytes === "number" && expectedBytes > 0 && bytes !== expectedBytes) {
      throw new Error("La copia del file GGUF non è completa. Controlla lo spazio disponibile e riprova.");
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
  if (!assistant) throw new Error("Il modello personale selezionato non è più disponibile.");
  await AsyncStorage.setItem(ACTIVE_ASSISTANT_KEY, id);
}

export async function deletePersonalAssistant(id: string): Promise<void> {
  const current = await readStoredAssistants();
  const target = current.find((item) => item.id === id);
  if (!target) return;
  await FileSystem.deleteAsync(target.uri, { idempotent: true }).catch(() => undefined);
  const remaining = current.filter((item) => item.id !== id);
  await saveAssistants(remaining);
  const activeId = await AsyncStorage.getItem(ACTIVE_ASSISTANT_KEY);
  if (activeId === id) {
    if (remaining[0]) await AsyncStorage.setItem(ACTIVE_ASSISTANT_KEY, remaining[0].id);
    else await AsyncStorage.removeItem(ACTIVE_ASSISTANT_KEY);
  }
}
