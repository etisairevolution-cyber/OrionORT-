# ORIONORT

Applicazione mobile Android di chat locale. L’inferenza usa llama.cpp tramite `llama.rn`; il GGUF selezionato resta sul dispositivo e, una volta scaricato e verificato, può essere usato senza connessione. La Preview Web non esegue l’inferenza GGUF.

## Modelli locali

La sezione **Aggiuntive** gestisce separatamente cinque modelli: Llama 3.2 1B Instruct, ORIONORT-lite 30M, Qwen3-4B-Instruct-2507 Q4_K_M, Qwen3.5-9B Q3_K_M e EuroLLM-9B-Instruct Q3_K_L. I download vengono verificati per dimensione e SHA-256 prima che i modelli siano selezionabili. I pesi GGUF non sono inclusi negli asset Android né nel repository Git.

Il file Qwen3-4B-Instruct-2507 mantiene, per compatibilità con installazioni esistenti, l’ID interno `orionort-nova` e il filename `orionort-nova-4b.gguf`; l’interfaccia usa solo il nome ufficiale del modello. Il file ricevuto è conservato byte per byte. Il contesto nell’app è 4096 token.

Il GGUF Qwen3.5-9B fornito è Q3_K_M, misura 4.673.643.744 byte e ha SHA-256 `8fed90306e4f019e2bf35f3766470b7bc59ea1a9dae00f5ceb20b43cb5514393`. Il conteggio ricavato dalle forme dei suoi tensori è 8.953.803.264; il file non contiene tensori per la visione. Nell’app sono supportate solo conversazioni testuali, con contesto 4096. Prestazioni e uso di memoria non sono stati provati su telefoni.

Le schede complete e le fonti sono in **Riferimenti & modelli**. Le copie integrali Apache 2.0 si trovano in [`docs/licenses/Apache-2.0-Qwen3-4B-Instruct-2507.txt`](docs/licenses/Apache-2.0-Qwen3-4B-Instruct-2507.txt) e [`docs/licenses/Apache-2.0-Qwen3.5-9B.txt`](docs/licenses/Apache-2.0-Qwen3.5-9B.txt). Gli avvisi dei modelli e dei componenti inclusi sono raccolti in [`docs/licenses/NOTICE.txt`](docs/licenses/NOTICE.txt) e generati per gli asset Android dal catalogo [`assets/license-catalog.json`](assets/license-catalog.json). Il NOTICE distingue i pesi Whisper tiny di OpenAI dal codice whisper.cpp/whisper.rn. Le attribuzioni native seguono la variante CPU Android selezionata; xxHash, OpenCL e il codice escluso dall’app non sono dichiarati come componenti distribuiti.

## Funzioni

L’app conserva localmente le conversazioni, offre ricerca web facoltativa con quota per account e permette di personalizzare colori e immagini di sfondo. Il menu della Home raccoglie cronologia, impostazioni e nuova chat. La **Modalità online** non è attiva: ETIS AI sta riscontrando problemi nella creazione dei propri modelli e con i server cloud; non è indicata una data certa di disponibilità.

## Sviluppo e verifiche

Comandi principali: `pnpm check`, `pnpm lint`, `pnpm test` ed export Expo Web. L’esportazione Android/EAS non fa parte delle verifiche richieste in questo intervento. **Non avviare una build APK/EAS aggiornata senza una successiva autorizzazione esplicita dell’utente.**
