/**
 * Credito giornaliero intelligente di OrionORT.
 *
 * - 50 crediti al giorno (= 1500 crediti/mese come tetto mensile).
 * - Il consumo è "intelligente": dipende dal costo reale stimato
 *   (lunghezza della richiesta e della risposta, canale locale/API).
 * - I crediti sono un limite di utilizzo equo sul dispositivo: NON sono
 *   valuta, non si acquistano e non si trasferiscono.
 */

export const DAILY_CREDIT_LIMIT = 50;
export const MONTHLY_CREDIT_LIMIT = 1500;

export const CREDITS_STORAGE_KEY = "orionort.credits.v1";

export interface CreditUsageState {
  version: 1;
  /** Giorno corrente "yyyy-mm-dd" (ora locale del dispositivo). */
  day: string;
  usedToday: number;
  /** Mese corrente "yyyy-mm". */
  month: string;
  usedThisMonth: number;
}

export interface CreditCostInput {
  /** Testo inviato dall'utente. */
  userText: string;
  /** Testo generato dal modello (se già disponibile). */
  assistantText?: string;
  /** "local" per i modelli sul telefono, "api" per i provider online. */
  channel: "local" | "api";
}

const BASE_COST_LOCAL = 1;
const BASE_COST_API = 3;

function pad2(value: number): string {
  return value < 10 ? `0${value}` : `${value}`;
}

export function dayKey(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function monthKey(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}`;
}

export function createEmptyCreditUsage(now = new Date()): CreditUsageState {
  return {
    version: 1,
    day: dayKey(now),
    usedToday: 0,
    month: monthKey(now),
    usedThisMonth: 0,
  };
}

/**
 * Ripristina lo stato salvato azzerando i contatori quando cambiano
 * giorno o mese (il credito giornaliero si rinnova a mezzanotte,
 * quello mensile il primo giorno del mese).
 */
export function restoreCreditUsage(
  savedValue: string | null,
  now = new Date(),
): CreditUsageState {
  const fresh = createEmptyCreditUsage(now);
  if (!savedValue) return fresh;
  try {
    const parsed = JSON.parse(savedValue) as Partial<CreditUsageState>;
    const usedToday =
      typeof parsed.usedToday === "number" && Number.isFinite(parsed.usedToday)
        ? Math.max(0, Math.floor(parsed.usedToday))
        : 0;
    const usedThisMonth =
      typeof parsed.usedThisMonth === "number" &&
      Number.isFinite(parsed.usedThisMonth)
        ? Math.max(0, Math.floor(parsed.usedThisMonth))
        : 0;
    return {
      version: 1,
      day: fresh.day,
      usedToday: parsed.day === fresh.day ? usedToday : 0,
      month: fresh.month,
      usedThisMonth: parsed.month === fresh.month ? usedThisMonth : 0,
    };
  } catch {
    return fresh;
  }
}

/**
 * Costo intelligente di un messaggio, in crediti interi (minimo 1).
 * - base più alta per il canale API (costo reale per l'utente);
 * - +1 ogni ~400 caratteri di richiesta e di risposta;
 * - +1 per risposte molto lunghe (> 2000 caratteri), tipiche dei codici.
 */
export function estimateCreditCost(input: CreditCostInput): number {
  const userLength = input.userText.trim().length;
  const assistantLength = (input.assistantText ?? "").trim().length;
  let cost = input.channel === "api" ? BASE_COST_API : BASE_COST_LOCAL;
  cost += Math.floor(userLength / 400);
  cost += Math.floor(assistantLength / 400);
  if (assistantLength > 2000) cost += 1;
  return Math.max(1, cost);
}

export interface CreditBalance {
  usedToday: number;
  usedThisMonth: number;
  remainingToday: number;
  remainingMonth: number;
  /** true se resta almeno 1 credito sia oggi sia questo mese. */
  canUse: boolean;
  /** true quando il credito giornaliero è esaurito (ma quello mensile no). */
  exhaustedToday: boolean;
  exhaustedMonth: boolean;
}

export function getCreditBalance(state: CreditUsageState): CreditBalance {
  const remainingToday = Math.max(0, DAILY_CREDIT_LIMIT - state.usedToday);
  const remainingMonth = Math.max(0, MONTHLY_CREDIT_LIMIT - state.usedThisMonth);
  return {
    usedToday: state.usedToday,
    usedThisMonth: state.usedThisMonth,
    remainingToday,
    remainingMonth,
    canUse: remainingToday > 0 && remainingMonth > 0,
    exhaustedToday: remainingToday <= 0,
    exhaustedMonth: remainingMonth <= 0,
  };
}

/** Scala il costo dai contatori del giorno e del mese correnti. */
export function spendCredits(
  state: CreditUsageState,
  cost: number,
  now = new Date(),
): CreditUsageState {
  const rolled = restoreCreditUsage(JSON.stringify(state), now);
  const amount = Math.max(0, Math.floor(cost));
  return {
    ...rolled,
    usedToday: rolled.usedToday + amount,
    usedThisMonth: rolled.usedThisMonth + amount,
  };
}
