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
- [x] Impostare un prompt di sistema predefinito in italiano.
- [x] Rendere configurabili la finestra di contesto, la temperatura, top-p e la lunghezza massima della risposta.
- [x] Mostrare nella chat l’attribuzione esatta `Built with Llama · 3.2 1B Instruct`.
- [x] Aprire le impostazioni chat toccando l’icona a ingranaggio; rendere lì accessibili i controlli già previsti per finestra di contesto, temperatura, top-p e lunghezza massima della risposta, invece di mostrare soltanto una voce di licenza.
- [x] Includere nelle impostazioni la voce `Informazioni sul modello AI` con il testo fornito: `Questa applicazione utilizza il modello Llama 3.2 (1B Instruct) di Meta. Built with Llama. Attribuzione e Copyright. Llama 3.2 is licensed under the Llama 3.2 Community License, Copyright © Meta Platforms, Inc. All Rights Reserved. Condizioni d'uso. L'utilizzo del modello è soggetto ai termini della Llama 3.2 Community License Agreement e alla Acceptable Use Policy di Meta. Per consultare il testo integrale della licenza, visita: https://llama.com`.

## Interazione nella Preview Web

- [x] In Preview Web, consentire all’utente di scrivere e inviare un messaggio con il pulsante freccia per verificare il flusso visivo della chat; mostrare chiaramente che la risposta è solo un messaggio informativo di anteprima, perché il modello GGUF gira soltanto nell’app Android e non viene simulata un’inferenza reale.

## Errore touch della Preview Web

- [x] Correggere l’errore `Cannot find single active touch` segnalato sulla pagina `/` della Preview Web: quando il responder non ha registrato il touchstart dell’unico dito che resta attivo, recuperare il suo identificatore dall’elenco dei touch correnti del browser invece di lasciare la cronologia touch desincronizzata. L’APK usa il runtime touch Android nativo; la correzione è limitata a React Native Web.
