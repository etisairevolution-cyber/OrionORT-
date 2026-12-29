import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  createContext,
  createElement,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import { LOCALES_DATA } from "./locales-data";

export type AppLocaleCode =
  | "en" | "es" | "zh" | "fr" | "ar" | "pt" | "ru" | "de" | "hi" | "id"
  | "ja" | "ko" | "sw" | "tr" | "vi" | "it" | "bn" | "ur" | "fa" | "tl"
  | "pl" | "nl" | "ta" | "th" | "pcm";

export interface AppLocale {
  code: AppLocaleCode;
  /** Nome in inglese della lingua. */
  englishName: string;
  /** Nome nativo (endonomo), mostrato nella lista. */
  nativeName: string;
  flag: string;
  /** Direzione del testo: "rtl" per arabo, persiano e urdu. */
  dir: "ltr" | "rtl";
  /** Istruzione di prompt per chiedere al modello di rispondere in questa lingua. */
  promptName: string;
}

export const APP_LOCALES: readonly AppLocale[] = [
  { code: "en", englishName: "English", nativeName: "English", flag: "🇬🇧", dir: "ltr", promptName: "English" },
  { code: "es", englishName: "Spanish", nativeName: "Español", flag: "🇪🇸", dir: "ltr", promptName: "Spanish (Español)" },
  { code: "zh", englishName: "Mandarin Chinese", nativeName: "中文（简体）", flag: "🇨🇳", dir: "ltr", promptName: "Simplified Chinese (中文)" },
  { code: "fr", englishName: "French", nativeName: "Français", flag: "🇫🇷", dir: "ltr", promptName: "French (Français)" },
  { code: "ar", englishName: "Arabic", nativeName: "العربية", flag: "🇸🇦", dir: "rtl", promptName: "Arabic (العربية)" },
  { code: "pt", englishName: "Portuguese", nativeName: "Português", flag: "🇧🇷", dir: "ltr", promptName: "Portuguese (Português)" },
  { code: "ru", englishName: "Russian", nativeName: "Русский", flag: "🇷🇺", dir: "ltr", promptName: "Russian (Русский)" },
  { code: "de", englishName: "German", nativeName: "Deutsch", flag: "🇩🇪", dir: "ltr", promptName: "German (Deutsch)" },
  { code: "hi", englishName: "Hindi", nativeName: "हिन्दी", flag: "🇮🇳", dir: "ltr", promptName: "Hindi (हिन्दी)" },
  { code: "id", englishName: "Indonesian", nativeName: "Bahasa Indonesia", flag: "🇮🇩", dir: "ltr", promptName: "Indonesian (Bahasa Indonesia)" },
  { code: "ja", englishName: "Japanese", nativeName: "日本語", flag: "🇯🇵", dir: "ltr", promptName: "Japanese (日本語)" },
  { code: "ko", englishName: "Korean", nativeName: "한국어", flag: "🇰🇷", dir: "ltr", promptName: "Korean (한국어)" },
  { code: "sw", englishName: "Swahili", nativeName: "Kiswahili", flag: "🇰🇪", dir: "ltr", promptName: "Swahili (Kiswahili)" },
  { code: "tr", englishName: "Turkish", nativeName: "Türkçe", flag: "🇹🇷", dir: "ltr", promptName: "Turkish (Türkçe)" },
  { code: "vi", englishName: "Vietnamese", nativeName: "Tiếng Việt", flag: "🇻🇳", dir: "ltr", promptName: "Vietnamese (Tiếng Việt)" },
  { code: "it", englishName: "Italian", nativeName: "Italiano", flag: "🇮🇹", dir: "ltr", promptName: "Italian (Italiano)" },
  { code: "bn", englishName: "Bengali", nativeName: "বাংলা", flag: "🇧🇩", dir: "ltr", promptName: "Bengali (বাংলা)" },
  { code: "ur", englishName: "Urdu", nativeName: "اردو", flag: "🇵🇰", dir: "rtl", promptName: "Urdu (اردو)" },
  { code: "fa", englishName: "Persian", nativeName: "فارسی", flag: "🇮🇷", dir: "rtl", promptName: "Persian (فارسی)" },
  { code: "tl", englishName: "Tagalog", nativeName: "Tagalog", flag: "🇵🇭", dir: "ltr", promptName: "Tagalog" },
  { code: "pl", englishName: "Polish", nativeName: "Polski", flag: "🇵🇱", dir: "ltr", promptName: "Polish (Polski)" },
  { code: "nl", englishName: "Dutch", nativeName: "Nederlands", flag: "🇳🇱", dir: "ltr", promptName: "Dutch (Nederlands)" },
  { code: "ta", englishName: "Tamil", nativeName: "தமிழ்", flag: "🇱🇰", dir: "ltr", promptName: "Tamil (தமிழ்)" },
  { code: "th", englishName: "Thai", nativeName: "ไทย", flag: "🇹🇭", dir: "ltr", promptName: "Thai (ไทย)" },
  { code: "pcm", englishName: "Nigerian Pidgin", nativeName: "Naijá", flag: "🇳🇬", dir: "ltr", promptName: "Nigerian Pidgin (Naijá)" },
];

