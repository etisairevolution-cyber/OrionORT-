# ORIONORT-Nova · scheda tecnica e avviso del modello

**ORIONORT-Nova** è il nome descrittivo usato nell’app per il file del modello di base **Qwen3-4B-Instruct-2507**, quantizzato in **Q4_K_M**. Il soprannome non indica un modello ufficiale Qwen, una collaborazione o un’approvazione esterna.

## Specifiche verificate

La scheda ufficiale Qwen descrive Qwen3-4B-Instruct-2507 come un modello linguistico causale Instruct sottoposto a pretraining e post-training. Riporta circa **4,0 miliardi di parametri**, di cui circa **3,6 miliardi non-embedding**, **36 layer**, **32 teste Q** e **8 teste KV** con GQA e un contesto nativo massimo di **262.144 token**. La versione 2507 supporta la sola modalità non-thinking. La scheda indica BF16 per i pesi del modello base; il file usato nell’app è invece una quantizzazione GGUF Q4_K_M. I risultati e le capacità descritti nella scheda Qwen sono dichiarazioni upstream, non una valutazione indipendente del file quantizzato eseguita da OrionORT.

Il GGUF fornito dall’utente è versione **3**, architettura `qwen3`, variante `Instruct`/`2507`, dimensione nominale `4B`, dimensione degli embedding **2.560**, **398 tensori** e `general.file_type=15`. Nell’enumerazione `llama.cpp`, il valore 15 corrisponde a `LLAMA_FTYPE_MOSTLY_Q4_K_M`; questa corrispondenza identifica la quantizzazione dichiarata dai metadati. Il file contiene **4.022.468.096 parametri**, misura esattamente **2.497.280.736 byte** (circa **2,497 GB** o **2,326 GiB**) e ha SHA-256 `2fde00ce69dd4899c70d020845e2638353015bba0fdf161b3eb965f2bca4464e`.

Nell’app OrionORT il contesto è impostato a **4.096 token** per contenere l’uso di memoria sui dispositivi mobili. Questo è un limite dell’integrazione locale, non il massimo nativo dichiarato da Qwen e non una promessa che la finestra da 262.144 token sia utilizzabile sul telefono. Il GGUF viene scaricato separatamente, non è incluso negli asset Android/APK e, dopo il download verificato, può essere usato offline.

I metadati GGUF identificano il modello di base e collegano la licenza al repository ufficiale, ma non indicano una fonte distinta per la conversione/quantizzazione. Perciò questo avviso non attribuisce il file quantizzato a un distributore o convertitore terzo. Il file ricevuto dall’utente è conservato byte per byte: OrionORT non ha modificato i pesi né eseguito fine-tuning.

## Licenza e attribuzione

I metadati del file dichiarano **Apache-2.0** e collegano il testo di licenza al repository ufficiale Qwen. Il file upstream `LICENSE` è stato usato come testo integrale della licenza distribuita, mantenendo l’avviso originale **Copyright 2024 Alibaba Cloud**. La stessa copia completa è presente in [`Apache-2.0.txt`](Apache-2.0.txt), nel catalogo `assets/license-catalog.json`, nella schermata Informazioni sul modello AI e nel `NOTICE.txt` generato per Android. Non sono stati rimossi gli avvisi originali.

Il nome Qwen e il nome upstream sono riportati solo per identificare il modello e la sua provenienza tecnica e legale. **ORIONORT-Nova non è un prodotto ufficiale né approvato da Qwen, UTTER o EuroLLM**; non viene attribuita a tali soggetti responsabilità per OrionORT o per eventuali errori e output generati dal modello.

## Fonti

- [Scheda ufficiale Qwen3-4B-Instruct-2507](https://huggingface.co/Qwen/Qwen3-4B-Instruct-2507)
- [LICENSE upstream del repository Qwen](https://huggingface.co/Qwen/Qwen3-4B-Instruct-2507/raw/main/LICENSE)
- [Enumerazione dei tipi GGUF in llama.cpp](https://github.com/ggml-org/llama.cpp/blob/master/include/llama.h)
- [Testo Apache License 2.0 ufficiale](https://www.apache.org/licenses/LICENSE-2.0.txt)
