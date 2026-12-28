import type { AppLocaleCode } from "./i18n";
import { translate } from "./i18n";

type Translator = (
  key: string,
  params?: Record<string, string | number>,
) => string;

/**
 * I moduli non-UI (download modelli) lanciano errori con codici sentinel
 * `DOWNLOAD_ERROR:<code>[:param...]` perché non conoscono la lingua attiva.
 * Questo helper li traduce nella lingua scelta al momento della visualizzazione.
 */
export function localizeErrorMessage(
  error: unknown,
  locale: AppLocaleCode,
  t: Translator,
  fallbackKey = "additional.operationFailed",
): string {
  const raw = error instanceof Error ? error.message : "";
  const localized = localizeSentinel(raw, locale, t);
  if (localized) return localized;
  return raw && !raw.startsWith("DOWNLOAD_ERROR:") && !raw.startsWith("LOCAL_ERROR:")
    ? raw
    : t(fallbackKey);
}

export function localizeSentinel(
  raw: string,
  locale: AppLocaleCode,
  t: Translator,
): string | null {
  if (raw.startsWith("LOCAL_ERROR:")) {
    const key = `localError.${raw.slice("LOCAL_ERROR:".length)}`;
    return translate("en", key) === key ? null : t(key);
  }
  if (!raw.startsWith("DOWNLOAD_ERROR:")) return null;
  const parts = raw.split(":");
  const code = parts[1] ?? "";
  const rest = parts.slice(2);
  const key = `downloadError.${code}`;

  // Verifica che la chiave esista davvero nel dizionario inglese.
  const probe = translate("en", key);
  if (probe === key) return null;

  switch (code) {
    case "notInstalled":
      return t(key, { model: rest.join(":") });
    case "connection":
    case "shaRetry":
    case "emptyResponse":
    case "interrupted":
    case "shaFailed":
      return t(key, { model: rest.join(":") });
    case "serverRejected":
      return t(key, { model: rest[0] ?? "", status: rest[1] ?? "" });
    case "notEnoughSpace":
      return t(key, {
        free: rest[0] ?? "",
        needed: rest[1] ?? "",
        model: rest.slice(2).join(":"),
      });
    case "invalidSize":
      return t(key, {
        model: rest[0] ?? "",
        received: rest[1] ?? "",
        expected: rest[2] ?? "",
      });
    case "invalidSizeResume":
      return t(key, {
        model: rest[0] ?? "",
        received: rest[1] ?? "",
        expected: rest[2] ?? "",
      });
    default:
      return t(key);
  }
}

export function isNotInstalledError(raw: string): boolean {
  return raw.startsWith("DOWNLOAD_ERROR:notInstalled:");
}