const LOCALE_STORAGE_KEY = "orionort.locale.v1";
const LOCALE_CODES = new Set<string>(APP_LOCALES.map((locale) => locale.code));

type LocaleDictionary = Record<string, string>;
const DICTIONARIES = LOCALES_DATA as unknown as Record<string, LocaleDictionary>;

export function getAppLocale(code: string | null | undefined): AppLocale {
  return (
    APP_LOCALES.find((locale) => locale.code === code) ??
    APP_LOCALES.find((locale) => locale.code === "en")!
  );
}

/** Mappa una lingua di sistema (es. "it", "pt-BR") su una delle 25 lingue supportate. */
export function matchDeviceLocale(languageCode: string | null | undefined): AppLocaleCode {
  const base = (languageCode ?? "").toLowerCase().split(/[-_]/)[0] ?? "";
  if (LOCALE_CODES.has(base)) return base as AppLocaleCode;
  if (base === "nb" || base === "nn") return "en";
  return "en";
}

/**
 * Lingua iniziale al primo avvio: quella del dispositivo se è tra le 25
 * supportate, altrimenti inglese (scelta di prodotto: prima apertura in inglese).
 */
export function resolveInitialLocale(): AppLocaleCode {
  // Richiesta di prodotto: alla prima apertura l'app appare in inglese.
  // La lingua scelta nel Profilo viene salvata e ripristinata da LanguageProvider.
  return "en";
}

export function restoreLocaleCode(savedValue: string | null): AppLocaleCode {
  if (savedValue && LOCALE_CODES.has(savedValue)) {
    return savedValue as AppLocaleCode;
  }
  return resolveInitialLocale();
}

export function translate(
  locale: AppLocaleCode,
  key: string,
  params?: Record<string, string | number>,
): string {
  const template =
    DICTIONARIES[locale]?.[key] ?? DICTIONARIES.en?.[key] ?? key;
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (_match, name: string) =>
    params[name] !== undefined ? String(params[name]) : `{${name}}`,
  );
}

/** Istruzione da aggiungere al system prompt perché il modello risponda nella lingua scelta. */
export function getReplyLanguageInstruction(locale: AppLocaleCode): string {
  const { promptName } = getAppLocale(locale);
  return `Reply in ${promptName}, unless the user explicitly asks for another language.`;
}

const SCRIPT_RANGES: Array<{ code: AppLocaleCode; pattern: RegExp }> = [
  { code: "zh", pattern: /[\u4e00-\u9fff]/ },
  { code: "ja", pattern: /[\u3040-\u30ff]/ },
  { code: "ko", pattern: /[\uac00-\ud7af]/ },
  { code: "ar", pattern: /[\u0600-\u06ff]/ },
  { code: "hi", pattern: /[\u0900-\u097f]/ },
  { code: "bn", pattern: /[\u0980-\u09ff]/ },
  { code: "ta", pattern: /[\u0b80-\u0bff]/ },
  { code: "th", pattern: /[\u0e00-\u0e7f]/ },
  { code: "ru", pattern: /[\u0400-\u04ff]/ },
];

