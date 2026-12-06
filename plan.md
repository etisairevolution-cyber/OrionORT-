# Piano — OrionORT: profilo, quota web, sfondi e modelli aggiuntivi

## Ambito e decisioni confermate

Aggiornare l'app mobile esistente, preservando la chat locale e lo stile visivo OrionORT. All'avvio l'utente riceve una proposta di accesso con l'account dell'app (login email/Google gestito dal portale OAuth esistente), ma può scegliere di continuare offline. La chat locale non richiede login; le funzioni online, compresa la ricerca Jina, richiedono un'identità autenticata.

Applicare **20 ricerche web per giorno di calendario in Europe/Rome per account autenticato**, contando una domanda inviata alla ricerca come una richiesta. Questo è un tetto interno dell'app, non una quota Jina assegnata a ogni account Google: Jina continua a usare la chiave e il saldo condivisi lato server. Il backend persiste il contatore giornaliero per l'ID stabile `openId`/utente, controlla e incrementa in modo atomico, espone consumo e reset al profilo e blocca prima di chiamare Jina quando la quota è finita. Conservare una protezione breve anti-burst per evitare raffiche verso il provider.

Aggiornare questa decisione con la sezione `Aggiornamento richiesto il 6 dicembre 2026` in fondo al piano: il catalogo ora include anche ORIONORT-Nova scaricabile, senza GGUF negli asset Android o nel repository.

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

- Aggiungere `ORIONORT-Nova · 4B` nel catalogo dei modelli locali con 4.022.468.096 parametri, dimensione GGUF e SHA-256 verificati, download separato da **Aggiuntive**, selezione persistente e inferenza Qwen3 Chat Template tramite llama.cpp. Il modello si usa offline dopo il download; il file non va aggiunto al repository o al pacchetto APK. Contesto applicativo prudente: 4096 token, distinto dal valore massimo dichiarato nei metadati del GGUF.
- Conservare l'identificazione upstream riportata nei metadati e i relativi avvisi senza presentare Nova come prodotto ufficiale di Qwen, UTTER o EuroLLM, senza attribuire loro responsabilità per output e senza modificare o fine-tunare il GGUF. Includere il testo integrale Apache 2.0 nell'app, nel NOTICE Android e nella documentazione.
- Sostituire i pulsanti separati di cronologia, impostazioni e nuova chat con un'unica icona hamburger che apre un solo menu contenente tutte e tre le azioni.
- Fare in modo che la foto impostata per lo sfondo chat riempia l'intera superficie dell'app, mantenendo messaggi, composer e controlli in primo piano e leggibili.
- Indicare nella modalità online che il progetto è previsto per fine dicembre; non dichiarare effettivamente cambiato il titolo visualizzato nel portale OAuth finché la pagina hosted non conferma `ORIONORT`.
- Non avviare né consegnare build APK/EAS in questo intervento: il progetto si arresta al codice verificato e al checkpoint su `origin/main`, in attesa dell'autorizzazione successiva dell'utente.
