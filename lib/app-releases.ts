/**
 * Annunci di versione mostrati nella scheda "Annunci" del Profilo.
 * Ogni scheda mostra il titolo principale; toccandola (icona `>`) si aprono
 * i dettagli completi degli aggiornamenti di quella versione.
 */
export interface AppRelease {
  version: string;
  date: string;
  headline: string;
  highlights: string[];
}

export const APP_VERSION = "1.0.6";

export const APP_RELEASES: readonly AppRelease[] = [
  {
    version: "1.0.6",
    date: "Dicembre 2026",
    headline:
      "Download dei modelli sopra i 4 GB senza crash, niente più account e tastiera che segue la barra di scrittura.",
    highlights: [
      "Correzione crash nel download dei modelli sopra i 4 GB: scarico in streaming a blocchi con ripresa automatica se la connessione cade, invece di ricominciare da zero.",
      "Una sola copia su disco per ogni modello: niente più doppia copia da 5 GB + 5 GB tra file temporaneo e file finale, anche per i GGUF personali già scaricati da Hugging Face.",
      "Rimossa l’autenticazione: niente più accesso con Google o e-mail, l’app si usa subito ed è interamente locale sul telefono.",
      "Ricerca sul web collegata all’API del servizio senza bisogno di account.",
      "Barra di scrittura della chat che si adatta alla tastiera Android: quello che scrivi resta sempre visibile sopra i tasti.",
      "Chat più leggera in stile WhatsApp: i messaggi occupano poco spazio e la cronologia si salva in modo compatto senza rallentare l’app.",
      "Corretto il nome del modello sotto la chat: ora compare solo il modello davvero selezionato (niente più “Qwen 3 4B” quando non è stato scelto).",
      "Nuova scheda Annunci nel Profilo con le novità principali di ogni versione.",
    ],
  },
  {
    version: "1.0.5",
    date: "Dicembre 2026",
    headline:
      "GGUF personali dal telefono, modalità online con le tue API e risposte AI senza bolla.",
    highlights: [
      "Importa GGUF personali dal telefono e selezionali per la chat locale.",
      "Nuova modalità online: gestisci le tue API e scegli il modello del provider; la Memoria AI non viene inviata.",
      "Risposte AI senza bolla, interfaccia rinnovata e blocchi di codice copiabili.",
      "Annuncio di ORIONORT-APEX, modello da circa 120 milioni di parametri in sviluppo.",
    ],
  },
];
