
## Update 2026-12-28 23:47 UTC+1 - dizionari assemblati, test quasi verde
- Assemblaggio COMPLETATO: /tmp/i18n2_assemble.py (blocchi 40, sequenziale) ha completato tutte le 25 lingue a 573 chiavi IT2; rigenerato lib/locales-data.ts (2.2MB): 694 chiavi/lingua per tutte le 25 (121 base + 573 IT2). Rimossa chiave extra vi announce107.h6 (solo base vi) per uniformita.
- pnpm test: 105 passed, 1 failed, 1 skipped. Unico fail: tests/i18n.test.ts nuovo test "has a translation for every used key" cattura falsi positivi da altre funzioni chiamate t(...) (es. setStatus(t?) no: chiavi 'code','state','error','sessionToken','content-type','appDevServerReady','SHA-256','uddg' da variabili/costanti non-i18n). FIX: restringere regex chiavi usate a prefissi noti (chat.,history.,settings.,web.,voice.,memory.,assistants.,online.,additional.,refs.,legal.,profile.,announce...,release...,common.,modelDetail.,modelLabel.,downloadError.,localError.,backup.,tab.) oppure filtrare usedKeys a chiavi con punto e prefisso in allowlist; oppure verificare solo chiavi presenti in en + placeholder test separato.
- tsc prima dell'assemblaggio: PASS (exit 0). Dopo assemblaggio da ricontrollare (locales-data as const, localized-errors).
- DA FARE SUBITO: fix test falsi positivi -> pnpm test (atteso 106 passed) -> npx tsc --noEmit -> npx expo config --type public -> pnpm lint -> git diff --check -> audit residui IT UI (riferimenti/legal docs lunghi restano IT/EN ufficiali per scelta; prompt interni invariati) -> commit -> push origin main -> attendere GitHub Actions build-android-apk -> verificare release v1.0.10 + APK asset. NON dichiarare pubblicazione finche workflow+asset non verificati.
- Versione gia impostata: app.config.ts 1.0.10/versionCode 10; workflow 1.0.10; release-notes-modal 1.0.10; lib/app-releases.ts chiavi i18n 1.0.5-1.0.10.
- Errori download/locali: sentinel DOWNLOAD_ERROR:/LOCAL_ERROR: in lib/model-download*.ts, backup.ts, chat-backgrounds.ts, personal-assistants.ts, voice-runtime.android.ts, llama-runtime.ts; tradotti via lib/localized-errors.ts (localizeErrorMessage/localizeSentinel/isNotInstalledError) usati in additional.tsx, (tabs)/index.tsx, personal-assistants.tsx, chat-settings-modal.tsx, voice-input-button.android.tsx.
- references.tsx: paragrafi descrittivi collegati a t() (refs.llamaIntroFull, qwen*, euro*, lite*, apex*, generators*); chiusure JSX duplicate corrette; tsc passava.
- chat-settings-modal: BackgroundControl ora ha useLanguage interno.

## Update 2026-12-28 23:48 UTC+1 - verifiche finali verdi, commit 1.0.10
- tests/i18n.test.ts corretto (regex \bt\( con punto + prefissi noti): pnpm test = 106 passed, 1 skipped (auth.logout preesistente).
- npx tsc --noEmit: exit 0. npx expo config --type public: versionCode 10 OK. pnpm lint: 0 errors, 21 warnings (deps hook 't'/'locale' e variabili inutilizzate preesistenti, non bloccanti).
- git diff --check: OK. Audit residui UI italiani: solo titolo tecnico corretto in references.tsx ("ORIONORT-lite: un piccolo modello linguistico italiano" = nome/descrizione del modello, non UI da tradurre).
- Dizionario: 25 lingue x 694 chiavi, placeholder allineati (test i18n). Prima apertura inglese invariata (resolveInitialLocale -> en).
- Prossimo: commit 1.0.10 su main, push origin, attendere GitHub Actions build-android-apk, verificare release v1.0.10 + asset APK orionort-1.0.10.apk.
