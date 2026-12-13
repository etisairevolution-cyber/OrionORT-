# Architettura — OrionORT

## Struttura applicativa

L’app è costruita con Expo SDK 58, React Native, TypeScript ed Expo Router. Le schermate principali sono in `app/`: la chat locale in `app/(tabs)/index.tsx`, la gestione dei modelli in `app/additional.tsx` e le schede in `app/references.tsx`. Il selettore e le impostazioni di chat riusano `components/chat-settings-modal.tsx`; in questa richiesta cambia soltanto la mappa dei modelli installati, non la configurazione automatica.

## Catalogo, file e runtime

`lib/model-catalog.ts` è la fonte unica di ID, etichette, nomi file, byte attesi, URL, SHA-256, parametri e contesto. `lib/model-download.ts` scarica i GGUF in un file temporaneo dentro lo spazio privato dell’app, controlla dimensione e hash, quindi li rende disponibili. Il file binario v2 non è nel repository né negli asset Android: il catalogo usa un URL HTTPS separato.

Su Android, `lib/llama-runtime.android.ts` apre i GGUF verificati tramite `llama.rn`/llama.cpp, con inferenza CPU. ORIONORT-lite 30M e v2 usano il prompt semplice in testo, anziché il template chat dei modelli Instruct. V2 riusa il backend GPT-2 già presente, con contesto 512; non è instruction-tuned. La compatibilità architetturale è coerente con il GGUF GPT-2, ma l’inferenza e le prestazioni della v2 su un dispositivo non sono state provate. La Preview Web non esegue inferenza GGUF.

## Dati e attribuzione

`data/attribution.json` registra i quattro eBook di Project Gutenberg dichiarati per ORIONORT-lite v2 e i collegamenti ai termini. La schermata Riferimenti & modelli presenta questi dati e il caveat territoriale. `Aggiuntive` offre una tabella comparativa tecnica delle due versioni senza trattare parametri o loss come prova di qualità conversazionale.

## Stile e vincoli

Si riusa l’interfaccia dark-tech esistente di OrionORT, con superfici blu notte, accenti lavanda, avvisi ambra e schede verticali adatte al telefono. I file modello restano download facoltativi e separati. Questa modifica non aggiunge servizi server per l’inferenza e non cambia memoria AI, ricerca web, cronologia o configurazione automatica.
