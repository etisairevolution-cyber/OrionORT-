# Llama Chat Mobile — TODO

## APK Android con modello locale

- [x] Creare l’app Android nativa basata sul progetto React Native/Expo esistente e configurarla per produrre un APK installabile.
- [ ] Includere nel pacchetto dell’app il modello `llama-3.2-1b-instruct-q4_k_m.gguf` fornito dall’utente, circa 771 MB, gestendo correttamente copia e accesso al file sul dispositivo. Il plugin di prebuild inserisce il file negli asset Android nativi e lo verifica con SHA-256; il runtime lo copia nell’area privata dell’app. Il sorgente remoto è ora fissato alla revisione pubblica il cui SHA-256 coincide con il file fornito. Il pacchetto APK non è stato ancora generato, quindi l’inclusione effettiva nell’APK non è verificata.
- [ ] Eseguire l’inferenza sul telefono tramite il binding nativo llama.cpp per React Native/Expo compatibile con GGUF, senza dipendere da API AI esterne. Il runtime Android è implementato; rimane da eseguire il test sul dispositivo/build installata.
- [ ] Configurare la build Android e verificare il flusso completo di caricamento del modello, invio di un messaggio e risposta sul dispositivo o nell’ambiente nativo disponibile. Il profilo EAS `preview` produce APK. Il plugin non richiede più l’indirizzo Preview specifico della Sessione; il build remoto deve ancora essere rilanciato e verificato.
- [ ] Correggere il fallimento della build Android APK segnalato nella fase `Run gradlew` e rendere la configurazione pronta per un nuovo tentativo dal pannello Build Mobile. Come mitigazione del carico nativo sono configurati `arm64-v8a`, due varianti llama.rn, compressione esclusa per il GGUF e non più di due worker Gradle; il messaggio disponibile non identifica la task o l’eccezione Gradle specifica, quindi l’esito resta da confermare con una build riuscita o con i dettagli completi della fase.

## Esperienza chat e impostazioni

- [x] Realizzare un’interfaccia chat moderna e pulita con messaggi dell’utente e dell’assistente e una casella di input per le richieste.
- [x] Mantenere la cronologia della conversazione durante l’uso e passarla al modello rispettando la finestra di contesto configurata.
- [x] Mostrare indicatori di caricamento durante l’inizializzazione del modello e la generazione delle risposte, e gestire chiaramente gli errori nativi.
- [x] Impostare un prompt di sistema predefinito in italiano.
- [x] Rendere configurabili la finestra di contesto, la temperatura, top-p e la lunghezza massima della risposta.

## Interazione nella Preview Web

- [x] In Preview Web, consentire all’utente di scrivere e inviare un messaggio con il pulsante freccia per verificare il flusso visivo della chat; mostrare chiaramente che la risposta è solo un messaggio informativo di anteprima, perché il modello GGUF gira soltanto nell’app Android e non viene simulata un’inferenza reale.

## Errore touch della Preview Web

- [x] Correggere l’errore `Cannot find single active touch` segnalato sulla pagina `/` della Preview Web: quando il responder non ha registrato il touchstart dell’unico dito che resta attivo, recuperare il suo identificatore dall’elenco dei touch correnti del browser invece di lasciare la cronologia touch desincronizzata. L’APK usa il runtime touch Android nativo; la correzione è limitata a React Native Web.
