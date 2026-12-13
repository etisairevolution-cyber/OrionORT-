# Piano — OrionORT: profilo, quota web, sfondi e modelli aggiuntivi

## Ambito e decisioni confermate

Aggiornare l'app mobile esistente, preservando la chat locale e lo stile visivo OrionORT. All'avvio l'utente riceve una proposta di accesso con l'account dell'app (login email/Google gestito dal portale OAuth esistente), ma può scegliere di continuare offline. La chat locale non richiede login; le funzioni online, compresa la ricerca Jina, richiedono un'identità autenticata.

Applicare **20 ricerche web per giorno di calendario in Europe/Rome per account autenticato**, contando una domanda inviata alla ricerca come una richiesta. Questo è un tetto interno dell'app, non una quota Jina assegnata a ogni account Google: Jina continua a usare la chiave e il saldo condivisi lato server. Il backend persiste il contatore giornaliero per l'ID stabile `openId`/utente, controlla e incrementa in modo atomico, espone consumo e reset al profilo e blocca prima di chiamare Jina quando la quota è finita. Conservare una protezione breve anti-burst per evitare raffiche verso il provider.

Aggiornare questa decisione con le sezioni di aggiornamento in fondo al piano: il catalogo include Llama 3.2 1B Instruct, ORIONORT-lite, Qwen3-4B-Instruct-2507 e Qwen3.5-9B, tutti scaricabili separatamente. Nessun GGUF è incluso negli asset Android o nel repository.

Aggiungere una schermata **Modalità online** accessibile dalla navigazione profilo, chiaramente etichettata **Prossimamente**. Non simulare inferenza: il backend di sviluppo non carica al momento un modello ORIONORT cloud; la chat online reale è fuori da questo checkpoint.

## Architettura e file

- `app/(tabs)/index.tsx`: stato account/uso, richiesta login facoltativa al primo avvio, protezione della ricerca senza sessione, pulsante profilo e navigazione; presentazione dei due sfondi, inclusa leggibilità del testo.
- `app/profile.tsx` e `components/account-prompt-modal.tsx`: identità autenticata, ingresso/uscita, uso giornaliero Jina e richiesta di accesso al primo avvio con possibilità di continuare offline.
- `components/chat-settings-modal.tsx`, `lib/chat-appearance.ts`, `lib/chat-backgrounds.ts`: importatore immagini con verifica dimensione, copia in memoria privata, stato persistente e aspetto; i colori esistenti restano utilizzabili.
- `app/additional.tsx`, `lib/model-catalog.ts`, `lib/model-download.ts`: catalogo dei GGUF scaricabili, download su file temporaneo, controllo dimensione e SHA-256, sostituzione atomica, avanzamento, annullamento/eliminazione e scelta del modello solo dopo il download.
- `app/online.tsx`: schermata informativa “Prossimamente”, senza chiamate o modelli fittizi.
- `server/routers.ts`, `server/db.ts`, `drizzle/schema.ts` e una migrazione additiva: ricerca protetta e quota persistente 20/giorno per utente; query del consumo per il profilo; mantenere la chiave Jina esclusivamente lato server.
- `plugins/with-bundled-model.js` e `lib/llama-runtime.android.ts`: mantenere le modifiche native necessarie a llama.cpp/ORIONORT-lite e il NOTICE legale, rimuovendo soltanto il packaging dei file di peso; all'avvio il runtime locale verifica la presenza del modello scaricato e porta a Aggiuntive se manca.
- `package.json` e `pnpm-lock.yaml`: installare `expo-image-picker` compatibile con SDK 58 e aggiornare le dipendenze solo se necessario.

## Direzione di design

- **Movimento:** riprendere il linguaggio dark-tech/editoriale già presente in OrionORT, con superfici notturne e dettagli luminosi controllati.
- **Principi:** privacy prima di tutto; uso dei modelli e della quota sempre comprensibile; gerarchia leggibile su schermi piccoli; nessun accesso o download nascosto.
- **Colore:** blu notte e grafite per le superfici, lavanda OrionORT per azioni e stati online, verde acqua per conferme e download pronti; overlay scuro sulle foto per contrasto.
- **Layout:** controlli raggiungibili con una mano; avatar nel bordo superiore; profilo come pannello basso con quote e scorciatoie; Aggiuntive come elenco verticale di schede, adatto a download di grandi dimensioni.
- **Motivi:** anello/avatar con accento orbitale, indicatori di stato a punti, progressi di download sottili.
- **Interazione:** conferma chiara prima di rimuovere un modello o un'immagine; quota residua visibile; accesso offline sempre possibile; download annullabile e riprendibile se l'API lo consente.
- **Animazione:** transizioni brevi e coerenti per i pannelli, feedback di progresso stabile, rispetto della riduzione del movimento del sistema.
- **Tipografia:** sistema sans nativo; titoli semibold compatti, testo descrittivo leggibile, numeri della quota e byte in gerarchia secondaria.
- **Essenza del brand:** assistente AI locale e trasparente, pensato per chi vuole scegliere il modello; indipendente, chiaro, accessibile.
- **Voce:** pratica e precisa; esempio: “20 ricerche disponibili oggi”; “Puoi continuare a chattare offline”.
- **Logo:** riusare il marchio OrionORT già presente, senza introdurre un simbolo concorrente.
- **Colore firma:** lavanda OrionORT già usata per le azioni principali.

