# Llama Chat Mobile

Applicazione Android di chat locale progettata per `llama-3.2-1b-instruct-q4_k_m.gguf`. Il prebuild scarica una revisione fissata del file pubblico [hugging-quants su Hugging Face](https://huggingface.co/hugging-quants/Llama-3.2-1B-Instruct-Q4_K_M-GGUF/blob/39ba0224812e8139187a155573a27d1004ef716f/llama-3.2-1b-instruct-q4_k_m.gguf). Il repository riporta la stessa dimensione e lo stesso SHA-256 del file fornito dall’utente: `807690656` byte e `1d0e9419ec4e12aef73ccf4ffd122703e94c48344a96bc7c5f0f2772c2152ce3`. Il plugin verifica entrambi dopo ogni download. Questa sorgente fissata rimuove la dipendenza dall’indirizzo di Preview temporaneo, che non è garantito nell’ambiente remoto EAS. Nell’app il modello viene copiato una volta nell’area privata per l’accesso llama.cpp; dopo l’installazione non occorre scaricarlo.

## Funzioni

La conversazione e le impostazioni sono conservate localmente tramite AsyncStorage. La cronologia viene passata al modello con una finestra scorrevole basata sul tokenizer e le risposte native sono predisposte per lo streaming. Il prompt di sistema predefinito è in italiano. Le impostazioni permettono di modificare il contesto (1k/2k/4k), la temperatura, top-p e il numero massimo di token per risposta.

Il runtime Android usa llama.cpp tramite `llama.rn` e non invia i messaggi a un servizio AI remoto. Server e database gestiti fanno parte dello starter Cloud e non sono usati dalla chat. La Preview Web ora consente di inviare un messaggio per verificare l’interfaccia, ma mostra una nota esplicita: il browser non carica il GGUF e non genera una risposta reale. Expo Go non include il modulo nativo.

Per la Preview Web, lo script postinstall `scripts/patch-react-native-web.cjs` corregge React Native Web 0.21.2 recuperando l’identificatore dell’unico touch rimasto dal browser quando la cronologia interna non ha registrato il relativo touchstart. La patch è idempotente e si interrompe se cambia il sorgente atteso; non modifica il runtime Android nativo.

## Requisiti e limiti

Il modello pesa 807.690.656 byte (circa 808 MB decimali, 770 MiB). L’APK sarà molto grande e al primo avvio serve spazio interno aggiuntivo per la copia privata, oltre a installazione, cache e memoria del modello. La build è configurata per telefoni Android `arm64-v8a` con Android 7.0/API 24 o successivo; non include l’ABI `x86_64` per emulatori. L’inferenza è impostata su CPU; velocità e memoria dipendono dal telefono e dal contesto scelto.

## Build APK

Il profilo `preview` di `eas.json` è configurato per produrre un APK. Il plugin `plugins/with-bundled-model.js` scarica la revisione immutabile del GGUF durante il prebuild Android, ne verifica byte e SHA-256 e lo colloca negli asset nativi. Non dipende più da `EXPO_WEB_PREVIEW_URL`, il cui valore temporaneo non è garantito nell’ambiente EAS e avrebbe potuto bloccare il prebuild se assente. Per contenere il carico di `Run gradlew`, la build compila soltanto `arm64-v8a`, limita llama.rn alle varianti generica e DotProd, riduce i worker Gradle e non comprime il file `.gguf`. **Queste sono mitigazioni basate sulla matrice di compilazione del binding; il log specifico non era disponibile, quindi il build EAS va rilanciato per confermare la riuscita.** Se fallisce ancora, servono i dettagli della fase “Run gradlew”.

## Struttura essenziale

- `app/(tabs)/index.tsx`: schermata chat, cronologia locale, streaming e stati del modello; la Preview Web usa una nota dimostrativa senza simulare inferenza.
- `components/`: bolle dei messaggi e pannello delle impostazioni.
- `lib/llama-runtime.android.ts`: copia dell’asset e wrapper llama.cpp Android.
- `lib/chat-context.ts`: selezione tokenizzata della cronologia entro `n_ctx`.
- `plugins/with-bundled-model.js`: recupero dalla revisione fissata e verifica SHA-256 del GGUF durante il prebuild.
- `android/app/src/main/assets/models/`: destinazione generata temporanea, non inclusa nel commit Git.
