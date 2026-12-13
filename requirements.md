# Requisiti di prodotto — OrionORT

## Prodotto e interazione

OrionORT è un’app mobile Expo/React Native per conversazioni con modelli locali sul telefono. La chat mantiene la cronologia sul dispositivo, permette di selezionare e gestire i modelli locali, mostra lo stato di caricamento e conserva le impostazioni previste dal progetto. La configurazione automatica della chat (prompt interno, temperatura, top-p e gestione del contesto) resta non esposta e non modificabile dall’utente.

## Modelli locali e download

Il catalogo espone sei modelli: Llama 3.2 1B Instruct, ORIONORT-lite 30M, ORIONORT-lite v2, Qwen3-4B-Instruct-2507, Qwen3.5-9B ed EuroLLM-9B-Instruct. I GGUF sono file separati, non inclusi nell’APK o nel repository. Si scaricano da Aggiuntive, in memoria privata dell’app, e diventano selezionabili soltanto dopo la verifica della dimensione esatta e dello SHA-256. Le versioni 30M e v2 mantengono ID, file e selezione distinti; la v2 usa contesto di 512 token e completamento testuale GPT-2.

ORIONORT-lite v2 ha 97.737.216 parametri, architettura GPT-2 decoder-only con 12 layer, hidden size 768 e 12 teste; tokenizer byte-level BPE da 16.000 token; 512 token di contesto. È un esperimento educativo addestrato per 200 passi su circa 102.400 token derivati da quattro eBook italiani di Project Gutenberg, in CPU senza GPU. Non è instruction-tuned. Le sue generazioni possono essere antiquate, incoerenti o ripetitive e non vanno usate per fatti affidabili o decisioni importanti.

## Aggiuntive e informazioni sui modelli

Aggiuntive mostra catalogo, dimensione, avanzamento, integrità, stato installato, selezione, annullamento e rimozione dei modelli. La schermata include il pannello con il titolo esatto “Cosa abbiamo migliorato rispetto alla prima versione?”, una tabella comparativa v1/v2 e una sintesi. La UI distingue i cambiamenti tecnici da una prova di qualità: le loss delle due versioni non sono direttamente confrontabili, il contesto resta 512 token e la v2 non è instruction-tuned.

Riferimenti & modelli documenta le specifiche, i limiti, la provenienza e l’identità di ogni modello. Per ORIONORT-lite v2 presenta l’architettura, il tokenizer, l’addestramento, la loss riportata, i metadati verificati del file e i quattro eBook con i collegamenti ai rispettivi record e ai termini Project Gutenberg. Avverte che fuori dagli Stati Uniti va verificata la normativa locale.

## Privacy e funzionalità preesistenti

Inferenza, cronologia, memoria AI e preferenze chat sono salvate o elaborate localmente. La Ricerca sul web è una funzione online separata e trasmette al provider la domanda digitata; non deve inviare memoria o riepiloghi locali. Le funzionalità esistenti (personalizzazione dell’aspetto, dettatura locale, memoria AI, profilo e modalità online informativa) non devono essere alterate da questa modifica.

## Vincoli di consegna

Verificare il codice con TypeScript, lint e test. Non avviare una build APK/EAS o una build Android locale e non consegnare una nuova build finché l’utente non lo richiede esplicitamente. I pesi della v2 restano esclusi da Git e da qualsiasi asset APK.