## Superfici e vincoli

Il backend resta il server/API già gestito e il database MySQL condiviso tra sviluppo e pubblicazione. La migrazione quota è additiva; non cancellare o alterare record esistenti. Le prove non devono chiamare Jina né eseguire inferenza a pagamento: testare le route con mock e controlli DB locali. Il download dei GGUF va verificato con URL HEAD/richiesta minima; non eseguire build APK/EAS né pubblicare l'app. In consegna eseguire controlli TypeScript, lint, suite, allineamento Expo/doctor, export Web, verifica Preview e checkpoint su `main`.


## Precisazioni per l’implementazione

La soglia per le fotografie è **10.000.000 byte** (10 MB decimali), così da non superare il massimo indicato dall’utente. La documentazione ufficiale Jina specifica che i propri limiti RPM/TPM sono per IP o chiave API e, con chiave presente, vengono applicati alla chiave: la quota OrionORT di 20 ricerche al giorno va quindi applicata separatamente nel database dell’app, per l’account OAuth, senza promettere crediti Jina individuali. Fonte: [Jina API pricing e rate limits](https://jina.ai/api-dashboard/pricing/).

## Aggiornamento richiesto il 6 dicembre 2026

- Mantenere nel catalogo `Qwen3-4B-Instruct-2507 Q4_K_M` con 4.022.468.096 parametri nel file, download separato da **Aggiuntive**, selezione persistente e template Qwen tramite llama.cpp. L’identificatore storico `orionort-nova` e il nome file installato restano solo chiavi interne per compatibilità; le etichette visibili usano esclusivamente il nome ufficiale. Contesto applicativo prudente: 4096 token, distinto dal massimo dichiarato a monte.
- Conservare provenienza e avvisi upstream senza suggerire affiliazione o approvazione Qwen, UTTER o EuroLLM e senza attribuire loro responsabilità per gli output. Mantenere il testo integrale Apache 2.0 e non descrivere la riga esemplificativa dell’appendice come copyright separato verificato del GGUF.
- Sostituire i pulsanti separati di cronologia, impostazioni e nuova chat con un'unica icona hamburger che apre un solo menu contenente tutte e tre le azioni.
- Fare in modo che la foto impostata per lo sfondo chat riempia l'intera superficie dell'app, mantenendo messaggi, composer e controlli in primo piano e leggibili.
- Indicare nella modalità online che ETIS AI sta riscontrando difficoltà nella creazione dei propri modelli e con i server cloud; non annunciare una data certa di disponibilità. Non dichiarare effettivamente cambiato il titolo visualizzato nel portale OAuth finché la pagina hosted non conferma `ORIONORT`.
- Non avviare né consegnare build APK/EAS in questo intervento: il progetto si arresta al codice verificato e al checkpoint su `origin/main`, in attesa dell'autorizzazione successiva dell'utente.

## Aggiornamento richiesto il 7 dicembre 2026

- Completare `Riferimenti & modelli` con schede per ogni modello dell’app: Llama 3.2 1B Instruct, ORIONORT-lite, Qwen3-4B-Instruct-2507 e Qwen3.5-9B. Distinguere i dati upstream dalle proprietà del singolo GGUF e dal contesto effettivo dell’app (4096 token per i modelli grandi, 512 per ORIONORT-lite).
- Rimuovere il soprannome visibile di Qwen3-4B-Instruct-2507 da interfaccia, NOTICE, documentazione e test. Conservare esclusivamente come compatibilità interna l’ID `orionort-nova` e il filename storico dei file già installati, senza usarli come nome mostrato.
- Integrare il GGUF Qwen3.5 allegato come download separato solo dopo aver verificato il runtime Android: 4.673.643.744 byte, SHA-256 `8fed90306e4f019e2bf35f3766470b7bc59ea1a9dae00f5ceb20b43cb5514393`, GGUF v3, `qwen35`, 427 tensori, 8.953.803.264 parametri per somma delle forme e `general.file_type=12` = Q3_K_M secondo llama.cpp. Impostare contesto applicativo prudente 4096, informare della dimensione e dell’assenza di prove di prestazioni/memoria su telefono. Il file non va aggiunto a Git o APK; usare storage pubblico durevole del progetto e verifiche byte/SHA-256. Il GGUF non contiene tensori vision: non dichiarare input immagini/video o tool calling operativi nell’app.
- In scheda Qwen3.5 distinguere i 9B di language model dichiarati upstream dal conteggio dei tensori del GGUF; non ripetere come verificata la ripartizione 9,7B/450M vision. Dichiarare che la scheda upstream attribuisce multimodalità al modello originale, ma il GGUF allegato e la UI dell’app supportano solo la chat testuale.
- Ricontrollare le licenze Apache 2.0 e aggiornare UI, testi integrali, documentazione e NOTICE Android con le copie Qwen3 e Qwen3.5. Integrare gli avvisi dei pesi Whisper tiny OpenAI, VAD e codec.cpp, mantenendo separati gli avvisi MIT di llama.cpp, llama.rn, whisper.cpp e whisper.rn; includere le dipendenze native effettivamente distribuite e non attribuire separatamente al GGUF le righe boilerplate delle appendici Apache. Audit integrato nel catalogo/UI e in `docs/licenses/NOTICE.txt`: pesi Whisper tiny (MIT OpenAI, distinti dal codice whisper.cpp), codec.cpp, vad.cpp, nlohmann/json, rotate-bits e stb_image (MIT), miniaudio (alternativa upstream MIT No Attribution), AnyAscii (ISC) e avviso SHA-256 in pubblico dominio. La variante Android selezionata è CPU (`rnllama,rnllama_v8_2_dotprod`); OpenCL, xxHash e cpp-httplib/non distribuiti non sono aggiunti come componenti dell’app. I NOTICE generato e tracciato sono confrontati byte per byte dai test.
- Aggiornare “Modalità online” con formulazione prudente sui problemi attuali di ETIS AI nella creazione dei propri modelli e con i server cloud, senza una data certa di disponibilità.
- Aggiornare la pagina legale IT/EN attribuendo a Camigliano la dichiarazione che ORIONORT-lite è stato creato e addestrato da zero; mantenere in revisione soltanto i dati contrattuali mancanti, senza esprimere dubbi automatici sui diritti del modello dichiarati dall’autore.
- Non avviare APK/EAS. Dopo `pnpm check`, `pnpm lint`, `pnpm test`, export Web e `git diff --check`, salvare il checkpoint su `origin/main` e attendere l’autorizzazione esplicita prima di qualsiasi build.

## Esito del controllo licenze — 7 dicembre 2026

Il catalogo comprende testi integrali e attribuzioni per 13 componenti open source runtime/asset e i due testi Apache 2.0 Qwen. La UI legale e le impostazioni leggono `openSource` dal catalogo; `plugins/with-bundled-model.js` genera il NOTICE Android con tutte le voci. `docs/licenses/NOTICE.txt` conserva lo stesso output e viene confrontato byte per byte nei test. Non si attribuisce separatamente al GGUF Qwen il boilerplate di esempio nell’appendice Apache; sono escluse dal perimetro le varianti OpenCL e xxHash non selezionate. Qwen3.5 è compatibile a livello architetturale secondo i binari disponibili, ma l’inferenza su dispositivo non è stata provata. Non è stata avviata build APK/EAS né pubblicazione; i dati contrattuali mancanti ORIONORT-lite restano da completare e non è indicata una data certa per la modalità online.


## Aggiunta modello EuroLLM — 7 dicembre 2026

Aggiungere EuroLLM-9B-Instruct Q3_K_L come quinto modello locale nel catalogo esistente. L’allegato è in storage pubblico durevole, ma resta escluso da Git e dagli asset APK; il download riusa il verificatore SHA-256/byte già esistente. L’ID del modello abilita la selezione persistente e il contesto locale resta 4096 token. Documentare separatamente i metadati del file, i dati upstream e la compatibilità non ancora provata su dispositivo. Integrare il testo Apache 2.0 completo e il notice, specificando che hash/dimensione dell’allegato differiscono dal file Q3_K_L nel repository QuantFactory e non affermando identità byte-per-byte. Nessuna build, prebuild o pubblicazione in questo intervento.


## Memoria AI locale — 7 dicembre 2026

Aggiungere la route `app/ai-memory.tsx`, raggiungibile dall’icona profilo e dalla schermata `app/profile.tsx`, e il modulo `lib/ai-memory.ts` come unico proprietario dello schema versionato `orionort.ai-memory.v1` in AsyncStorage. La memoria è opt-in (OFF iniziale), condivisa da tutti i modelli presenti e consiste in `userMemory` (massimo 15 punti brevi, distinti tra manuali e automatici), `chatSummaries` (un riepilogo di 1–2 frasi per conversazione conclusa, con data e argomento) e ID pendenti per riprendere le sintesi dopo una sospensione. La Home inietta profilo e gli ultimi 5 riepiloghi solo nel primo messaggio di una nuova sessione; su richiamo esplicito cerca riepiloghi e messaggi nell’archivio locale e passa estratti pertinenti. Nessun dato di memoria entra nella mutation Jina: la ricerca continua a trasmettere esclusivamente la domanda digitata. Le sintesi automatiche usano `modelRef.current.complete`, un solo worker seriale, solo per chat con almeno due scambi; si accodano su nuova chat, cambio conversazione, profilo/pausa app e si ritentano al ritorno in primo piano. La schermata consente ON/OFF, cancellazione singola, note manuali e svuotamento confermato dei ricordi e dei riepiloghi AI e interni (senza eliminare le chat originali), chiarendo che i dati non sono caricati dall’app né trasmessi a Ricerca sul web. Impostare `android.allowBackup: false` per evitare il backup Android automatico dei dati privati. Il modulo `components/chat-settings-modal.tsx` (“Configurazione automatica”) resta intatto. Non produrre build APK/EAS senza autorizzazione esplicita.


## Correzione UI chat e smart auto-scroll — 8 dicembre 2026

Nel componente `components/chat-message-bubble.tsx`, rendere il box reasoning a larghezza piena nella bolla assistant e lasciare l’intestazione (lampadina, titolo su una riga, chevron) fuori da un’area testo scrollabile internamente con `maxHeight: 220`. In `app/(tabs)/index.tsx`, rilevare con `onScroll` la distanza dal fondo e sospendere `scrollToEnd` oltre 60 px, sia nell’effetto sui messaggi sia sul cambio di dimensione dei contenuti; riprendere seguendo il fondo se l’utente torna entro soglia o invia un nuovo messaggio/cambia chat. Durante la generazione, se l’utente è lontano dal fondo, mostrare un pulsante circolare flottante sopra il composer che riporta all’ultima riga. Coprire la soglia con un helper puro e test unitari; preservare gli stili OrionORT e non introdurre build APK/EAS.

## Aggiornamenti Memoria AI, Markdown e azioni chat — 8 dicembre 2026

Estendere lo schema versionato locale della Memoria AI con un’identità opzionale (nome, cognome, scuola/lavoro, data di nascita/età, hobby/interessi) e fino a cinque tratti selezionabili tra i 15 predefiniti. Conservare il toggle e il banner privacy, organizzare la UI in Identità, Personalità AI, Note e preferenze e Riepiloghi delle chat, ripulendo il Markdown grezzo visibile nei riassunti. L’helper del prompt aggiunge identità, tratti, note e riassunti recenti solo se la memoria è attiva; i dati restano su storage locale, `components/chat-settings-modal.tsx` resta invariato e i pesi non vengono coinvolti.

Renderizzare nelle bolle assistant grassetto, corsivo, elenchi e blocchi di codice; offrire copia del codice e copia del testo pulito con feedback, più rigenerazione della risposta completata più recente. Aggiungere alla pillola di stato un’icona discreta cliccabile per aprire Memoria AI quando attiva. Validare storage legacy/restore, formatter e i flussi di azione; mantenere il backup Android disattivato. Le build Android/EAS di rilascio sono azioni del Dashboard: anche se autorizzate, non avviarle dal Sandbox, ma lasciare il checkpoint pronto perché l’utente le lanci dal Dashboard.


## ORIONORT-lite v2 — 13 dicembre 2026

Integrare ORIONORT-lite v2 come sesto modello scaricabile distinto da ORIONORT-lite 30M. Conservare ID, file e selezione v1; assegnare v2 a un file GGUF F16 separato, con contesto app 512 token, 197.063.008 byte e SHA-256 verificato. Il GGUF resta fuori da Git e dagli asset APK e usa il download verificato già previsto in `lib/model-download.ts`. La v2 usa il percorso di generazione in testo semplice GPT-2; non definirla instruction-tuned e non affermare che la qualità delle risposte sia superiore.

Aggiornare `Aggiuntive` con una scheda di download/selezione e il pannello comparativo richiesto. Distinguere l'aumento parametrico (97.737.216 contro 29.994.281), architettura e tokenizer documentati, corpus e loss della prova v2 dalle metriche v1 non direttamente comparabili. Conservare l'avvertenza che il contesto resta 512, il training è breve su quattro testi classici e gli output non sono affidabili per fatti o decisioni importanti. Aggiornare `Riferimenti & modelli` e aggiungere `data/attribution.json` con i quattro eBook Project Gutenberg e il collegamento ai termini. Non avviare APK/EAS o build locali; eseguire soltanto controlli statici e test del codice.
