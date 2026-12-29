export const CHAT_RUNTIME_SETTINGS = {
  temperature: 0.5,
  topP: 0.8,
  topK: 40,
  minP: 0.05,
  repeatPenalty: 1.12,
  penaltyLastN: 256,
  presencePenalty: 0.05,
  frequencyPenalty: 0.05,
  dryMultiplier: 0.8,
} as const;

/**
 * Tetto massimo di token per una risposta in chat. Prima era illimitato
 * (-1): i modelli con ragionamento restavano bloccati nel blocco think
 * o ripetevano all'infinito anche per un semplice "ciao".
 */
export const MAX_REPLY_TOKENS = 1024;

/** Spazio minimo da lasciare per una risposta prima di riempire il contesto. */
export const MINIMUM_REPLY_TOKENS = 128;

/** Margine per il formato chat e per differenze fra la stima e il conteggio nativo. */
export const CONTEXT_SAFETY_MARGIN = 48;

/** Limite interno alla sola sintesi di memoria, non alle risposte mostrate all'utente. */
export const SUMMARY_MAX_TOKENS = 256;
