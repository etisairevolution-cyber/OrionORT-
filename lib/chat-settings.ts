export const CHAT_RUNTIME_SETTINGS = {
  /** Finestra n_ctx usata sul dispositivo; la cronologia eccedente viene compressa in sintesi. */
  contextSize: 4096,
  temperature: 0.5,
  topP: 0.8,
} as const;

/** Spazio minimo da lasciare per una risposta prima di riempire il contesto. */
export const MINIMUM_REPLY_TOKENS = 128;

/** Margine per il formato chat e per differenze fra la stima e il conteggio nativo. */
export const CONTEXT_SAFETY_MARGIN = 48;

/** Limite interno alla sola sintesi di memoria, non alle risposte mostrate all'utente. */
export const SUMMARY_MAX_TOKENS = 256;
