import AsyncStorage from "@react-native-async-storage/async-storage";

export const GENERATED_MEDIA_STORAGE_KEY = "orionort.generated-media.v1";

export type GeneratedMediaKind = "image" | "video";

export type GeneratedMediaItem = {
  id: string;
  kind: GeneratedMediaKind;
  uri: string;
  prompt: string;
  createdAt: number;
};

function parseItems(value: string | null): GeneratedMediaItem[] {
  if (!value) return [];
  try {
    const parsed: unknown = JSON.parse(value);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is GeneratedMediaItem =>
        typeof item === "object" &&
        item !== null &&
        typeof (item as GeneratedMediaItem).id === "string" &&
        ((item as GeneratedMediaItem).kind === "image" ||
          (item as GeneratedMediaItem).kind === "video") &&
        typeof (item as GeneratedMediaItem).uri === "string" &&
        typeof (item as GeneratedMediaItem).prompt === "string" &&
        typeof (item as GeneratedMediaItem).createdAt === "number",
    );
  } catch {
    return [];
  }
}

export async function getGeneratedMedia(): Promise<GeneratedMediaItem[]> {
  const items = parseItems(await AsyncStorage.getItem(GENERATED_MEDIA_STORAGE_KEY));
  return items.sort((left, right) => right.createdAt - left.createdAt);
}

export async function addGeneratedMedia(
  item: GeneratedMediaItem,
): Promise<void> {
  const current = parseItems(await AsyncStorage.getItem(GENERATED_MEDIA_STORAGE_KEY));
  const next = [item, ...current.filter((existing) => existing.uri !== item.uri)].slice(
    0,
    500,
  );
  await AsyncStorage.setItem(GENERATED_MEDIA_STORAGE_KEY, JSON.stringify(next));
}

export async function removeGeneratedMedia(id: string): Promise<void> {
  const current = parseItems(await AsyncStorage.getItem(GENERATED_MEDIA_STORAGE_KEY));
  await AsyncStorage.setItem(
    GENERATED_MEDIA_STORAGE_KEY,
    JSON.stringify(current.filter((item) => item.id !== id)),
  );
}
