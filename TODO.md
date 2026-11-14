# Llama Chat Mobile — TODO

## APK Android con modello locale

- [x] Creare l’app Android nativa basata sul progetto React Native/Expo esistente e configurarla per produrre un APK installabile.
- [ ] Includere nel pacchetto dell’app il modello `llama-3.2-1b-instruct-q4_k_m.gguf` fornito dall’utente, circa 771 MB, gestendo correttamente copia e accesso al file sul dispositivo. Il plugin di prebuild inserisce il file negli asset Android nativi e lo verifica con SHA-256; il runtime lo copia nell’area privata dell’app. Il sorgente remoto è ora fissato alla revisione pubblica il cui SHA-256 coincide con il file fornito. Il pacchetto APK non è stato ancora generato, quindi l’inclusione effettiva nell’APK non è verificata.
- [ ] Eseguire l’inferenza sul telefono tramite il binding nativo llama.cpp per React Native/Expo compatibile con GGUF, senza dipendere da API AI esterne. Il runtime Android è implementato; rimane da eseguire il test sul dispositivo/build installata.
- [ ] Configurare la build Android e verificare il flusso completo di caricamento del modello, invio di un messaggio e risposta sul dispositivo o nell’ambiente nativo disponibile. Il profilo EAS `preview` produce APK. Il plugin non richiede più l’indirizzo Preview specifico della Sessione; il build remoto deve ancora essere rilanciato e verificato.
- [x] Correggere il fallimento della build Android APK segnalato nella fase `Run gradlew` e rendere la configurazione pronta per un nuovo tentativo dal pannello Build Mobile. La causa era `:dr.pogodin_react-native-fs:generateCodegenSchemaFromJavaScript`, con l’errore `Unrecognized generic type 'ArrayBuffer'` nella specifica Codegen di RNFS. RNFS è stato rimosso e la copia dagli asset Android è stata trasferita a `expo-file-system`; `pnpm check`, `pnpm lint`, 25 test e l’autolinking Android passano. La nuova build EAS dal sorgente corretto e la prova su dispositivo restano da eseguire.

## Esperienza chat e impostazioni

- [x] Realizzare un’interfaccia chat moderna e pulita con messaggi dell’utente e dell’assistente e una casella di input per le richieste.
- [x] Mantenere la cronologia della conversazione durante l’uso e passarla al modello rispettando la finestra di contesto configurata.
- [x] Mostrare indicatori di caricamento durante l’inizializzazione del modello e la generazione delle risposte, e gestire chiaramente gli errori nativi.
- [x] Impostare internamente un prompt di sistema predefinito in italiano senza mostrarne il testo all’utente.
- [x] Fissare internamente temperatura `0.5` e top-p `0.8` senza mostrare i valori o controlli modificabili; gestire automaticamente la finestra di contesto per la chat.
- [x] Mostrare nella chat l’attribuzione esatta `Built with Llama · 3.2 1B Instruct`.
- [x] Mantenere l’icona a ingranaggio che apre le impostazioni chat, mostrando la configurazione automatica come non modificabile e senza esporre il prompt di sistema.
- [x] Includere nelle impostazioni la voce `Informazioni sul modello AI` con il testo fornito: `Questa applicazione utilizza il modello Llama 3.2 (1B Instruct) di Meta. Built with Llama. Attribuzione e Copyright. Llama 3.2 is licensed under the Llama 3.2 Community License, Copyright © Meta Platforms, Inc. All Rights Reserved. Condizioni d'uso. L'utilizzo del modello è soggetto ai termini della Llama 3.2 Community License Agreement e alla Acceptable Use Policy di Meta. Per consultare il testo integrale della licenza, visita: https://llama.com`.
- [x] Aggiungere una cronologia di chat separate accessibile dall’interfaccia tramite pulsante; mostrarne titolo, anteprima e data, consentire di riaprire o eliminare la conversazione scelta e conservarla localmente anche dopo la chiusura dell’app. Migrare senza perdita la conversazione singola già salvata alla nuova cronologia.
- [x] Usare una finestra di contesto adattiva: man mano che una chat cresce, convertire progressivamente i messaggi più vecchi in una sintesi interna in base al carico di token, mantenendo i messaggi originali nella cronologia visualizzata e i messaggi più recenti per esteso nel contesto.
- [x] Non applicare un limite fisso breve alla lunghezza delle risposte: calcolare dinamicamente lo spazio di generazione rimasto nella finestra di contesto, guidare il modello a rispondere quanto serve e concludere, e fermare la generazione al termine del modello o al limite tecnico del contesto per evitare output infinito.

## Trascrizione vocale sul dispositivo

- [ ] Aggiungere alla chat Android un pulsante microfono che avvia e interrompe la registrazione della voce. Trascrivere l’audio in italiano interamente sul dispositivo, senza inviare audio a servizi esterni o backend, e inserire il testo riconosciuto nella casella di composizione così che l’utente possa rivederlo e modificarlo prima di inviarlo. Gestire la richiesta del permesso microfono, gli stati di registrazione/trascrizione e gli errori; eliminare l’audio temporaneo dopo l’uso. Includere nell’APK un modello Whisper multilingue quantizzato per rendere la trascrizione disponibile anche senza rete dopo l’installazione. Nella Preview Web non simulare la trascrizione nativa. Il pulsante, il runtime locale PCM16 e gli stati di errore sono implementati; il prebuild Android è riuscito e ha verificato l’integrità del file Whisper `ggml-tiny-q5_1.bin` (32.152.673 byte), oltre al GGUF Llama; `RECORD_AUDIO` è presente nel manifest generato. I controlli dopo il permesso e dopo `stream.start()` annullano l’avvio se la schermata viene smontata o l’app lascia il primo piano. TypeScript, lint e 37 test passano (1 test preesistente è saltato). Restano da generare un APK EAS e provare registrazione/trascrizione su un dispositivo reale.

## Interazione nella Preview Web

- [x] In Preview Web, consentire all’utente di scrivere e inviare un messaggio con il pulsante freccia per verificare il flusso visivo della chat; mostrare chiaramente che la risposta è solo un messaggio informativo di anteprima, perché il modello GGUF gira soltanto nell’app Android e non viene simulata un’inferenza reale.

## Errore touch della Preview Web

- [x] Correggere l’errore `Cannot find single active touch` segnalato sulla pagina `/` della Preview Web: quando il responder non ha registrato il touchstart dell’unico dito che resta attivo, recuperare il suo identificatore dall’elenco dei touch correnti del browser invece di lasciare la cronologia touch desincronizzata. L’APK usa il runtime touch Android nativo; la correzione è limitata a React Native Web.
