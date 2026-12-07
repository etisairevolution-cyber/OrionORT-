# EuroLLM-9B-Instruct Q3_K_L — provenienza e avvisi

Il file fornito e ospitato per il download separato misura 4.913.847.008 byte e ha SHA-256 `8b81c00366fd6e8edb1ebddfa96b5f17d6e266cd6d4984afe9b669eeb3699d3c`. Il parser GGUF ha rilevato v3, architettura `llama`, nome EuroLLM 9B Instruct, 381 tensori, 9.152.319.488 parametri sommando le forme, `general.file_type=13`, template chat `im_start/im_end`, contesto 4096, embedding 4096, 42 layer, 32 teste Q e 8 KV. llama.cpp enumera `LLAMA_FTYPE_MOSTLY_Q3_K_L = 13`.

Il model card UTTER riporta circa 9B/9,154B parametri, 35 lingue (italiano incluso), training dichiarato e licenza Apache 2.0. Il repository GGUF QuantFactory dichiara Apache 2.0 e indica la conversione/quantizzazione con llama.cpp. La listing pubblica Q3_K_L riporta 4.913.846.624 byte e hash LFS `e67b801d93e2691e7183a2a3af0cd5c11a38a3b69090f76f6fb65403d68b4d52`; il file dell’utente ha dimensione e SHA-256 differenti, quindi non è attestato come copia byte-per-byte di quella voce del repository. Il checksum registrato dall’app garantisce solo che l’utente riceva il preciso allegato verificato in questo progetto.

La scheda tecnica upstream descrive Transformer denso con 42 layer, hidden size 4096, FFN 12288, GQA 32/8, SwiGLU, RMSNorm, RoPE theta 10000 e contesto 4096. La compatibilità architetturale con llama.cpp non dimostra l’inferenza su telefoni; memoria, prestazioni e funzionamento end-to-end non sono stati verificati su device.

Il metadato del file e le schede upstream dichiarano Apache-2.0. Il testo integrale ufficiale Apache 2.0 è copiato in `assets/license-catalog.json`, nelle informazioni legali, in `docs/licenses/Apache-2.0-EuroLLM-9B-Instruct.txt` e nell’output `docs/licenses/NOTICE.txt`. Non si inventa un avviso di copyright: la documentazione menziona l’origine nei metadati e distingue il file allegato dalla copia pubblica QuantFactory.

## Fonti

- [Model card EuroLLM-9B-Instruct](https://huggingface.co/utter-project/EuroLLM-9B-Instruct)
- [API metadati modello upstream](https://huggingface.co/api/models/utter-project/EuroLLM-9B-Instruct)
- [Scheda QuantFactory EuroLLM GGUF](https://huggingface.co/QuantFactory/EuroLLM-9B-Instruct-GGUF)
- [README della quantizzazione](https://huggingface.co/QuantFactory/EuroLLM-9B-Instruct-GGUF/raw/main/README.md)
- [Metadati repository e file Q3_K_L](https://huggingface.co/api/models/QuantFactory/EuroLLM-9B-Instruct-GGUF/tree/main?recursive=true&expand=true)
- [Report tecnico](https://arxiv.org/abs/2506.04079)
- [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0.txt)
- [Enumerazione file type llama.cpp](https://github.com/ggml-org/llama.cpp/blob/master/include/llama.h)
