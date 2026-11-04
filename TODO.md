# Llama Chat Mobile — TODO

## APK Android con modello locale

- [x] Creare l’app Android nativa basata sul progetto React Native/Expo esistente e configurarla per produrre un APK installabile.
- [ ] Includere nel pacchetto dell’app il modello `llama-3.2-1b-instruct-q4_k_m.gguf` fornito dall’utente, circa 771 MB, gestendo correttamente copia e accesso al file sul dispositivo. Il plugin di prebuild inserisce il file negli asset Android nativi e lo verifica con SHA-256; il runtime lo copia nell’area privata dell’app. Il pacchetto APK non è stato ancora generato, quindi l’inclusione effettiva nell’APK non è verificata.
- [ ] Eseguire l’inferenza sul telefono tramite il binding nativo llama.cpp per React Native/Expo compatibile con GGUF, senza dipendere da API AI esterne. Il runtime Android è implementato; rimane da eseguire il test sul dispositivo/build installata.
- [ ] Configurare la build Android e verificare il flusso completo di caricamento del modello, invio di un messaggio e risposta sul dispositivo o nell’ambiente nativo disponibile. Il profilo EAS `preview` produce APK, ma il build remoto gestito e il test nativo non sono ancora stati eseguiti.

## Esperienza chat e impostazioni

- [x] Realizzare un’interfaccia chat moderna e pulita con messaggi dell’utente e dell’assistente e una casella di input per le richieste.
- [x] Mantenere la cronologia della conversazione durante l’uso e passarla al modello rispettando la finestra di contesto configurata.
- [x] Mostrare indicatori di caricamento durante l’inizializzazione del modello e la generazione delle risposte, e gestire chiaramente gli errori nativi.
- [x] Impostare un prompt di sistema predefinito in italiano.
- [x] Rendere configurabili la finestra di contesto, la temperatura, top-p e la lunghezza massima della risposta.
