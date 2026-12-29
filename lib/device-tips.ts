/**
 * Consigli: verifica se il telefono riesce a supportare un modello AI
 * importato temporaneamente (senza copiarlo nell'app) senza rischi di
 * surriscaldamento o esaurimento della memoria.
 *
 * Regole conservative:
 * - spazio libero deve superare la dimensione del file con margine;
 * - la dimensione del modello deve stare sotto una soglia prudente
 *   rispetto alla RAM stimata del dispositivo;
 * - modelli molto grandi ricevono sempre un avviso di surriscaldamento
 *   anche quando lo spazio basta.
 */

export interface DeviceInfo {
  /** Nome del dispositivo, se disponibile. */
  deviceName: string | null;
  /** Versione del sistema operativo (Android). */
  osVersion: string | null;
  /** Spazio libero in byte, se rilevato. */
  freeBytes: number | null;
  /** RAM totale stimata in byte, se rilevata (0 = non rilevata). */
  totalRamBytes: number;
  /** Numero di core CPU stimati (0 = non rilevato). */
  cpuCores: number;
  /** Architettura, se disponibile. */
  architecture: string | null;
}

export type CompatibilityLevel = "ok" | "tight" | "no";

export interface CompatibilityVerdict {
  level: CompatibilityLevel;
  /** true quando serve un avviso esplicito di surriscaldamento. */
  heatWarning: boolean;
  /** Ragioni (chiavi i18n) in ordine di importanza. */
  reasonKeys: string[];
}

/** Margine di spazio libero richiesto oltre la dimensione del file. */
export const FREE_SPACE_MARGIN_BYTES = 512 * 1024 * 1024;
/** Oltre questa dimensione il telefono si surriscalda facilmente. */
export const HEAT_WARNING_BYTES = 4 * 1024 * 1024 * 1024;
/** Oltre questa dimensione il verdetto e' sempre "no" su telefono. */
export const HARD_LIMIT_BYTES = 8 * 1024 * 1024 * 1024;

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return "0 B";
  if (bytes >= 1_000_000_000) return `${(bytes / 1_000_000_000).toFixed(2)} GB`;
  if (bytes >= 1_000_000) return `${(bytes / 1_000_000).toFixed(1)} MB`;
  if (bytes >= 1_000) return `${(bytes / 1_000).toFixed(0)} KB`;
  return `${Math.floor(bytes)} B`;
}

/**
 * Valuta un file modello (solo dimensione: il file NON viene copiato
 * nell'app) rispetto alle specifiche del telefono.
 */
export function evaluateModelCompatibility(
  modelBytes: number,
  device: Pick<DeviceInfo, "freeBytes" | "totalRamBytes">,
): CompatibilityVerdict {
  const reasons: string[] = [];
  const heatWarning = modelBytes >= HEAT_WARNING_BYTES;

  if (!Number.isFinite(modelBytes) || modelBytes <= 0) {
    return { level: "no", heatWarning: false, reasonKeys: ["tips.reasonUnknownSize"] };
  }

  if (device.freeBytes !== null && device.freeBytes < modelBytes + FREE_SPACE_MARGIN_BYTES) {
    reasons.push("tips.reasonNoSpace");
    return { level: "no", heatWarning, reasonKeys: reasons };
  }

  if (modelBytes >= HARD_LIMIT_BYTES) {
    reasons.push("tips.reasonTooLarge");
    if (heatWarning) reasons.push("tips.reasonHeat");
    return { level: "no", heatWarning, reasonKeys: reasons };
  }

  // RAM: se nota, il modello (quantizzato) deve stare in ~60% della RAM.
  if (device.totalRamBytes > 0) {
    if (modelBytes > device.totalRamBytes * 0.6) {
      reasons.push("tips.reasonNoRam");
      return { level: "no", heatWarning, reasonKeys: reasons };
    }
    if (modelBytes > device.totalRamBytes * 0.4) {
      reasons.push("tips.reasonTightRam");
      if (heatWarning) reasons.push("tips.reasonHeat");
      return { level: "tight", heatWarning, reasonKeys: reasons };
    }
  }

  if (heatWarning) {
    reasons.push("tips.reasonHeat");
    return { level: "tight", heatWarning, reasonKeys: reasons };
  }

  reasons.push("tips.reasonOk");
  return { level: "ok", heatWarning: false, reasonKeys: reasons };
}

/**
 * Stima prudente della RAM totale dal nome/modello del dispositivo,
 * quando Android non espone il valore (nessun permesso speciale:
 * expo-constants legge solo informazioni pubbliche del telefono).
 * Restituisce 0 se il modello non e' riconosciuto: in quel caso la UI
 * mostra "non rilevata" e il verdetto usa solo spazio e dimensione.
 */
export function estimateRamFromDeviceName(deviceName: string | null): number {
  if (!deviceName) return 0;
  const name = deviceName.toLowerCase();
  const GB = 1024 * 1024 * 1024;
  const table: Array<[string[], number]> = [
    [["iphone 15 pro max", "iphone 14 pro max", "galaxy s24 ultra", "galaxy s23 ultra", "pixel 8 pro", "pixel 9 pro"], 12 * GB],
    [["iphone 15 pro", "iphone 14 pro", "galaxy s24", "galaxy s23", "pixel 8", "pixel 9", "oneplus 12"], 8 * GB],
    [["iphone 13", "iphone 12", "galaxy s22", "galaxy a54", "galaxy a55", "pixel 7", "pixel 6a"], 8 * GB],
    [["galaxy a34", "galaxy a33", "redmi note 13", "redmi note 12", "poco x6", "moto g84"], 8 * GB],
    [["galaxy a14", "galaxy a24", "redmi 13", "redmi 12", "poco m6", "moto g14"], 4 * GB],
    [["galaxy a04", "galaxy a03", "redmi 10a", "moto e13"], 3 * GB],
  ];
  for (const [needles, bytes] of table) {
    if (needles.some((needle) => name.includes(needle))) return bytes;
  }
  return 0;
}
