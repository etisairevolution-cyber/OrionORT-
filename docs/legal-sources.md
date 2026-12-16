# Fonti per le bozze legali OrionORT

Verifica delle fonti eseguita il 3 dicembre 2026. Questo file documenta le fonti consultate per la bozza in `app/legal.tsx`; non è un parere legale né una dichiarazione di conformità.

## Materiali Meta Llama

- Llama 3.2 Community License Agreement, versione rilasciata il 25 settembre 2024: https://dev.meta.ai/llama/llama3_2/license
- Copia nel repository Meta: https://github.com/meta-llama/llama-models/blob/main/models/llama3_2/LICENSE
- Llama 3.2 Acceptable Use Policy: https://www.llama.com/llama3_2/use-policy
- La licenza Meta richiede, in caso di distribuzione dei materiali Llama o di prodotti che li contengono, una copia dell'accordo e la dicitura “Built with Llama”; richiama inoltre l'AUP. Il testo Meta è quindi mantenuto distinto dalla bozza proprietaria OrionORT.

## Componenti open source

I testi MIT pubblicati sul portale sono riutilizzati dal catalogo versionato in `assets/license-catalog.json`, con i relativi avvisi e link alle fonti indicate nel catalogo:

- llama.cpp: https://github.com/ggml-org/llama.cpp/blob/master/LICENSE
- llama.rn: https://github.com/mybigday/llama.rn
- whisper.cpp: https://github.com/ggml-org/whisper.cpp
- whisper.rn: https://github.com/mybigday/whisper.rn
- stable-diffusion.cpp, revisione fissata: https://github.com/leejet/stable-diffusion.cpp/tree/c48ce0100162b7ee95638844b5d21602b5f7f4fc
- ggml annidato, revisione fissata: https://github.com/ggml-org/ggml/tree/5db9ef67837ac4595b7d1470ef8070bf6c69b0f3
- Oniguruma BSD-2-Clause, utf8proc MIT con avviso dati Unicode e Darts clone BSD sono documentati dai file vendorizzati nella revisione stable-diffusion.cpp sopra.
- ZIP MIT: https://github.com/kuba--/zip/blob/master/LICENSE.txt; miniz conserva le dichiarazioni MIT e Unlicense incorporate nel file `thirdparty/miniz.h` della revisione fissata.

## Fonti ufficiali UE

- Regolamento (UE) 2024/1689 sull'intelligenza artificiale: https://eur-lex.europa.eu/eli/reg/2024/1689/oj/eng
- Regolamento (UE) 2016/679, GDPR: https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng
- Direttiva (UE) 2019/770 sui contratti per la fornitura di contenuto e servizi digitali: https://eur-lex.europa.eu/eli/dir/2019/770/oj/eng

## Cautele

- Il repository non contiene una licenza propria di OrionORT/ORIONORT-lite; la licenza proprietaria nella pagina è una bozza esplicitamente non efficace.
- Prima della pubblicazione vanno verificati titolarità e diritti su ORIONORT-lite, identità e contatti del titolare, data di efficacia, legge/foro, lingua prevalente, procedimento di accettazione, informativa privacy e adeguatezza dei termini al modello di distribuzione.
- Le fonti normative UE sono linkate come riferimenti; la presenza dei link o delle clausole non certifica la conformità del prodotto o del titolare.
