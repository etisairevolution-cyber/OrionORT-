# Qwen3.5-9B · scheda tecnica e avviso

Il modello selezionabile nell’app è **Qwen3.5-9B Q3_K_M**, fornito come download separato. La documentazione upstream descrive un modello linguistico da **9 miliardi di parametri** con componenti di visione. Le specifiche pubblicate includono 32 layer in otto gruppi ripetuti, con tre blocchi Gated DeltaNet e un blocco Gated Attention per gruppo; hidden size 4.096, FFN intermedia 12.288, architettura ibrida, supporto multilingue, Multi-Token Prediction e Thinking predefinito. Il contesto upstream è 262.144 token, estendibile a 1.010.000 con scaling YaRN. Queste sono specifiche del modello upstream e non del contesto applicativo.

Il GGUF fornito è versione 3, architettura `qwen35`, `general.file_type=12` (Q3_K_M) e **427 tensori**. La somma delle forme dei tensori è **8.953.803.264 parametri**, mentre il conteggio dichiarato upstream per il modello linguistico è **9 miliardi**. Il file misura **4.673.643.744 byte** e ha SHA-256 `8fed90306e4f019e2bf35f3766470b7bc59ea1a9dae00f5ceb20b43cb5514393`.

Il GGUF allegato non contiene tensori per la visione. Nell’app è impostato un contesto prudente di **4.096 token** e sono supportate soltanto conversazioni testuali: immagini, video e tool calling non sono operativi nella UI o nel runtime attuale. Non si attribuisce al file la ripartizione numerica 9,7B complessivi/450M vision, che non è confermata dalle fonti upstream consultate. Prestazioni, memoria e compatibilità non sono state provate su telefoni. Il file è scaricato separatamente e non è incluso negli asset Android o nel repository Git.

## Licenza e avvisi

La licenza dichiarata dal modello upstream è **Apache License 2.0**. Il testo integrale è conservato in [`Apache-2.0-Qwen3.5-9B.txt`](Apache-2.0-Qwen3.5-9B.txt), nella pagina legale dell’app e nel NOTICE Android generato.

La riga `Copyright 2026 Alibaba Cloud` compare nel boilerplate di esempio dell’appendice Apache. È mantenuta nel testo integrale della licenza, ma non è presentata come attribuzione autonoma verificata del singolo GGUF.

Il nome Qwen3.5-9B identifica la provenienza upstream e non implica affiliazione o approvazione. Il file fornito è conservato byte per byte; OrionORT non ne ha modificato i pesi e non ha eseguito fine-tuning.

## Fonti

- [Scheda upstream Qwen3.5-9B](https://huggingface.co/Qwen/Qwen3.5-9B)
- [Configurazione upstream Qwen3.5-9B](https://huggingface.co/Qwen/Qwen3.5-9B/blob/main/config.json)
- [LICENSE upstream Qwen3.5-9B](https://huggingface.co/Qwen/Qwen3.5-9B/raw/main/LICENSE)
- [Definizione Q3_K_M in llama.cpp](https://github.com/ggml-org/llama.cpp/blob/master/include/llama.h)
- [Testo Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0.txt)
