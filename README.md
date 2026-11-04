# Llama Chat Mobile

Applicazione Android di chat locale progettata per `llama-3.2-1b-instruct-q4_k_m.gguf`. Un plugin Expo recupera il modello dallo storage privato del progetto durante il prebuild Android, ne verifica dimensione e SHA-256 e lo colloca negli asset nativi. Al primo avvio l’app lo copia una volta nell’area privata per l’accesso di llama.cpp; il modello non deve essere scaricato dopo l’installazione. **La build APK non è ancora stata eseguita né verificata su un telefono.**

## Funzioni implementate

La conversazione e le impostazioni sono conservate localmente tramite AsyncStorage. La cronologia viene passata al modello con una finestra scorrevole basata sul tokenizer e le risposte sono predisposte per lo streaming. Il prompt di sistema predefinito è in italiano. Le impostazioni permettono di modificare il contesto (1k/2k/4k), la temperatura, top-p e il numero massimo di token per risposta.

Il runtime Android usa llama.cpp tramite `llama.rn` e non invia i messaggi a un servizio AI remoto. Server e database gestiti fanno parte dello starter Cloud e non sono usati dalla chat. L’anteprima Web mostra l’interfaccia, ma non esegue il modello; Expo Go non include il modulo nativo.

## Requisiti e limiti

Il modello pesa circa 771 MB. L’APK sarà molto grande e al primo avvio serve spazio interno aggiuntivo per la copia privata, oltre a installazione, cache e memoria del modello. La build è configurata per Android `arm64-v8a` e `x86_64`, con Android 7.0/API 24 o successivo. L’inferenza è impostata su CPU; velocità e memoria dipendono dal telefono e dal contesto scelto.

## Build APK

Il profilo `preview` di `eas.json` è configurato per distribuire un APK. Il prebuild usa il plugin `plugins/with-bundled-model.js`, che richiede `EXPO_WEB_PREVIEW_URL` per scaricare l’asset privato `/manus-storage/llama-3.2-1b-instruct-q4_k_m_3c9c4193.gguf`. L’indirizzo è presente nell’ambiente Cloud della Sessione e il prebuild locale ha verificato il file. **Non è stato verificato se il build remoto gestito riceve questo indirizzo, e l’APK non è stato prodotto.** Il build nativo va avviato dal flusso Android della Dashboard Manus, non dalla sandbox; per usare i servizi di build Expo può essere necessario collegare l’account Expo direttamente nella Dashboard. Inserire eventuali token solo nel modulo sicuro previsto, mai in chat o nel codice sorgente.

Per mostrare l’anteprima dell’interfaccia si avviano i listener Mobile con `pnpm dev` nella root del progetto. Lo starter richiede la sincronizzazione iniziale dello schema con `pnpm db:push` prima del primo traffico API; la chat offline non usa quell’API.

## Struttura essenziale

- `app/(tabs)/index.tsx`: schermata chat, cronologia locale, streaming e stati del modello.
- `components/`: bolle dei messaggi e pannello delle impostazioni.
- `lib/llama-runtime.android.ts`: copia dell’asset privato e wrapper llama.cpp Android.
- `lib/chat-context.ts`: selezione tokenizzata della cronologia entro `n_ctx`.
- `plugins/with-bundled-model.js`: recupero e verifica SHA-256 del GGUF durante il prebuild.
- `android/app/src/main/assets/models/`: destinazione temporanea generata; il progetto Android e il modello sono esclusi da Git.
