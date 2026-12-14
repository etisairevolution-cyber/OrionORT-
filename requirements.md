# Requisiti di prodotto — OrionORT

## Prodotto e interazione

OrionORT è un’app mobile Expo/React Native per conversazioni con modelli locali sul telefono. La chat mantiene la cronologia sul dispositivo, permette di selezionare e gestire i modelli locali, mostra lo stato di caricamento e conserva le impostazioni previste dal progetto. La configurazione automatica della chat (prompt interno, temperatura, top-p e gestione del contesto) resta non esposta e non modificabile dall’utente.

## Modelli locali e download

Il catalogo espone sette modelli distinti, divisi in Aggiuntive tra ORIONORT (30M, v2 base e v2 SFT aggiornato) e Assistenti AI (Llama 3.2 1B Instruct, Qwen3-4B-Instruct-2507, Qwen3.5-9B ed EuroLLM-9B-Instruct). I GGUF sono file separati, non inclusi nell’APK o nel repository. Si scaricano in memoria privata dell’app e diventano selezionabili soltanto dopo verifica di dimensione esatta e SHA-256. Le tre varianti ORIONORT-lite mantengono ID, file e selezioni distinti e contesto 512; v2 e v2 SFT aggiornato usano il completamento testuale GPT-2.

ORIONORT-lite v2 ha 97.737.216 parametri, architettura GPT-2 decoder-only con 12 layer, hidden size 768 e 12 teste; tokenizer byte-level BPE da 16.000 token; 512 token di contesto. È un esperimento educativo addestrato per 200 passi su circa 102.400 token derivati da quattro eBook italiani di Project Gutenberg, in CPU senza GPU. Non è instruction-tuned. Le sue generazioni possono essere antiquate, incoerenti o ripetitive e non vanno usate per fatti affidabili o decisioni importanti.

ORIONORT-lite v2 SFT aggiornato è una terza variante, con file GGUF F16 da 197.062.976 byte, SHA-256 `4f11c821c6b1de3d2661ea0cbc76df0c287655fef69653ff10490e2aec7dd00a` e contesto 512. Il report documenta 1.000 documenti FineWeb-2 nel continued pretraining e 494 esempi OASST1/OASST2 per SFT, con 38 esempi di validazione. I due valori di loss (FineWeb-2 7,8098→7,2677; SFT 7,2092→7,0202) provengono da dataset distinti e non sono direttamente confrontabili. Il test riportato ha 0/8 risposte corrette e coerenti; 119 parole riconoscibili indicano verbosità, non qualità. Non dichiarare un miglioramento conversazionale dimostrato né presentarlo come assistente affidabile. Dati e fonti sono registrati separatamente dal corpus Gutenberg della v2 base.

## Aggiuntive e informazioni sui modelli

Aggiuntive mostra due categorie selezionabili — ORIONORT e Assistenti AI — che filtrano il catalogo. Ogni scheda include punti di forza e limiti. La schermata include il pannello con il titolo esatto “Cosa abbiamo migliorato rispetto alla prima versione?”, una tabella comparativa ampliata a v1, v2 base e v2 SFT aggiornato e una sintesi che non dichiara un miglioramento conversazionale. Le loss su dataset diversi non sono direttamente confrontabili; il contesto delle varianti ORIONORT-lite resta 512 token.

Riferimenti & modelli documenta specifiche, limiti, provenienza e identità di ogni modello. Per la v2 SFT aggiornata presenta architettura e metadati verificati del file, due fasi di training, dati, loss, test 0/8 e limiti, con collegamenti a FineWeb-2, OASST1 e OASST2. Mantiene distinta la provenienza Gutenberg della v2 base e avverte che fuori dagli Stati Uniti va verificata la normativa locale per quei testi.

La Modalità online è annullata per ora: l’app indica che a febbraio si deciderà cosa farne e non fornisce una data di uscita.

## Privacy e funzionalità preesistenti

Inferenza, cronologia, memoria AI e preferenze chat sono salvate o elaborate localmente. La Ricerca sul web è una funzione online separata e trasmette al provider la domanda digitata; non deve inviare memoria o riepiloghi locali. Le funzionalità esistenti (personalizzazione dell’aspetto, dettatura locale, memoria AI, profilo e modalità online informativa) non devono essere alterate da questa modifica.

## Vincoli di consegna

Verificare il codice con TypeScript, lint e test. Non avviare una build APK/EAS o una build Android locale e non consegnare una nuova build finché l’utente non lo richiede esplicitamente. Tutti i pesi GGUF restano esclusi da Git e da qualsiasi asset APK.