/**
 * Lingua in cui il modello deve rispondere: quella dell'ULTIMO messaggio
 * dell'utente (bug segnalato: utente in italiano con app in inglese
 * mandava in confusione i modelli con ragionamento). Se il testo e'
 * troppo corto o ambiguo, si ricade sulla lingua dell'app.
 */
export function detectUserLanguageCode(
  text: string,
  fallback: AppLocaleCode,
): AppLocaleCode {
  const sample = (text ?? "").trim();
  if (sample.length < 4) return fallback;
  for (const { code, pattern } of SCRIPT_RANGES) {
    if (pattern.test(sample)) return code;
  }
  const lower = sample.toLowerCase();
  const wordHits = (words: string[]): number =>
    words.reduce((total, word) => total + (new RegExp(`\\b${word}\\b`).test(lower) ? 1 : 0), 0);
  const scores: Array<[AppLocaleCode, number]> = [
    ["it", wordHits(["il","lo","la","gli","le","di","che","come","cosa","ciao","grazie","perché","sono","ho","sei","una","uno","non","anche","questo","questa"])],
    ["en", wordHits(["the","is","are","what","how","hello","thanks","please","you","this","that","with","from","have","can"])],
    ["es", wordHits(["hola","gracias","cómo","que","los","las","una","por","para","esto","está","quiero"])],
    ["fr", wordHits(["bonjour","merci","comment","les","des","une","pour","avec","vous","est","je"])],
    ["de", wordHits(["hallo","danke","wie","die","das","und","ich","ist","für","mit","ein","eine"])],
    ["pt", wordHits(["olá","obrigado","obrigada","como","o","a","os","as","para","com","isso","você"])],
  ];
  scores.sort((a, b) => b[1] - a[1]);
  const [bestCode, bestScore] = scores[0];
  return bestScore >= 2 ? bestCode : fallback;
}

export function getUserReplyLanguageInstruction(
  userText: string,
  appLocale: AppLocaleCode,
): string {
  const code = detectUserLanguageCode(userText, appLocale);
  const { promptName } = getAppLocale(code);
  return `IMPORTANT LANGUAGE RULE: Reply ONLY in ${promptName}. The user's latest message is written in ${promptName}; ignore the interface language. Do not mix languages.`;
}

interface LanguageContextValue {
  locale: AppLocaleCode;
  appLocale: AppLocale;
  isRTL: boolean;
  t: (key: string, params?: Record<string, string | number>) => string;
  setLocale: (code: AppLocaleCode) => void;
}

const LanguageContext = createContext<LanguageContextValue>({
  locale: "en",
  appLocale: getAppLocale("en"),
  isRTL: false,
  t: (key) => key,
  setLocale: () => undefined,
});

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<AppLocaleCode>(() => resolveInitialLocale());

  useEffect(() => {
    let active = true;
    void AsyncStorage.getItem(LOCALE_STORAGE_KEY)
      .then((saved) => {
        if (active) setLocaleState(restoreLocaleCode(saved));
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const setLocale = useCallback((code: AppLocaleCode) => {
    setLocaleState(code);
    void AsyncStorage.setItem(LOCALE_STORAGE_KEY, code).catch(() => undefined);
  }, []);

  const appLocale = getAppLocale(locale);
  const value: LanguageContextValue = {
    locale,
    appLocale,
    isRTL: appLocale.dir === "rtl",
    t: useCallback(
      (key: string, params?: Record<string, string | number>) =>
        translate(locale, key, params),
      [locale],
    ),
    setLocale,
  };

  return createElement(LanguageContext.Provider, { value }, children);
}

export function useLanguage(): LanguageContextValue {
  return useContext(LanguageContext);
}
