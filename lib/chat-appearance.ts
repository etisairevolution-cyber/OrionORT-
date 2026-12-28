export interface ChatColorPreset {
  id: string;
  label: string;
  color: string;
}

/**
 * Sfondo UNICO per tutta l'app: un solo colore e una sola foto coprono
 * l'intera schermata (header, area chat e barra di scrittura), senza blocchi.
 * I campi legacy (appBackground/chatBackground separati) restano accettati
 * in lettura per migrare automaticamente le vecchie impostazioni.
 */
export interface ChatAppearance {
  background: string;
  backgroundImageUri: string | null;
  /** @deprecated legacy, mantenuto solo per compatibilità di lettura. */
  appBackground: string;
  /** @deprecated legacy, mantenuto solo per compatibilità di lettura. */
  chatBackground: string;
  /** @deprecated legacy, mantenuto solo per compatibilità di lettura. */
  appBackgroundImageUri: string | null;
  /** @deprecated legacy, mantenuto solo per compatibilità di lettura. */
  chatBackgroundImageUri: string | null;
}

export type ChatAppearanceField =
  | "background"
  | "backgroundImageUri"
  | "appBackground"
  | "chatBackground"
  | "appBackgroundImageUri"
  | "chatBackgroundImageUri";

export const CHAT_APPEARANCE_STORAGE_KEY = "orionort.chat-appearance.v1";

export const BACKGROUND_PRESETS: readonly ChatColorPreset[] = [
  { id: "midnight", label: "Notte", color: "#090F1B" },
  { id: "graphite", label: "Grafite", color: "#11151D" },
  { id: "ocean", label: "Oceano", color: "#081A25" },
  { id: "plum", label: "Prugna", color: "#191326" },
  { id: "forest", label: "Bosco", color: "#102019" },
  { id: "slate", label: "Ardesia", color: "#0B1220" },
  { id: "deep-blue", label: "Blu notte", color: "#102033" },
  { id: "indigo", label: "Indaco", color: "#191629" },
  { id: "pine", label: "Verde pino", color: "#10231D" },
  { id: "umber", label: "Terra", color: "#241810" },
];

/** @deprecated alias legacy: gli sfondi separati non esistono più nell'interfaccia. */
export const APP_BACKGROUND_PRESETS = BACKGROUND_PRESETS;
/** @deprecated alias legacy: gli sfondi separati non esistono più nell'interfaccia. */
export const CHAT_BACKGROUND_PRESETS = BACKGROUND_PRESETS;

export const DEFAULT_CHAT_APPEARANCE: ChatAppearance = {
  background: BACKGROUND_PRESETS[0].color,
  backgroundImageUri: null,
  appBackground: BACKGROUND_PRESETS[0].color,
  chatBackground: BACKGROUND_PRESETS[0].color,
  appBackgroundImageUri: null,
  chatBackgroundImageUri: null,
};

function isPresetColor(value: unknown): value is string {
  return (
    typeof value === "string" &&
    BACKGROUND_PRESETS.some((preset) => preset.color === value)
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
    // Nuovo sfondo unico; in migrazione dai vecchi campi separati
    // (foto chat ha precedenza, poi foto app; colore chat, poi colore app).
    const background = isPresetColor(stored.background)
      ? stored.background
      : isPresetColor(stored.chatBackground)
        ? stored.chatBackground
        : isPresetColor(stored.appBackground)
          ? stored.appBackground
          : DEFAULT_CHAT_APPEARANCE.background;
    const backgroundImageUri =
      restorePrivateImageUri(stored.backgroundImageUri) ??
      restorePrivateImageUri(stored.chatBackgroundImageUri) ??
      restorePrivateImageUri(stored.appBackgroundImageUri);

    return {
      background,
      backgroundImageUri,
      appBackground: background,
      chatBackground: background,
      appBackgroundImageUri: backgroundImageUri,
      chatBackgroundImageUri: backgroundImageUri,
    };
  } catch {
    return DEFAULT_CHAT_APPEARANCE;
  }
}
