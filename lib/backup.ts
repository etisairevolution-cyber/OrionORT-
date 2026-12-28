import AsyncStorage from "@react-native-async-storage/async-storage";
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";

import { AI_MEMORY_STORAGE_KEY, CHAT_HISTORY_STORAGE_KEY } from "./ai-memory";
import { CHAT_APPEARANCE_STORAGE_KEY } from "./chat-appearance";
import { CREDITS_STORAGE_KEY } from "./credits";
import { MODEL_SELECTION_STORAGE_KEY } from "./model-catalog";

/**
 * Backup OrionORT: un unico pacchetto JSON con conversazioni, memoria AI,
 * aspetto e selezione del modello. Pensato per essere trasportato tra due
 * telefoni collegati con cavo USB-C (o USB): lo si invia con il foglio di
 * condivisione di sistema verso l'altro dispositivo / un'app di trasferimento,
 * oppure lo si salva come file e lo si importa sull'altro telefono.
 * I modelli GGUF e le foto di sfondo NON sono inclusi: sono file pesanti
 * già presenti sul dispositivo e si scaricano/importano separatamente.
 */

export const BACKUP_FORMAT = "orionort-backup";
export const BACKUP_VERSION = 1;
export const BACKUP_FILE_PREFIX = "orionort-backup";

const BACKUP_STORAGE_KEYS: readonly string[] = [
  CHAT_HISTORY_STORAGE_KEY,
  AI_MEMORY_STORAGE_KEY,
  CHAT_APPEARANCE_STORAGE_KEY,
  MODEL_SELECTION_STORAGE_KEY,
  CREDITS_STORAGE_KEY,
];

export interface OrionBackup {
  format: typeof BACKUP_FORMAT;
  version: typeof BACKUP_VERSION;
  appVersion: string;
  exportedAt: string;
  /** Valori grezzi di AsyncStorage per chiave (JSON già serializzato). */
  storage: Record<string, string>;
}

export function isOrionBackup(value: unknown): value is OrionBackup {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<OrionBackup>;
  return (
    candidate.format === BACKUP_FORMAT &&
    candidate.version === BACKUP_VERSION &&
    !!candidate.storage &&
    typeof candidate.storage === "object"
  );
}

export async function buildBackup(appVersion: string): Promise<OrionBackup> {
  const entries = await Promise.all(
    BACKUP_STORAGE_KEYS.map(async (key) => {
      const value = await AsyncStorage.getItem(key).catch(() => null);
      return [key, value] as const;
    }),
  );
  const storage: Record<string, string> = {};
  for (const [key, value] of entries) {
    if (typeof value === "string" && value.length > 0) storage[key] = value;
  }
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    appVersion,
    exportedAt: new Date().toISOString(),
    storage,
  };
}

export function serializeBackup(backup: OrionBackup): string {
  return JSON.stringify(backup);
}

export function parseBackup(raw: string): OrionBackup {
  const parsed: unknown = JSON.parse(raw);
  if (!isOrionBackup(parsed)) {
    throw new Error("File non valido: non è un backup OrionORT.");
  }
  return parsed;
}

/**
 * Importa il backup fondendo i dati: le conversazioni salvate nel backup
 * vengono aggiunte a quelle già presenti (senza duplicare gli stessi id),
 * così nessuna chat esistente viene cancellata. Memoria, aspetto e
 * selezione modello vengono sostituiti con quelli del backup.
 */
export async function applyBackup(backup: OrionBackup): Promise<void> {
  const { storage } = backup;

  const existingRaw = await AsyncStorage.getItem(CHAT_HISTORY_STORAGE_KEY).catch(
    () => null,
  );
  const merged = mergeChatHistories(existingRaw, storage[CHAT_HISTORY_STORAGE_KEY]);
  if (merged) {
    await AsyncStorage.setItem(CHAT_HISTORY_STORAGE_KEY, merged);
  }

  for (const key of BACKUP_STORAGE_KEYS) {
    if (key === CHAT_HISTORY_STORAGE_KEY) continue;
    const value = storage[key];
    if (typeof value === "string" && value.length > 0) {
      await AsyncStorage.setItem(key, value).catch(() => undefined);
    }
  }
}

