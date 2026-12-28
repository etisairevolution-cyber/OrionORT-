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

export const APP_VERSION = "1.0.9";

export const APP_RELEASES: readonly AppRelease[] = [
  {
    version: "1.0.9",
    date: "Dicembre 2026",
    headline:
      "Sezione Modelli ORIONORT in revisione di sicurezza, codice in blocchi copiabili, barra minimalista, un solo sfondo, crediti intelligenti, 25 lingue e backup via cavo.",
    highlights: [
      "Sicurezza: toccando “Modelli ORIONORT” la sezione resta bloccata con un avviso di revisione avanzata della sicurezza. Nessun modello viene scaricato da quella sezione finché la revisione non è completata.",
      "Codice corretto: gli script ora finiscono sempre in un blocco di codice con pulsante Copia, anche quando il modello non chiude il blocco Markdown.",
      "Barra di scrittura minimalista e rotonda: pillola unica, alta quanto i tasti, allineata alla tastiera, in stile WhatsApp.",
      "Un unico sfondo per tutta l'app: rimossa la foto separata per l'area chat; un solo colore o una sola foto coprono header, chat e barra senza blocchi. Le vecchie impostazioni vengono migrate da sole.",
      "Crediti intelligenti nel Profilo: 50 crediti al giorno, massimo 1500 al mese. Il consumo dipende dal canale (locale/API) e dalla lunghezza di domanda e risposta; a esaurimento l'app avvisa invece di inviare.",
      "Lingua con 25 lingue: alla prima apertura l'app appare in inglese; nel Profilo la scheda Lingua (>) apre la pagina con bandiere e nomi, e il modello risponde nella lingua scelta.",
      "Backup via cavo USB-C: nel Profilo, pagina Backup con immagine del cavo; collegando i due telefoni e premendo “Avvia backup” su entrambi si trasferiscono chat e dati (memoria, aspetto, modello e crediti).",
    ],
  },
  {
    version: "1.0.8",
    date: "Dicembre 2026",
    headline:
      "Correzione importante: in chat i messaggi tornano nel giusto ordine cronologico (prima risposte e domande apparivano scambiate).",
    highlights: [
      "Ordine della chat corretto: con la lista invertita, l'ultimo scambio appariva capovolto — la risposta alla domanda su 2+2 sembrava precedere il saluto precedente. Ora utente e assistente si leggono dall'alto verso il basso, come in ogni chat.",
      "Nessun dato perso: i messaggi salvati e il contesto inviato al modello erano già nell'ordine giusto; era solo la visualizzazione a mostrarli al contrario. Le vecchie conversazioni si rimettono a posto da sole aprendo questa versione.",
      "Scorrimento adattato alla correzione: l'app segue comunque l'ultimo messaggio mentre il modello scrive, e il pulsante per tornare in fondo porta davvero all'ultima riga.",
    ],
  },
  {
    version: "1.0.7",
    date: "Dicembre 2026",
    headline:
      "Memoria AI riscritta: i modelli hanno contesto a ogni messaggio, niente più riepiloghi, note solo manuali e due interruttori (locale e API).",
    highlights: [
      "Contesto vero a ogni messaggio: con la Memoria AI attiva, i modelli ricevono sempre identità, tratti di personalità e le tue note manuali. Prima la memoria entrava solo al primo messaggio e poi spariva: per questo sembrava che i modelli non avessero contesto.",
      "Due interruttori separati nella pagina Memoria AI: “Memoria AI locale” (dati solo sul telefono) e “Memoria API” (spenta di partenza; quando è attiva, quei dati vengono inviati al provider online che hai configurato — le avvertenze complete si aprono con la freccia >).",
      "Niente più riepiloghi delle chat: sparisce la lista nella pagina Memoria AI e non si creano più sintesi automatiche. Se chiedi tu di richiamare una vecchia chat (“ti ricordi…”, “cosa ci siamo detti su…”), vengono inseriti solo gli estratti pertinenti dai messaggi originali già salvati, senza sprecare token per riassumere.",
      "Note e preferenze solo manuali: il modello non crea, non modifica e non cancella mai note da solo. Le vecchie note automatiche sono state eliminate; resta solo “ricordati che…” in chat, che salva una nota perché lo chiedi tu esplicitamente.",
      "Aggiornamenti senza far aspettare: la compressione interna delle chat lunghissime si prepara solo in background o nei momenti liberi (se Android chiude l’app, riparte in silenzio alla riapertura). Invii il messaggio successivo subito, senza attese e senza token sprecati in primo piano.",
    ],
  },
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
