import { router } from "expo-router";
import { useState } from "react";
import {
  Image,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { APACHE_2_0_LICENSE_TEXT, APACHE_2_0_LICENSE_URL } from "@/lib/apache-license";
import {
  FLUX2_RUNTIME_COMPONENTS,
  FLUX2_RUNTIME_TOTAL_BYTES,
  IMAGE_GENERATOR_MODELS,
} from "@/lib/generator-catalog";

type Language = "it" | "en";

type ThirdPartyLicense = {
  id: string;
  name: string;
  role: string;
  license: string;
  copyright: string;
  sourceUrl: string;
  text: string;
};

type LicenseCatalog = {
  llamaLicense: {
    title: string;
    releaseDate: string;
    sourceUrl: string;
    repositoryUrl: string;
    text: string;
  };
  qwen3License: {
    title: string;
    sourceUrl: string;
    text: string;
  };
  qwen3ModelNotice: {
    parameters: number;
    bytes: number;
    sha256: string;
    upstreamName: string;
    upstreamLicense: string;
    upstreamLicenseUrl: string;
    modificationNotice: string;
    relationshipNotice: string;
  };
  qwen35License: {
    title: string;
    sourceUrl: string;
    text: string;
  };
  euroLlmLicense: { title: string; sourceUrl: string; text: string };
  qwen35ModelNotice: {
    parameters: number;
    tensorParameters: number;
    bytes: number;
    sha256: string;
    upstreamName: string;
    upstreamLicense: string;
    upstreamLicenseUrl: string;
    modificationNotice: string;
    relationshipNotice: string;
  };
  acceptableUsePolicyUrl: string;
  openSource: ThirdPartyLicense[];
};

const CATALOG = require("../assets/license-catalog.json") as LicenseCatalog;

const SOURCE_LINKS = [
  {
    label: "Regolamento UE sull’intelligenza artificiale · EU AI Act",
    url: "https://eur-lex.europa.eu/eli/reg/2024/1689/oj/eng",
  },
  {
    label: "Regolamento generale sulla protezione dei dati · GDPR",
    url: "https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng",
  },
  {
    label: "Contenuti e servizi digitali · Direttiva UE 2019/770",
    url: "https://eur-lex.europa.eu/eli/dir/2019/770/oj/eng",
  },
];

const COPY = {
  it: {
    title: "Documenti legali OrionORT",
    subtitle: "Uso responsabile, licenza e componenti di terze parti.",
    draft: "CONDIZIONI IN REVISIONE · NON ANCORA EFFICACI",
    draftBody:
      "Questi testi devono essere completati e sottoposti a revisione legale prima di essere distribuiti o presentati come condizioni vincolanti. I campi tra parentesi quadre richiedono i dati reali del titolare. Questa pagina non è una certificazione di conformità.",
    owner: "Titolare e contatti",
    ownerBody:
      "Camigliano dichiara di aver creato e addestrato ORIONORT-lite da zero. E-mail di contatto: etis.ai.revolution@gmail.com. [DA COMPLETARE: denominazione legale e indirizzo del titolare, data di efficacia e Stato di stabilimento]. La versione prevalente in caso di divergenza tra italiano e inglese è [DA DEFINIRE].",
    aupTitle: "Acceptable Use Policy OrionORT",
    aupLead:
      "Questa policy disciplina l’uso dell’app e dei modelli selezionabili. OrionORT è progettata per l’esecuzione locale; questa policy non implica che l’app monitori o filtri da remoto le conversazioni.",
    aupSections: [
      {
        title: "1. Uso lecito e rispetto dei diritti",
        body: "Usa OrionORT nel rispetto delle leggi applicabili e dei diritti altrui. Non usarla per pianificare, facilitare o incoraggiare reati, violenza, terrorismo, tratta o sfruttamento di persone, abusi sessuali su minori, molestie, minacce, discriminazione illecita, violazioni della proprietà intellettuale o altre condotte dannose.",
      },
      {
        title: "2. Frode, impersonificazione e manipolazione",
        body: "Non usare l’app per frodi, truffe, spam, impersonificazione senza autorizzazione, recensioni o interazioni artificiali, diffamazione o campagne destinate a ingannare le persone. Non presentare come umano un contenuto generato dall’AI quando ciò può trarre altri in inganno o violare obblighi di trasparenza.",
      },
      {
        title: "3. Sicurezza informatica e sistemi",
        body: "Non chiedere né usare i modelli per creare o diffondere malware, codice malevolo, accessi non autorizzati o istruzioni per compromettere, sovraccaricare o eludere le protezioni di reti, dispositivi e servizi. Non tentare di rimuovere misure di sicurezza o restrizioni tecniche con finalità illecite.",
      },
      {
        title: "4. Armi, danno fisico e infrastrutture",
        body: "Non usare l’app per agevolare armi illegali, sostanze illecite, autolesionismo, lesioni a persone o attività che creino un rischio concreto per salute e sicurezza. Non affidare a un modello il controllo di infrastrutture critiche, trasporti o macchinari pericolosi.",
      },
      {
        title: "5. Dati personali e decisioni importanti",
        body: "Non inserire dati personali o sensibili di altre persone senza una base giuridica e le autorizzazioni necessarie. Non usare gli output come unica base per decisioni mediche, legali, finanziarie, lavorative, formative, abitative o che incidono in modo significativo sui diritti di una persona: richiedi una verifica umana qualificata.",
      },
      {
        title: "6. Limiti delle risposte AI",
        body: "Le risposte possono essere inesatte, incomplete o non aggiornate. Verifica autonomamente i fatti e le fonti prima di agire. L’app non fornisce diagnosi, consulenza professionale o garanzie di risultato; in caso di emergenza contatta i servizi competenti.",
      },
      {
        title: "7. Modelli di terze parti",
        body: "Quando scegli Llama 3.2, si applicano anche la Llama 3.2 Community License Agreement e la Acceptable Use Policy di Meta, nelle rispettive versioni ufficiali. Questa policy OrionORT non le sostituisce né le riduce. Rispetta inoltre le licenze dei componenti open source e degli altri modelli inclusi.",
      },
      {
        title: "8. Segnalazioni e aggiornamenti",
        body: "Per segnalare un problema o un uso improprio contatta etis.ai.revolution@gmail.com. Il testo potrà essere aggiornato prima dell’entrata in vigore; la versione, la data e le modalità di accettazione dovranno essere indicate chiaramente. L’eventuale applicazione di misure e la disponibilità di supporto devono tenere conto del funzionamento offline dell’app.",
      },
    ],
    licenseTitle: "Licenza OrionORT",
    licenseLead:
      "Questa licenza riguarda il software OrionORT e il modello ORIONORT-lite 30M, che Camigliano dichiara di aver creato e addestrato da zero. Non concede diritti sui materiali Meta, sulle librerie open source o su opere di terzi, disciplinati dalle rispettive licenze.",
    licenseSections: [
      {
        title: "1. Titolare, oggetto e decorrenza",
        body: "Licenziante: [DENOMINAZIONE LEGALE DEL TITOLARE DA COMPLETARE], con sede in [INDIRIZZO DA COMPLETARE]. Questa licenza riguarda il software, l’interfaccia e il modello ORIONORT-lite 30M, che Camigliano dichiara di aver creato e addestrato da zero (GGUF SHA-256: 694bdc0c6ff0d03109c4d153b0e69612cc283a8f9c0cef7af50a9e00bde78684). Entra in vigore solo dalla data [DATA DA COMPLETARE] e dopo l’attuazione di una modalità di accettazione valida. Fino al completamento dei dati contrattuali mancanti e della procedura di accettazione, queste condizioni non sono efficaci e non concedono diritti. Contatto: etis.ai.revolution@gmail.com.",
      },
      {
        title: "2. Permesso d’uso",
        body: "Dalla decorrenza, il Licenziante concede all’utente un diritto limitato, personale, non esclusivo e non trasferibile di installare e usare la versione distribuita di OrionORT e i soli elementi OrionORT coperti da questa licenza, per uso personale o interno alla propria organizzazione e nel rispetto della AUP. L’utente può conservare una copia di sicurezza quando consentito dalla legge. Non sono concessi diritti ulteriori impliciti.",
      },
      {
        title: "3. Limitazioni",
        body: "Salvo permesso scritto del titolare o diritti inderogabili previsti dalla legge, non è consentito vendere, sublicenziare, noleggiare, distribuire o rendere autonomamente disponibile il software o il modello OrionORT; rimuovere avvisi di titolarità; usare il marchio in modo da suggerire approvazione o affiliazione; né modificare o creare opere derivate dagli elementi proprietari. Le limitazioni non si applicano nella misura in cui la legge applicabile non consenta di escludere tali attività, incluse le eccezioni obbligatorie per interoperabilità.",
      },
      {
        title: "4. Titolarità e componenti di terze parti",
        body: "I diritti sugli elementi originali OrionORT restano al titolare, i cui dati contrattuali sono indicati sopra e devono essere completati. Camigliano dichiara di aver creato e addestrato ORIONORT-lite da zero. Questa licenza non trasferisce la proprietà intellettuale. Llama 3.2 è regolato dalla licenza Meta qui riportata integralmente e dalla AUP Meta; i componenti open source sono soggetti ai rispettivi avvisi e licenze. In caso di conflitto, i termini della licenza di terza parte governano il relativo componente.",
      },
      {
        title: "5. Aggiornamenti e disponibilità",
        body: "Il titolare può offrire aggiornamenti, correzioni o versioni successive. Questa clausola non autorizza modifiche incompatibili con diritti inderogabili del consumatore. L’app può funzionare senza connessione e il titolare potrebbe non avere la possibilità tecnica di sospendere da remoto una copia già installata.",
      },
      {
        title: "6. Output generati",
        body: "L’utente è responsabile di verificare gli output e di accertare di avere i diritti necessari per usarli o condividerli. Gli output possono essere simili a contenuti esistenti, inesatti o non idonei allo scopo. Questa licenza non garantisce esclusività, accuratezza, disponibilità o diritti d’autore sugli output.",
      },
      {
        title: "7. Garanzie, responsabilità e diritti dei consumatori",
        body: "Nella misura consentita dalla legge, il software e i modelli sono forniti senza promessa di funzionamento ininterrotto o di idoneità a uno scopo specifico. Nulla in queste condizioni esclude garanzie, rimedi, responsabilità o diritti inderogabili, inclusi quelli dei consumatori UE per contenuti e servizi digitali, o la responsabilità che non può essere limitata per legge. Ogni limitazione definitiva dovrà essere adattata alla legge applicabile e alla natura dell’utente.",
      },
      {
        title: "8. Durata, cessazione e legge applicabile",
        body: "La licenza può cessare se l’utente viola in modo sostanziale i suoi termini e non rimedia dopo un avviso ragionevole, quando richiesto dalla legge. Alla cessazione l’utente interrompe l’uso degli elementi OrionORT coperti, fatti salvi diritti e copie che la legge gli consente di conservare. Legge e foro: [DA DEFINIRE IN BASE ALLO STATO DI STABILIMENTO DEL TITOLARE]. Per i consumatori restano validi i fori e le norme imperative loro applicabili, incluse quelle del luogo di residenza quando previste.",
      },
      {
        title: "9. Lingua e contatti",
        body: "Queste condizioni sono presentate in italiano e inglese. Versione prevalente: [DA DEFINIRE]. Per domande sui termini: etis.ai.revolution@gmail.com; [INDIRIZZO DEL TITOLARE DA COMPLETARE]. Le condizioni dovranno essere rese accessibili prima dell’accettazione e archiviate con numero di versione e data.",
      },
    ],
    thirdPartyTitle: "Licenze e condizioni di terze parti",
    thirdPartyLead:
      "I testi originali qui sotto sono separati dalle condizioni OrionORT. Controlla le fonti ufficiali per eventuali aggiornamenti.",
    metaPolicy: "Apri la Acceptable Use Policy ufficiale di Meta",
    fullMetaLicense:
      "Leggi il testo integrale della Llama 3.2 Community License",
    sourceTitle: "Riferimenti normativi ufficiali UE",
    sourceLead:
      "Questi collegamenti sono riferimenti per la revisione, non attestano da soli la conformità dell’app o del suo titolare.",
    back: "Torna alla chat",
    open: "Apri testo completo",
    close: "Nascondi testo",
    source: "Fonte",
    draftFooter:
      "Prima della distribuzione: completare i dati contrattuali del titolare (denominazione legale, indirizzo e Stato), la data di efficacia, legge e foro applicabili, la lingua prevalente e la procedura di accettazione; sottoporre i testi a revisione legale. Questa pagina non è un parere legale.",
  },
  en: {
    title: "OrionORT legal documents",
    subtitle: "Responsible use, licence and third-party components.",
    draft: "TERMS UNDER REVIEW · NOT YET EFFECTIVE",
    draftBody:
      "These terms must be completed and reviewed by a qualified lawyer before distribution or presentation as binding conditions. Bracketed fields require the rights holder’s real details. This page is not a compliance certification.",
    owner: "Rights holder and contact",
    ownerBody:
      "Camigliano states that he created and trained ORIONORT-lite from scratch. Contact email: etis.ai.revolution@gmail.com. [TO COMPLETE: legal name and address of the rights holder, effective date and country of establishment]. Controlling language in case of a discrepancy between Italian and English: [TO BE DEFINED].",
    aupTitle: "OrionORT Acceptable Use Policy",
    aupLead:
      "This policy governs use of the app and selectable models. OrionORT is designed to run locally; this policy does not imply that the app remotely monitors or filters conversations.",
    aupSections: [
      {
        title: "1. Lawful use and respect for rights",
        body: "Use OrionORT in compliance with applicable law and the rights of others. Do not use it to plan, facilitate or encourage crime, violence, terrorism, trafficking or exploitation, child sexual abuse, harassment, threats, unlawful discrimination, intellectual-property infringement or other harmful conduct.",
      },
      {
        title: "2. Fraud, impersonation and manipulation",
        body: "Do not use the app for fraud, scams, spam, unauthorised impersonation, artificial reviews or engagement, defamation, or campaigns intended to deceive people. Do not present AI-generated content as human-created where that could mislead others or violate transparency duties.",
      },
      {
        title: "3. Cybersecurity and systems",
        body: "Do not request or use models to create or distribute malware, malicious code, unauthorised access, or instructions to compromise, overload or bypass protections on networks, devices or services. Do not remove safeguards or technical restrictions for unlawful purposes.",
      },
      {
        title: "4. Weapons, physical harm and infrastructure",
        body: "Do not use the app to facilitate illegal weapons, unlawful substances, self-harm, injury to people, or activities creating a concrete health or safety risk. Do not entrust a model with control of critical infrastructure, transport or dangerous machinery.",
      },
      {
        title: "5. Personal data and important decisions",
        body: "Do not enter another person’s personal or sensitive data without a lawful basis and the required authorisations. Do not rely on model outputs as the sole basis for medical, legal, financial, employment, education, housing or other materially rights-affecting decisions; obtain qualified human review.",
      },
      {
        title: "6. Limits of AI responses",
        body: "Responses may be inaccurate, incomplete or out of date. Independently verify facts and sources before acting. The app does not provide diagnoses, professional advice or guaranteed results; in an emergency, contact the appropriate services.",
      },
      {
        title: "7. Third-party models",
        body: "When you select Llama 3.2, Meta’s Llama 3.2 Community License Agreement and Acceptable Use Policy also apply in their respective official versions. This OrionORT policy does not replace or narrow them. You must also respect the licences of open-source components and other included models.",
      },
      {
        title: "8. Reports and updates",
        body: "Report a problem or misuse to etis.ai.revolution@gmail.com. The text may be updated before it takes effect; the version, date and acceptance method must be clearly stated. Any enforcement measures and support availability must take the app’s offline operation into account.",
      },
    ],
    licenseTitle: "OrionORT licence",
    licenseLead:
      "These terms cover OrionORT software and the ORIONORT-lite 30M model, which Camigliano states he created and trained from scratch. They grant no rights to Meta materials, open-source libraries or third-party works, which remain governed by their own licences.",
    licenseSections: [
      {
        title: "1. Rights holder, scope and effective date",
        body: "Licensor: [LEGAL NAME TO BE COMPLETED], established at [ADDRESS TO BE COMPLETED]. This licence covers the OrionORT software, interface and ORIONORT-lite 30M model, which Camigliano states he created and trained from scratch (GGUF SHA-256: 694bdc0c6ff0d03109c4d153b0e69612cc283a8f9c0cef7af50a9e00bde78684). It takes effect only from [DATE TO BE COMPLETED] and after a valid acceptance method is implemented. These terms are not effective and grant no rights until the missing contractual details and acceptance process are completed. Contact: etis.ai.revolution@gmail.com.",
      },
      {
        title: "2. Permission to use",
        body: "From the effective date, the Licensor grants the user a limited, personal, non-exclusive and non-transferable right to install and use the released version of OrionORT and only those OrionORT elements covered by this licence, for lawful personal or internal organisational use and subject to the AUP. The user may keep a backup copy where allowed by law. No further rights are implied.",
      },
      {
        title: "3. Restrictions",
        body: "Unless authorised in writing by the rights holder or permitted by mandatory law, the user may not sell, sublicense, rent, distribute or independently make the OrionORT software or model available; remove ownership notices; use the brand to imply endorsement or affiliation; or modify or create derivative works of proprietary elements. These restrictions do not apply to the extent applicable law does not permit their exclusion, including mandatory interoperability exceptions.",
      },
      {
        title: "4. Ownership and third-party components",
        body: "Rights in original OrionORT elements remain with the rights holder whose contractual details are to be completed above. Camigliano states that he created and trained ORIONORT-lite from scratch. This licence does not transfer intellectual-property ownership. Llama 3.2 is governed by Meta’s licence reproduced below and Meta’s AUP; open-source components are governed by their respective notices and licences. If terms conflict, the third-party licence controls its component.",
      },
      {
        title: "5. Updates and availability",
        body: "The rights holder may offer updates, fixes or later releases. This clause does not authorise changes that conflict with mandatory consumer rights. The app can work offline and the rights holder may lack the technical ability to remotely suspend an already-installed copy.",
      },
      {
        title: "6. Generated outputs",
        body: "The user is responsible for verifying outputs and confirming they have the rights needed to use or share them. Outputs may resemble existing content, be inaccurate or unsuitable. This licence does not guarantee output exclusivity, accuracy, availability or copyright protection.",
      },
      {
        title: "7. Warranties, liability and consumer rights",
        body: "To the extent permitted by law, the software and models are supplied without a promise of uninterrupted operation or fitness for a particular purpose. Nothing in these terms excludes non-waivable warranties, remedies, liability or rights, including EU consumer rights for digital content and services or liability that cannot lawfully be limited. Any final limitation must be adapted to the governing law and the user’s status.",
      },
      {
        title: "8. Term, termination and governing law",
        body: "The licence may terminate if the user materially breaches its terms and fails to remedy the breach after reasonable notice where required by law. Upon termination the user must stop using covered OrionORT elements, subject to rights and copies the law allows them to retain. Governing law and venue: [TO BE DEFINED BASED ON THE RIGHTS HOLDER’S PLACE OF ESTABLISHMENT]. Mandatory consumer venues and rules, including those of the user’s residence where applicable, remain unaffected.",
      },
      {
        title: "9. Language and contact",
        body: "These terms are available in Italian and English. Controlling version: [TO BE DEFINED]. Questions about these terms: etis.ai.revolution@gmail.com; [RIGHTS HOLDER ADDRESS TO BE COMPLETED]. Final terms should be available before acceptance and kept with a version number and date.",
      },
    ],
    thirdPartyTitle: "Third-party licences and terms",
    thirdPartyLead:
      "The original texts below are separate from the OrionORT terms. Check the official sources for updates.",
    metaPolicy: "Open Meta’s official Acceptable Use Policy",
    fullMetaLicense: "Read the full Llama 3.2 Community License",
    sourceTitle: "Official EU legal references",
    sourceLead:
      "These links are review references; they do not by themselves certify that the app or its rights holder complies with the law.",
    back: "Back to chat",
    open: "Open full text",
    close: "Hide text",
    source: "Source",
    draftFooter:
      "Before distribution: complete the rights holder’s contractual details (legal name, address and country), effective date, governing law and venue, controlling language, and acceptance flow; obtain legal review. This page is not legal advice.",
  },
} as const;

function openExternal(url: string) {
  void Linking.openURL(url).catch(() => undefined);
}

function DocumentSection({
  title,
  body,
  index,
}: {
  title: string;
  body: string;
  index: number;
}) {
  return (
    <View style={styles.documentSection}>
      <Text style={styles.sectionNumber}>
        {String(index + 1).padStart(2, "0")}
      </Text>
      <View style={styles.sectionCopy}>
        <Text style={styles.sectionTitle}>{title}</Text>
        <Text style={styles.bodyText}>{body}</Text>
      </View>
    </View>
  );
}

export default function LegalPage() {
  const [language, setLanguage] = useState<Language>("it");
  const [showMetaLicense, setShowMetaLicense] = useState(false);
  const [expandedLicenses, setExpandedLicenses] = useState<string[]>([]);
  const copy = COPY[language];

  function toggleLicense(id: string) {
    setExpandedLicenses((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id],
    );
  }

  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={styles.pageContent}
      showsVerticalScrollIndicator
    >
      <View style={styles.container}>
        <View style={styles.topBar}>
          <Pressable
            onPress={() => router.replace("/")}
            style={styles.backButton}
          >
            <Text style={styles.backText}>← {copy.back}</Text>
          </Pressable>
          <View style={styles.languageSwitch} accessibilityRole="tablist">
            {(["it", "en"] as const).map((value) => (
              <Pressable
                key={value}
                onPress={() => setLanguage(value)}
                style={[
                  styles.languageOption,
                  language === value && styles.languageSelected,
                ]}
                accessibilityRole="tab"
                accessibilityState={{ selected: language === value }}
              >
                <Text
                  style={[
                    styles.languageText,
                    language === value && styles.languageTextSelected,
                  ]}
                >
                  {value.toUpperCase()}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.hero}>
          <Image
            source={require("../assets/images/icon.png")}
            style={styles.logo}
            accessibilityLabel="OrionORT"
          />
          <View style={styles.heroCopy}>
            <Text style={styles.eyebrow}>ORIONORT · LEGAL</Text>
            <Text style={styles.pageTitle}>{copy.title}</Text>
            <Text style={styles.subtitle}>{copy.subtitle}</Text>
          </View>
        </View>

        <View style={styles.draftBanner}>
          <View style={styles.statusDot} />
          <Text style={styles.draftLabel}>{copy.draft}</Text>
        </View>
        <Text style={styles.draftDescription}>{copy.draftBody}</Text>

        <View style={styles.ownerCard}>
          <Text style={styles.ownerTitle}>{copy.owner}</Text>
          <Text style={styles.bodyText}>{copy.ownerBody}</Text>
        </View>

        <View style={styles.documentCard}>
          <View style={styles.documentHeader}>
            <Text style={styles.documentKicker}>01 · ORIONORT</Text>
            <Text style={styles.documentTitle}>{copy.aupTitle}</Text>
            <Text style={styles.documentLead}>{copy.aupLead}</Text>
          </View>
          {copy.aupSections.map((section, index) => (
            <DocumentSection
              key={section.title}
              title={section.title}
              body={section.body}
              index={index}
            />
          ))}
          <Pressable
            onPress={() => openExternal(CATALOG.acceptableUsePolicyUrl)}
            style={styles.linkButton}
            accessibilityRole="link"
          >
            <Text style={styles.linkButtonText}>{copy.metaPolicy}</Text>
            <Text style={styles.linkArrow}>↗</Text>
          </Pressable>
        </View>

        <View style={styles.documentCard}>
          <View style={styles.documentHeader}>
            <Text style={styles.documentKicker}>02 · ORIONORT</Text>
            <Text style={styles.documentTitle}>{copy.licenseTitle}</Text>
            <Text style={styles.documentLead}>{copy.licenseLead}</Text>
          </View>
          {copy.licenseSections.map((section, index) => (
            <DocumentSection
              key={section.title}
              title={section.title}
              body={section.body}
              index={index}
            />
          ))}
        </View>

        <View style={styles.documentCard}>
          <View style={styles.documentHeader}>
            <Text style={styles.documentKicker}>03 · THIRD-PARTY</Text>
            <Text style={styles.documentTitle}>{copy.thirdPartyTitle}</Text>
            <Text style={styles.documentLead}>{copy.thirdPartyLead}</Text>
          </View>

          <View style={styles.thirdPartyCard}>
            <View style={styles.thirdPartyHeader}>
              <View style={styles.thirdPartyCopy}>
                <Text style={styles.thirdPartyTitle}>
                  {CATALOG.llamaLicense.title}
                </Text>
                <Text style={styles.thirdPartyMeta}>
                  Llama 3.2 · {CATALOG.llamaLicense.releaseDate} · English
                </Text>
              </View>
              <Pressable
                onPress={() => setShowMetaLicense((visible) => !visible)}
                style={styles.smallAction}
                accessibilityRole="button"
                accessibilityState={{ expanded: showMetaLicense }}
              >
                <Text style={styles.smallActionText}>
                  {showMetaLicense ? copy.close : copy.open}
                </Text>
              </Pressable>
            </View>
            {showMetaLicense && (
              <ScrollView style={styles.licenseTextBox} nestedScrollEnabled>
                <Text selectable style={styles.licenseText}>
                  {CATALOG.llamaLicense.text}
                </Text>
              </ScrollView>
            )}
            <Pressable
              onPress={() => openExternal(CATALOG.llamaLicense.sourceUrl)}
              style={styles.sourceButton}
              accessibilityRole="link"
            >
              <Text style={styles.sourceButtonText}>
                {copy.source}: {CATALOG.llamaLicense.sourceUrl}
              </Text>
              <Text style={styles.linkArrow}>↗</Text>
            </Pressable>
            <Pressable
              onPress={() => openExternal(CATALOG.acceptableUsePolicyUrl)}
              style={styles.sourceButton}
              accessibilityRole="link"
            >
              <Text style={styles.sourceButtonText}>
                {copy.metaPolicy}: {CATALOG.acceptableUsePolicyUrl}
              </Text>
              <Text style={styles.linkArrow}>↗</Text>
            </Pressable>
          </View>

          <View style={styles.thirdPartyCard}>
            <View style={styles.thirdPartyHeader}>
              <View style={styles.thirdPartyCopy}>
                <Text style={styles.thirdPartyTitle}>
                  Qwen3-4B-Instruct-2507 · 4B · Apache 2.0
                </Text>
                <Text style={styles.thirdPartyMeta}>
                  {CATALOG.qwen3ModelNotice.parameters.toLocaleString("it-IT")} parametri nel file ·{" "}
                  {CATALOG.qwen3ModelNotice.bytes.toLocaleString("it-IT")} byte · SHA-256 {CATALOG.qwen3ModelNotice.sha256}
                </Text>
              </View>
              <Pressable
                onPress={() => toggleLicense("qwen3-apache")}
                style={styles.smallAction}
                accessibilityRole="button"
                accessibilityState={{
                  expanded: expandedLicenses.includes("qwen3-apache"),
                }}
              >
                <Text style={styles.smallActionText}>
                  {expandedLicenses.includes("qwen3-apache")
                    ? copy.close
                    : copy.open}
                </Text>
              </Pressable>
            </View>
            <Text style={styles.bodyText}>
              Metadati upstream: {CATALOG.qwen3ModelNotice.upstreamName} · licenza {CATALOG.qwen3ModelNotice.upstreamLicense}.{" "}
              {CATALOG.qwen3ModelNotice.modificationNotice}{" "}
              {CATALOG.qwen3ModelNotice.relationshipNotice} La riga “Copyright 2024 Alibaba Cloud” presente nell’appendice del testo Apache è boilerplate: viene conservata nella licenza integrale, ma non è presentata come attribuzione autonoma verificata di questo GGUF.
            </Text>
            {expandedLicenses.includes("qwen3-apache") && (
              <ScrollView style={styles.licenseTextBox} nestedScrollEnabled>
                <Text selectable style={styles.licenseText}>
                  {CATALOG.qwen3License.text}
                </Text>
              </ScrollView>
            )}
            <Pressable
              onPress={() => openExternal(CATALOG.qwen3License.sourceUrl)}
              style={styles.sourceButton}
              accessibilityRole="link"
            >
              <Text style={styles.sourceButtonText}>
                {copy.source}: {CATALOG.qwen3License.sourceUrl}
              </Text>
              <Text style={styles.linkArrow}>↗</Text>
            </Pressable>
          </View>

          <View style={styles.thirdPartyCard}>
            <View style={styles.thirdPartyHeader}>
              <View style={styles.thirdPartyCopy}>
                <Text style={styles.thirdPartyTitle}>
                  Qwen3.5-9B · Q3_K_M · Apache 2.0
                </Text>
                <Text style={styles.thirdPartyMeta}>
                  {CATALOG.qwen35ModelNotice.tensorParameters.toLocaleString("it-IT")} parametri nel GGUF ·{" "}
                  {CATALOG.qwen35ModelNotice.bytes.toLocaleString("it-IT")} byte · SHA-256 {CATALOG.qwen35ModelNotice.sha256}
                </Text>
              </View>
              <Pressable
                onPress={() => toggleLicense("qwen35-apache")}
                style={styles.smallAction}
                accessibilityRole="button"
                accessibilityState={{
                  expanded: expandedLicenses.includes("qwen35-apache"),
                }}
              >
                <Text style={styles.smallActionText}>
                  {expandedLicenses.includes("qwen35-apache")
                    ? copy.close
                    : copy.open}
                </Text>
              </Pressable>
            </View>
            <Text style={styles.bodyText}>
              Metadati upstream: {CATALOG.qwen35ModelNotice.upstreamName}, con {CATALOG.qwen35ModelNotice.parameters.toLocaleString("it-IT")} parametri linguistici dichiarati, licenza {CATALOG.qwen35ModelNotice.upstreamLicense}. Questo GGUF è limitato alla chat testuale nell’app; non include tensori vision e non abilita tool calling. {CATALOG.qwen35ModelNotice.modificationNotice} {CATALOG.qwen35ModelNotice.relationshipNotice} La riga “Copyright 2026 Alibaba Cloud” presente nell’appendice del testo Apache è boilerplate: viene conservata nella licenza integrale, ma non è presentata come attribuzione autonoma verificata del GGUF.
            </Text>
            {expandedLicenses.includes("qwen35-apache") && (
              <ScrollView style={styles.licenseTextBox} nestedScrollEnabled>
                <Text selectable style={styles.licenseText}>
                  {CATALOG.qwen35License.text}
                </Text>
              </ScrollView>
            )}
            <Pressable
              onPress={() => openExternal(CATALOG.qwen35License.sourceUrl)}
              style={styles.sourceButton}
              accessibilityRole="link"
            >
              <Text style={styles.sourceButtonText}>
                {copy.source}: {CATALOG.qwen35License.sourceUrl}
              </Text>
              <Text style={styles.linkArrow}>↗</Text>
            </Pressable>
          </View>

          <Text style={styles.bodyText}>
            {language === "it"
              ? `Pipeline FLUX.2 Klein Android: tre pesi scaricati separatamente (${(FLUX2_RUNTIME_TOTAL_BYTES / 1_000_000_000).toFixed(2)} GB, fuori dall’APK). Ogni componente riporta la propria revisione e il checksum; il testo Apache 2.0 integrale è consultabile qui.`
              : `FLUX.2 Klein Android pipeline: three separately downloaded weights (${(FLUX2_RUNTIME_TOTAL_BYTES / 1_000_000_000).toFixed(2)} GB, outside the APK). Each component lists its pinned revision and checksum; the full Apache 2.0 text is available here.`}
          </Text>
          {FLUX2_RUNTIME_COMPONENTS.map((component) => {
            const id = `${component.id}-apache`;
            const expanded = expandedLicenses.includes(id);
            return (
              <View key={component.id} style={styles.thirdPartyCard}>
                <View style={styles.thirdPartyHeader}>
                  <View style={styles.thirdPartyCopy}>
                    <Text style={styles.thirdPartyTitle}>{component.title} · {component.license}</Text>
                    <Text style={styles.thirdPartyMeta}>{component.developer} · {component.bytes.toLocaleString("it-IT")} byte · revisione {component.revision}</Text>
                    <Text style={styles.copyright}>SHA-256 {component.sha256}</Text>
                  </View>
                  <Pressable onPress={() => toggleLicense(id)} style={styles.smallAction} accessibilityRole="button" accessibilityState={{ expanded }}>
                    <Text style={styles.smallActionText}>{expanded ? copy.close : copy.open}</Text>
                  </Pressable>
                </View>
                <Text style={styles.bodyText}>{language === "it" ? "Peso separato dal codice e dall’APK; il checksum è usato per verificare il file scaricato. Il riferimento del repository identifica la licenza dichiarata per questa componente." : "Weight kept separate from the code and APK; the checksum verifies the downloaded file. The repository reference identifies the licence declared for this component."}</Text>
                {expanded ? <ScrollView style={styles.licenseTextBox} nestedScrollEnabled><Text selectable style={styles.licenseText}>{APACHE_2_0_LICENSE_TEXT}</Text></ScrollView> : null}
                <Pressable onPress={() => openExternal(component.filePageUrl)} style={styles.sourceButton} accessibilityRole="link">
                  <Text style={styles.sourceButtonText}>{copy.source}: {component.filePageUrl}</Text><Text style={styles.linkArrow}>↗</Text>
                </Pressable>
              </View>
            );
          })}

          {IMAGE_GENERATOR_MODELS.map((model) => {
            const expanded = expandedLicenses.includes(`${model.id}-apache`);
            return (
              <View key={model.id} style={styles.thirdPartyCard}>
                <View style={styles.thirdPartyHeader}>
                  <View style={styles.thirdPartyCopy}>
                    <Text style={styles.thirdPartyTitle}>
                      {model.title} · {model.license}
                    </Text>
                    <Text style={styles.thirdPartyMeta}>
                      Modello base Black Forest Labs · GGUF distribuito da Unsloth ·{" "}
                      {model.bytes.toLocaleString("it-IT")} byte · SHA-256 {model.sha256}
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => toggleLicense(`${model.id}-apache`)}
                    style={styles.smallAction}
                    accessibilityRole="button"
                    accessibilityState={{ expanded }}
                  >
                    <Text style={styles.smallActionText}>
                      {expanded ? copy.close : copy.open}
                    </Text>
                  </Pressable>
                </View>
                <Text style={styles.bodyText}>
                  Licenza Apache 2.0 del modello base FLUX.2 Klein. Questo file Q8_0 storico di Unsloth non è selezionato dal runtime e la sua compatibilità non è verificata; la pipeline collegata usa il distinto diffusion Q4_0, encoder Qwen3 4B e VAE Klein, tutti scaricati separatamente.
                </Text>
                {expanded ? (
                  <ScrollView style={styles.licenseTextBox} nestedScrollEnabled>
                    <Text selectable style={styles.licenseText}>
                      {APACHE_2_0_LICENSE_TEXT}
                    </Text>
                  </ScrollView>
                ) : null}
                <Pressable
                  onPress={() => openExternal(model.modelCardUrl)}
                  style={styles.sourceButton}
                  accessibilityRole="link"
                >
                  <Text style={styles.sourceButtonText}>
                    Repository GGUF · Unsloth: {model.modelCardUrl}
                  </Text>
                  <Text style={styles.linkArrow}>↗</Text>
                </Pressable>
                <Pressable
                  onPress={() => openExternal(model.officialModelCardUrl)}
                  style={styles.sourceButton}
                  accessibilityRole="link"
                >
                  <Text style={styles.sourceButtonText}>
                    Scheda del modello base: {model.officialModelCardUrl}
                  </Text>
                  <Text style={styles.linkArrow}>↗</Text>
                </Pressable>
                <Pressable
                  onPress={() => openExternal(APACHE_2_0_LICENSE_URL)}
                  style={styles.sourceButton}
                  accessibilityRole="link"
                >
                  <Text style={styles.sourceButtonText}>
                    Fonte ufficiale Apache License 2.0: {APACHE_2_0_LICENSE_URL}
                  </Text>
                  <Text style={styles.linkArrow}>↗</Text>
                </Pressable>
              </View>
            );
          })}

          {CATALOG.openSource.map((entry) => {
            const expanded = expandedLicenses.includes(entry.id);
            return (
              <View key={entry.id} style={styles.thirdPartyCard}>
                <View style={styles.thirdPartyHeader}>
                  <View style={styles.thirdPartyCopy}>
                    <Text style={styles.thirdPartyTitle}>
                      {entry.name} · {entry.license}
                    </Text>
                    <Text style={styles.thirdPartyMeta}>{entry.role}</Text>
                    <Text style={styles.copyright}>{entry.copyright}</Text>
                  </View>
                  <Pressable
                    onPress={() => toggleLicense(entry.id)}
                    style={styles.smallAction}
                    accessibilityRole="button"
                    accessibilityState={{ expanded }}
                  >
                    <Text style={styles.smallActionText}>
                      {expanded ? copy.close : copy.open}
                    </Text>
                  </Pressable>
                </View>
                {expanded && (
                  <ScrollView style={styles.licenseTextBox} nestedScrollEnabled>
                    <Text selectable style={styles.licenseText}>
                      {entry.text}
                    </Text>
                  </ScrollView>
                )}
                <Pressable
                  onPress={() => openExternal(entry.sourceUrl)}
                  style={styles.sourceButton}
                  accessibilityRole="link"
                >
                  <Text style={styles.sourceButtonText}>
                    {copy.source}: {entry.sourceUrl}
                  </Text>
                  <Text style={styles.linkArrow}>↗</Text>
                </Pressable>
              </View>
            );
          })}
        </View>

        <View style={styles.documentCard}>
          <View style={styles.documentHeader}>
            <Text style={styles.documentKicker}>04 · EU</Text>
            <Text style={styles.documentTitle}>{copy.sourceTitle}</Text>
            <Text style={styles.documentLead}>{copy.sourceLead}</Text>
          </View>
          {SOURCE_LINKS.map((source) => (
            <Pressable
              key={source.url}
              onPress={() => openExternal(source.url)}
              style={styles.linkButton}
              accessibilityRole="link"
            >
              <Text style={styles.linkButtonText}>{source.label}</Text>
              <Text style={styles.linkArrow}>↗</Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>{copy.draftFooter}</Text>
          <Text style={styles.footerBrand}>ORIONORT · {copy.draft}</Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: "#070A14",
  },
  pageContent: {
    alignItems: "center",
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 56,
  },
  container: {
    width: "100%",
    maxWidth: 920,
    gap: 16,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  backButton: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#29314A",
    backgroundColor: "#101628",
  },
  backText: { color: "#DAE2F4", fontSize: 14, fontWeight: "600" },
  languageSwitch: {
    flexDirection: "row",
    padding: 4,
    borderRadius: 16,
    backgroundColor: "#11182B",
    borderWidth: 1,
    borderColor: "#27304A",
  },
  languageOption: {
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 12,
  },
  languageSelected: { backgroundColor: "#3945B8" },
  languageText: { color: "#AAB5CD", fontSize: 12, fontWeight: "700" },
  languageTextSelected: { color: "#FFFFFF" },
  hero: {
    flexDirection: "row",
    alignItems: "center",
    gap: 18,
    paddingVertical: 12,
  },
  logo: { width: 72, height: 72, borderRadius: 20 },
  heroCopy: { flex: 1, gap: 4 },
  eyebrow: {
    color: "#9996FF",
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 2,
  },
  pageTitle: { color: "#F7F8FF", fontSize: 30, fontWeight: "800" },
  subtitle: { color: "#AAB5CD", fontSize: 15, lineHeight: 22 },
  draftBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    alignSelf: "flex-start",
    borderColor: "#72561C",
    borderWidth: 1,
    borderRadius: 999,
    backgroundColor: "#2A2111",
    paddingHorizontal: 13,
    paddingVertical: 9,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#F1B644",
  },
  draftLabel: {
    color: "#FFD98A",
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1,
  },
  draftDescription: {
    color: "#F2DDB5",
    fontSize: 14,
    lineHeight: 21,
    marginTop: -8,
  },
  ownerCard: {
    padding: 18,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#384264",
    backgroundColor: "#10172A",
    gap: 8,
  },
  ownerTitle: { color: "#E8ECFF", fontSize: 16, fontWeight: "700" },
  documentCard: {
    padding: 20,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "#252E47",
    backgroundColor: "#0C1120",
    gap: 14,
  },
  documentHeader: { gap: 8, paddingBottom: 8 },
  documentKicker: {
    color: "#9B98FF",
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1.7,
  },
  documentTitle: {
    color: "#F3F5FF",
    fontSize: 22,
    lineHeight: 29,
    fontWeight: "800",
  },
  documentLead: { color: "#AEB8D0", fontSize: 14, lineHeight: 22 },
  documentSection: {
    flexDirection: "row",
    gap: 13,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: "#222B42",
  },
  sectionNumber: {
    color: "#777ED0",
    fontSize: 12,
    fontWeight: "800",
    paddingTop: 2,
  },
  sectionCopy: { flex: 1, gap: 6 },
  sectionTitle: {
    color: "#E5E9F7",
    fontSize: 15,
    lineHeight: 21,
    fontWeight: "700",
  },
  bodyText: { color: "#B9C3D7", fontSize: 14, lineHeight: 22 },
  linkButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 15,
    borderRadius: 15,
    backgroundColor: "#171E34",
    borderWidth: 1,
    borderColor: "#303B5C",
  },
  linkButtonText: {
    flex: 1,
    color: "#DDE3FF",
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "600",
  },
  linkArrow: { color: "#A8A4FF", fontSize: 18, fontWeight: "700" },
  thirdPartyCard: {
    padding: 15,
    borderRadius: 17,
    backgroundColor: "#11182A",
    borderWidth: 1,
    borderColor: "#29334C",
    gap: 12,
  },
  thirdPartyHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
  },
  thirdPartyCopy: { flex: 1, gap: 5 },
  thirdPartyTitle: {
    color: "#E9EDFF",
    fontSize: 14,
    fontWeight: "700",
    lineHeight: 20,
  },
  thirdPartyMeta: { color: "#9BA7C2", fontSize: 12, lineHeight: 18 },
  copyright: { color: "#AAB5CD", fontSize: 11, lineHeight: 16 },
  smallAction: {
    borderRadius: 12,
    backgroundColor: "#252E52",
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  smallActionText: { color: "#E4E5FF", fontSize: 11, fontWeight: "700" },
  licenseTextBox: {
    maxHeight: 380,
    borderRadius: 12,
    backgroundColor: "#080C17",
    borderWidth: 1,
    borderColor: "#252E42",
    padding: 13,
  },
  licenseText: {
    color: "#D5DBE9",
    fontSize: 12,
    lineHeight: 19,
    fontFamily: "monospace",
    userSelect: "text",
  } as never,
  sourceButton: { flexDirection: "row", alignItems: "center", gap: 8 },
  sourceButtonText: { flex: 1, color: "#9FA7FF", fontSize: 11, lineHeight: 17 },
  footer: {
    paddingHorizontal: 6,
    paddingTop: 6,
    paddingBottom: 20,
    gap: 13,
  },
  footerText: { color: "#929DB4", fontSize: 12, lineHeight: 19 },
  footerBrand: {
    color: "#6E7891",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.4,
  },
});
