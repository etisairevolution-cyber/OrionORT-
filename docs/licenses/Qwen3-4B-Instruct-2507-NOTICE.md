# Qwen3-4B-Instruct-2507 · scheda tecnica e avviso

Il modello locale è **Qwen3-4B-Instruct-2507 Q4_K_M**. Il nome riportato è quello upstream e identifica il modello senza introdurre soprannomi o suggerire un’affiliazione o un’approvazione esterna.

## Specifiche verificate

La scheda upstream descrive un modello linguistico causale Instruct con circa **4,0 miliardi di parametri**, di cui circa **3,6 miliardi non-embedding**, **36 layer**, hidden size **2.560**, GQA con **32 teste Q e 8 teste KV**, pesi base **BF16** e contesto nativo massimo **262.144 token**. La release 2507 è indicata come modalità non-thinking. Si tratta di specifiche upstream, non di una valutazione indipendente del GGUF quantizzato.

Il file fornito è GGUF v3, architettura `qwen3`, con **398 tensori** e `general.file_type=15`, che corrisponde a **Q4_K_M** nell’enumerazione di llama.cpp. Il GGUF contiene **4.022.468.096 parametri**, misura **2.497.280.736 byte** e ha SHA-256 `2fde00ce69dd4899c70d020845e2638353015bba0fdf161b3eb965f2bca4464e`. L’app limita il contesto a **4.096 token**. Il download è separato e il GGUF non è incluso negli asset Android o nel repository.

Il file ricevuto è conservato byte per byte. OrionORT non ne ha modificato i pesi e non ha eseguito fine-tuning. Il nome upstream è usato per provenienza tecnica e licenza; OrionORT non è presentato come prodotto ufficiale o approvato da Qwen, UTTER o EuroLLM, e a tali soggetti non viene attribuita responsabilità per l’app o i suoi output.

## Licenza e avvisi

La licenza dichiarata nei metadati del modello è **Apache License 2.0**. Il testo integrale upstream è conservato senza rimuovere avvisi ed è distribuito nel repository, nella pagina legale dell’app e nel NOTICE Android generato.

La riga `Copyright 2024 Alibaba Cloud` compare nel boilerplate di esempio dell’appendice Apache. È mantenuta nel testo integrale della licenza, ma non è presentata come attribuzione autonoma verificata del singolo GGUF.

## Fonti

- [Scheda ufficiale Qwen3-4B-Instruct-2507](https://huggingface.co/Qwen/Qwen3-4B-Instruct-2507)
- [LICENSE upstream del repository Qwen](https://huggingface.co/Qwen/Qwen3-4B-Instruct-2507/raw/main/LICENSE)
- [Enumerazione dei tipi GGUF in llama.cpp](https://github.com/ggml-org/llama.cpp/blob/master/include/llama.h)
- [Testo Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0.txt)