function parseHistoryConversations(raw: string | undefined | null): {
  activeId: string | null;
  conversations: Array<Record<string, unknown>>;
} | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (Array.isArray(parsed.conversations)) {
      return {
        activeId:
          typeof parsed.activeConversationId === "string"
            ? parsed.activeConversationId
            : null,
        conversations: parsed.conversations as Array<Record<string, unknown>>,
      };
    }
    // Formato compatto (v1): { v, a, c: [...] }
    if (Array.isArray(parsed.c)) {
      return {
        activeId: typeof parsed.a === "string" ? parsed.a : null,
        conversations: parsed.c as Array<Record<string, unknown>>,
      };
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Unisce due cronologie serializzate (formato lungo v2): tiene le
 * conversazioni esistenti e aggiunge quelle del backup con id nuovo.
 * Ritorna null se nessuno dei due lati è leggibile.
 */
export function mergeChatHistories(
  existingRaw: string | null,
  incomingRaw: string | undefined,
): string | null {
  const existing = parseHistoryConversations(existingRaw);
  const incoming = parseHistoryConversations(incomingRaw);
  if (!incoming) return existingRaw;
  if (!existing) return incomingRaw ?? null;

  const knownIds = new Set(
    existing.conversations.map((conversation) => String(conversation.id ?? "")),
  );
  const imported = incoming.conversations.filter(
    (conversation) => !knownIds.has(String(conversation.id ?? "")),
  );
  const conversations = [...existing.conversations, ...imported];
  return JSON.stringify({
    version: 2,
    activeConversationId: existing.activeId ?? conversations[0]?.id ?? "",
    conversations,
  });
}

function backupFileName(date = new Date()): string {
  const pad = (value: number) => (value < 10 ? `0${value}` : `${value}`);
  const stamp = `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-${pad(date.getHours())}${pad(date.getMinutes())}`;
  return `${BACKUP_FILE_PREFIX}-${stamp}.json`;
}

async function writeBackupFile(backup: OrionBackup): Promise<string> {
  const directory = FileSystem.cacheDirectory ?? FileSystem.documentDirectory;
  if (!directory) throw new Error("Archiviazione non disponibile.");
  const fileUri = `${directory}${backupFileName()}`;
  await FileSystem.writeAsStringAsync(fileUri, serializeBackup(backup));
  return fileUri;
}

/**
 * "Avvia backup": crea il pacchetto e lo consegna al foglio di condivisione
 * di Android (invio diretto all'altro telefono collegato con cavo USB-C,
 * app di trasferimento file, e-mail, ecc.).
 * Ritorna "sent" se l'utente ha completato l'invio, "cancelled" se ha annullato.
 */
export async function startCableBackup(
  appVersion: string,
): Promise<"sent" | "cancelled" | "unavailable"> {
  const available = await Sharing.isAvailableAsync().catch(() => false);
  if (!available) return "unavailable";
  const backup = await buildBackup(appVersion);
  const fileUri = await writeBackupFile(backup);
  await Sharing.shareAsync(fileUri, {
    mimeType: "application/json",
    dialogTitle: "Avvia backup OrionORT",
    UTI: "public.json",
  });
  return "sent";
}

/** Esporta solo il file di backup sul dispositivo (per copiarlo poi via cavo/USB). */
export async function exportBackupFile(appVersion: string): Promise<string> {
  const backup = await buildBackup(appVersion);
  return writeBackupFile(backup);
}

/** Sceglie un file di backup dal dispositivo e lo importa. */
export async function pickAndImportBackup(): Promise<"imported" | "cancelled"> {
  const result = await DocumentPicker.getDocumentAsync({
    type: "application/json",
    copyToCacheDirectory: true,
  });
  if (result.canceled || !result.assets?.[0]) return "cancelled";
  const asset = result.assets[0];
  const raw = await FileSystem.readAsStringAsync(asset.uri);
  const backup = parseBackup(raw);
  await applyBackup(backup);
  return "imported";
}
