export interface ChatColorPreset {
  id: string;
  label: string;
  color: string;
}

export interface ChatAppearance {
  appBackground: string;
  chatBackground: string;
  appBackgroundImageUri: string | null;
  chatBackgroundImageUri: string | null;
}

export type ChatAppearanceField = keyof ChatAppearance;

export const CHAT_APPEARANCE_STORAGE_KEY = "orionort.chat-appearance.v1";

export const APP_BACKGROUND_PRESETS: readonly ChatColorPreset[] = [
  { id: "midnight", label: "Notte", color: "#090F1B" },
  { id: "graphite", label: "Grafite", color: "#11151D" },
  { id: "ocean", label: "Oceano", color: "#081A25" },
  { id: "plum", label: "Prugna", color: "#191326" },
  { id: "forest", label: "Bosco", color: "#102019" },
];

export const CHAT_BACKGROUND_PRESETS: readonly ChatColorPreset[] = [
  { id: "slate", label: "Ardesia", color: "#0B1220" },
  { id: "deep-blue", label: "Blu notte", color: "#102033" },
  { id: "indigo", label: "Indaco", color: "#191629" },
  { id: "pine", label: "Verde pino", color: "#10231D" },
  { id: "umber", label: "Terra", color: "#241810" },
];

export const DEFAULT_CHAT_APPEARANCE: ChatAppearance = {
  appBackground: APP_BACKGROUND_PRESETS[0].color,
  chatBackground: CHAT_BACKGROUND_PRESETS[0].color,
  appBackgroundImageUri: null,
  chatBackgroundImageUri: null,
};

function includesPreset(
  presets: readonly ChatColorPreset[],
  value: unknown,
): value is string {
  return (
    typeof value === "string" &&
    presets.some((preset) => preset.color === value)
  );
}

function restorePrivateImageUri(value: unknown): string | null {
  return typeof value === "string" && value.startsWith("file://") ? value : null;
}

export function restoreChatAppearance(
  savedValue: string | null,
): ChatAppearance {
  if (!savedValue) return DEFAULT_CHAT_APPEARANCE;

  try {
    const parsed: unknown = JSON.parse(savedValue);
    if (!parsed || typeof parsed !== "object") return DEFAULT_CHAT_APPEARANCE;

    const stored = parsed as Record<string, unknown>;
    return {
      appBackground: includesPreset(
        APP_BACKGROUND_PRESETS,
        stored.appBackground,
      )
        ? stored.appBackground
        : DEFAULT_CHAT_APPEARANCE.appBackground,
      chatBackground: includesPreset(
        CHAT_BACKGROUND_PRESETS,
        stored.chatBackground,
      )
        ? stored.chatBackground
        : DEFAULT_CHAT_APPEARANCE.chatBackground,
      appBackgroundImageUri: restorePrivateImageUri(
        stored.appBackgroundImageUri,
      ),
      chatBackgroundImageUri: restorePrivateImageUri(
        stored.chatBackgroundImageUri,
      ),
    };
  } catch {
    return DEFAULT_CHAT_APPEARANCE;
  }
}
