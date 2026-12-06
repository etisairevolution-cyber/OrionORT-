# OrionORT

Applicazione mobile Android di chat locale. L’inferenza usa llama.cpp tramite `llama.rn`; il GGUF selezionato resta sul dispositivo e, una volta scaricato, può essere usato senza connessione.

## Modelli locali

La sezione **Aggiuntive** gestisce separatamente Llama 3.2 1B Instruct, ORIONORT-lite 30M e ORIONORT-Nova 4B. Ogni download viene scritto in un file temporaneo e verificato per dimensione e SHA-256 prima di diventare selezionabile. I pesi dei modelli non sono inclusi negli asset Android né nel repository Git. Nova viene scaricato da una risorsa CDN separata; il file sorgente resta invariato, con SHA-256 `2fde00ce69dd4899c70d020845e2638353015bba0fdf161b3eb965f2bca4464e`.

Nova è identificato nell’app come **ORIONORT-Nova · 4B** (4.022.468.096 parametri). Il contesto mobile è limitato a 4096 token per contenere l’uso di memoria, anche se il file dichiara un contesto di training superiore. Il template chat Qwen3 presente nei metadati viene gestito tramite il percorso di messaggi di llama.cpp. Il nome upstream conservato negli avvisi è attribuzione tecnica, non un’affiliazione o una dichiarazione di prodotto ufficiale. OrionORT non ha modificato il GGUF né eseguito fine-tuning.

La licenza Apache 2.0 completa è disponibile in [`docs/licenses/Apache-2.0.txt`](docs/licenses/Apache-2.0.txt), nell’interfaccia Informazioni sul modello AI e nel `NOTICE.txt` generato per Android. Altri avvisi di licenza sono in `assets/license-catalog.json` e nel NOTICE Android.

## Funzioni

L’app conserva localmente le conversazioni, offre la ricerca web facoltativa con quota per account e fornisce impostazioni per i colori e le immagini di sfondo. Il menu hamburger della Home raccoglie cronologia, impostazioni e nuova chat. La schermata Modalità online resta informativa e indica la previsione attuale di fine dicembre; non simula inferenza cloud.

## Sviluppo e verifiche

Comandi principali: `pnpm check`, `pnpm lint`, `pnpm test` ed export Expo Web. La compilazione Android/Expo EAS non fa parte delle verifiche automatiche descritte qui. **Non è stata avviata né prodotta una build APK per le modifiche correnti; una build aggiornata richiede la successiva autorizzazione dell’utente.**
