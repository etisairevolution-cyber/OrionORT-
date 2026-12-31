# Modelli preimpostati candidati — verifica 2026-12-31

Vincoli applicati: GGUF scaricabile senza autenticazione, Apache-2.0 verificabile, quantizzazione almeno Q6, massimo 3.000.000.000 byte, SHA-256 pubblicato dall’API Hugging Face, compatibilità prevista con llama.cpp/llama.rn.

## Phi

- Phi-2 Q6_K — `phi-2.Q6_K.gguf`, 2.285.067.296 byte, SHA-256 `359dd1f0a39ca38190a104a9360cbf204bc48e214e7aa951574ed5bcdae5c1d3`.
- Phi-2 Q8_0 — `phi-2.Q8_0.gguf`, 2.958.040.096 byte, SHA-256 `2cd5ac8a6526c3111836160ef73d53f6ed9cbccb46896a233a6a4cf6ea3226d1`.
- Repository: https://huggingface.co/RichardErkhov/unsloth_-_phi-2-gguf
- Download Q6: https://huggingface.co/RichardErkhov/unsloth_-_phi-2-gguf/resolve/main/phi-2.Q6_K.gguf?download=true
- Download Q8: https://huggingface.co/RichardErkhov/unsloth_-_phi-2-gguf/resolve/main/phi-2.Q8_0.gguf?download=true

## Granite

- Granite-4.0-H-1B Q6_K — `granite-4.0-h-1b-Q6_K.gguf`, 1.205.163.488 byte, SHA-256 `93ef6ecaa8b5006153a3518d346a760f38a81607cfbf57c3a8140a0cac72b175`.
- Granite-4.0-Micro 3B Q6_K — `granite-4.0-micro-Q6_K.gguf`, 2.795.618.048 byte, SHA-256 `f55d3414e2c8650c1a1d718d5e6cbf0b06b78f17668d047d28b69ab82445ba0d`.
- Repository 1B: https://huggingface.co/ibm-granite/granite-4.0-h-1b-GGUF
- Repository 3B: https://huggingface.co/unsloth/granite-4.0-micro-GGUF

## SmolLM

- SmolLM2 360M Instruct Q6_K — `SmolLM2-360M-Instruct-Q6_K.gguf`, 367.358.560 byte, SHA-256 `228455ecf8de8093ec793c5f458b995e68d90d1a6b4864441f026719312d08ed`.
- SmolLM3 3B 128K Q6_K — `SmolLM3-3B-128K-Q6_K.gguf`, 2.530.861.664 byte, SHA-256 `a7f8e2b61c48d769c6b568b15d532ce1702d7ccbbaaaa01e00e5bc831512b160`.
- Repository 360M: https://huggingface.co/unsloth/SmolLM2-360M-Instruct-GGUF
- Repository 3B: https://huggingface.co/unsloth/SmolLM3-3B-128K-GGUF

## DeepSeek Coder

- DeepSeek Coder 1.3B Kexer Q6_K — `deepseek-coder-1.3B-kexer.Q6_K.gguf`, 1.171.536.352 byte, SHA-256 `3da490fa2c294cd8fd0c77607486ec32416f334fe38ac2d19a8670a36bb9b5df`.
- DeepSeek Coder 1.3B Kexer Q8_0 — `deepseek-coder-1.3B-kexer.Q8_0.gguf`, 1.432.091.104 byte, SHA-256 `39bbfc0522ec3a41bd82b49f9087353c722b54a905707f2561e7b2b58a6749cb`.
- Repository: https://huggingface.co/QuantFactory/deepseek-coder-1.3B-kexer-GGUF
- Nota: variante specializzata per Kotlin, non coder generale.

## StarCoder

- StarCoderBase 1B Q6_K — `starcoderbase1b.Q6_K.gguf`, 989.699.584 byte, SHA-256 `5f216a13c4e2f7944d384ebf26399642c8ed69d007b130cefe4ed5e1bd279385`.
- Repository: https://huggingface.co/mradermacher/starcoderbase1b-GGUF
- Non è stato trovato un secondo StarCoder conforme ad Apache-2.0, Q6+ e massimo 3 GB.

## Famiglie senza candidato approvato

SeedCoder, Gemma e Mistral non hanno prodotto un candidato verificabile che soddisfacesse contemporaneamente tutti i vincoli richiesti; non vengono aggiunte senza una verifica completa.
