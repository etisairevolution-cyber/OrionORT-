import { Ionicons } from "@expo/vector-icons";
import { router, type Href } from "expo-router";
import { useEffect, useState, type ReactNode } from "react";
import {
  Animated,
  Image,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Svg, { Path } from "react-native-svg";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  FLUX2_RUNTIME_COMPONENTS,
  FLUX2_RUNTIME_HARDWARE_NOTE,
  FLUX2_RUNTIME_TOTAL_BYTES,
  GENERATOR_NO_QUOTA_NOTE,
  IMAGE_GENERATOR_MODELS,
} from "@/lib/generator-catalog";

const GMAIL_COMPOSE_URL =
  "https://mail.google.com/mail/?view=cm&fs=1&to=etis.ai.revolution%40gmail.com";

const REFERENCE_DIVISIONS = [
  {
    id: "generators",
    title: "Generatori AI",
    description: "Modelli generativi separati dalla chat; capacità e integrazione dichiarate con trasparenza.",
  },
  {
    id: "orionort",
    title: "Modelli del progetto ORIONORT",
    description: "Varianti sviluppate nel progetto, con risultati sperimentali e limiti documentati.",
  },
  {
    id: "assistants",
    title: "Assistenti AI",
    description: "Modelli di terze parti disponibili per la chat testuale nell’app.",
  },
] as const;

type ReferenceDivisionId = (typeof REFERENCE_DIVISIONS)[number]["id"];

function Reveal({
  children,
  delay = 0,
}: {
  children: ReactNode;
  delay?: number;
}) {
  const [progress] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: 620,
      delay,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [delay, progress]);

  return (
    <Animated.View
      style={{
        opacity: progress,
        transform: [
          {
            translateY: progress.interpolate({
              inputRange: [0, 1],
              outputRange: [18, 0],
            }),
          },
        ],
      }}
    >
      {children}
    </Animated.View>
  );
}

function Tag({ children }: { children: string }) {
  return (
    <View style={styles.tag}>
      <Text style={styles.tagText}>{children}</Text>
    </View>
  );
}

function InfoCard({
  icon,
  eyebrow,
  title,
  children,
  delay,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  eyebrow?: string;
  title: string;
  children: ReactNode;
  delay: number;
}) {
  return (
    <Reveal delay={delay}>
      <View style={styles.card}>
        <View style={styles.sectionIcon}>
          <Ionicons name={icon} size={18} color="#A9A5FF" />
        </View>
        {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
        <Text style={styles.cardTitle}>{title}</Text>
        <View style={styles.cardBody}>{children}</View>
      </View>
    </Reveal>
  );
}

function ExternalSourceLink({ label, url }: { label: string; url: string }) {
  return (
    <Pressable
      onPress={() => void Linking.openURL(url).catch(() => undefined)}
      style={styles.sourceLink}
      accessibilityRole="link"
    >
      <Text style={styles.sourceLinkText}>{label}</Text>
      <Ionicons name="open-outline" size={16} color="#A9A5FF" />
    </Pressable>
  );
}

function InternalPageLink({ label, route }: { label: string; route: string }) {
  return (
    <Pressable
      onPress={() => router.push(route as Href)}
      style={styles.sourceLink}
      accessibilityRole="button"
    >
      <Text style={styles.sourceLinkText}>{label}</Text>
      <Ionicons name="arrow-forward" size={16} color="#A9A5FF" />
    </Pressable>
  );
}

export default function ReferencesScreen() {
  const insets = useSafeAreaInsets();
  const [selectedDivision, setSelectedDivision] =
    useState<ReferenceDivisionId>("generators");
  const [hero] = useState(() => new Animated.Value(0));
  const [pulse] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const intro = Animated.spring(hero, {
      toValue: 1,
      damping: 16,
      stiffness: 105,
      mass: 0.8,
      useNativeDriver: true,
    });
    const orbit = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 1800,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 1800,
          useNativeDriver: true,
        }),
      ]),
    );
    intro.start();
    orbit.start();
    return () => {
      intro.stop();
      orbit.stop();
    };
  }, [hero, pulse]);

  const openGmail = () => {
    void Linking.openURL(GMAIL_COMPOSE_URL).catch(() => undefined);
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: Math.max(insets.top, 12) + 8,
            paddingBottom: Math.max(insets.bottom, 20) + 28,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Pressable
          onPress={() => router.back()}
          style={styles.backButton}
          accessibilityRole="button"
          accessibilityLabel="Torna alla schermata precedente"
        >
          <Ionicons name="arrow-back" size={19} color="#E9E9F4" />
          <Text style={styles.backText}>Indietro</Text>
        </Pressable>

        <Animated.View
          style={[
            styles.hero,
            {
              opacity: hero,
              transform: [
                {
                  translateY: hero.interpolate({
                    inputRange: [0, 1],
                    outputRange: [22, 0],
                  }),
                },
                {
                  scale: hero.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.96, 1],
                  }),
                },
              ],
            },
          ]}
        >
          <View style={styles.logoStage}>
            <Animated.View
              pointerEvents="none"
              style={[
                styles.arcGlow,
                {
                  opacity: pulse.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.45, 0.95],
                  }),
                  transform: [
                    {
                      scale: pulse.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0.96, 1.04],
                      }),
                    },
                  ],
                },
              ]}
            >
              <Svg width={242} height={122} viewBox="0 0 242 122">
                <Path
                  d="M 18 16 C 56 118 186 118 224 16"
                  fill="none"
                  stroke="#7772FF"
                  strokeWidth={2.2}
                  strokeLinecap="round"
                />
                <Path
                  d="M 38 22 C 70 96 172 96 204 22"
                  fill="none"
                  stroke="#68C8FF"
                  strokeWidth={1}
                  strokeOpacity={0.55}
                  strokeLinecap="round"
                />
              </Svg>
            </Animated.View>
            <Image
              source={require("../assets/images/icon.png")}
              style={styles.logo}
              accessibilityLabel="Logo OrionORT"
            />
          </View>
          <Text style={styles.brand}>ORIONORT</Text>
          <Text style={styles.heroTitle}>Riferimenti & modelli</Text>
          <Text style={styles.heroSubtitle}>
            Scopri cosa c’è dietro ogni modello e quali limiti ha davvero
            nell’app.
          </Text>
          <View style={styles.heroRule} />
        </Animated.View>

        <InfoCard
          icon="sparkles-outline"
          eyebrow="L’APPLICAZIONE"
          title="OrionORT, AI sul tuo dispositivo"
          delay={100}
        >
          <Text style={styles.paragraph}>
            OrionORT è un’app di chat che permette di scegliere fra sette
            modelli locali: <Text style={styles.strong}>Llama 3.2 1B Instruct</Text>,{" "}
            <Text style={styles.strong}>ORIONORT-lite 30M</Text>,{" "}
            <Text style={styles.strong}>ORIONORT-lite v2</Text>,{" "}
            <Text style={styles.strong}>ORIONORT-lite v2 SFT aggiornato</Text>,{" "}
            <Text style={styles.strong}>Qwen3-4B-Instruct-2507</Text>,{" "}
            <Text style={styles.strong}>Qwen3.5-9B</Text> ed{" "}
            <Text style={styles.strong}>EuroLLM-9B-Instruct</Text>. La cronologia delle
            conversazioni, la dettatura vocale e la personalizzazione dei colori
            completano l’esperienza.
          </Text>
          <Text style={styles.paragraph}>
            Nell’app Android i modelli vengono scaricati separatamente ed
            elaborati sul dispositivo. Dopo il download verificato possono
            essere usati offline. I GGUF non sono inclusi negli asset Android o
            nell’APK. La Preview Web non esegue i modelli GGUF e non rappresenta
            un’inferenza reale.
          </Text>
          <Text style={styles.paragraph}>
            I generatori d’immagini e video hanno una sezione separata: la
            pipeline FLUX.2 per immagini ha un runtime Android nativo integrato
            e abilitato per le build arm64. Non è ancora stato provato su un
            telefono; compatibilità, memoria e risultati non sono garantiti. Per
            i video non è ancora integrato un modello o runtime.
          </Text>
          <View style={styles.tagRow}>
            <Tag>Chat locale</Tag>
            <Tag>Sette modelli</Tag>
            <Tag>Generatori separati</Tag>
            <Tag>Progetto in sviluppo</Tag>
          </View>
        </InfoCard>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.divisionTabs}
          accessibilityLabel="Divisioni di Riferimenti e modelli"
        >
          {REFERENCE_DIVISIONS.map((division) => {
            const selected = selectedDivision === division.id;
            return (
              <Pressable
                key={division.id}
                onPress={() => setSelectedDivision(division.id)}
                style={[
                  styles.divisionTab,
                  selected && styles.divisionTabSelected,
                ]}
                accessibilityRole="button"
                accessibilityState={{ selected }}
              >
                <Text
                  style={[
                    styles.divisionTabText,
                    selected && styles.divisionTabTextSelected,
                  ]}
                >
                  {division.title}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
        <Text style={styles.divisionDescription}>
          {REFERENCE_DIVISIONS.find((division) => division.id === selectedDivision)?.description}
        </Text>

        {selectedDivision === "assistants" ? (
          <>
        <InfoCard
          icon="hardware-chip-outline"
          eyebrow="MODELLO LOCALE · META"
          title="Llama 3.2 1B Instruct"
          delay={160}
        >
          <Text style={styles.paragraph}>
            La scheda ufficiale Meta indica circa{" "}
            <Text style={styles.strong}>1,23 miliardi di parametri</Text> per la
            taglia 1B. È un modello Transformer autoregressivo con attenzione{" "}
            <Text style={styles.strong}>GQA</Text>, addestrato per input e output
            testuali. Meta elenca otto lingue supportate, tra cui l’italiano, e
            riporta un cutoff di conoscenza a dicembre 2023.
          </Text>
          <View style={styles.statRow}>
            <View style={styles.stat}>
              <Text style={styles.statValue}>1,23B</Text>
              <Text style={styles.statLabel}>parametri dichiarati da Meta</Text>
            </View>
            <View style={styles.stat}>
              <Text style={styles.statValue}>128k</Text>
              <Text style={styles.statLabel}>contesto standard upstream</Text>
            </View>
            <View style={styles.stat}>
              <Text style={styles.statValue}>4.096</Text>
              <Text style={styles.statLabel}>contesto impostato nell’app</Text>
            </View>
          </View>
          <Text style={styles.paragraph}>
            Meta indica 128k token per il modello standard e 8k per i modelli
            quantizzati. L’integrazione OrionORT usa invece un contesto prudente
            di <Text style={styles.strong}>4.096 token</Text>: il contesto
            upstream completo non è esposto nell’app.
          </Text>
          <Text style={styles.paragraph}>
            Il file selezionabile è un GGUF Q4_K_M da{" "}
            <Text style={styles.strong}>807.690.656 byte</Text>. Il suo SHA-256 è{" "}
            <Text style={styles.code}>
              1d0e9419ec4e12aef73ccf4ffd122703e94c48344a96bc7c5f0f2772c2152ce3
            </Text>
            . È una conversione quantizzata separata dal checkpoint Meta.
          </Text>
          <Text style={styles.paragraph}>
            L’uso del modello è soggetto alla Llama 3.2 Community License e alla
            Acceptable Use Policy di Meta. L’accordo completo e l’attribuzione{" "}
            <Text style={styles.strong}>Built with Llama</Text> sono inclusi
            nell’app e nel NOTICE Android.
          </Text>
          <View style={styles.formatRow}>
            <Tag>Testo in / testo out</Tag>
            <Tag>GQA</Tag>
            <Tag>Q4_K_M</Tag>
            <Tag>Contesto app · 4096</Tag>
          </View>
          <ExternalSourceLink
            label="Model card ufficiale Meta Llama 3.2"
            url="https://raw.githubusercontent.com/meta-llama/llama-models/main/models/llama3_2/MODEL_CARD.md"
          />
          <ExternalSourceLink
            label="Acceptable Use Policy ufficiale"
            url="https://www.llama.com/llama3_2/use-policy"
          />
        </InfoCard>

        <InfoCard
          icon="hardware-chip-outline"
          eyebrow="MODELLO LOCALE · QWEN"
          title="Qwen3-4B-Instruct-2507 Q4_K_M"
          delay={220}
        >
          <Text style={styles.paragraph}>
            La scheda upstream descrive un modello linguistico Instruct causale
            con circa <Text style={styles.strong}>4,0 miliardi di parametri</Text>,{" "}
            di cui 3,6 miliardi esclusi gli embedding. La versione 2507 è
            indicata come non-thinking. Le specifiche pubblicate riportano{" "}
            <Text style={styles.strong}>36 layer</Text>, dimensione degli
            embedding 2.560, attenzione GQA con 32 teste Q e 8 teste KV, pesi
            base BF16 e una finestra nativa fino a 262.144 token.
          </Text>
          <View style={styles.statRow}>
            <View style={styles.stat}>
              <Text style={styles.statValue}>4,0B</Text>
              <Text style={styles.statLabel}>parametri upstream</Text>
            </View>
            <View style={styles.stat}>
              <Text style={styles.statValue}>36</Text>
              <Text style={styles.statLabel}>layer dichiarati</Text>
            </View>
            <View style={styles.stat}>
              <Text style={styles.statValue}>4.096</Text>
              <Text style={styles.statLabel}>contesto impostato nell’app</Text>
            </View>
          </View>
          <Text style={styles.paragraph}>
            Il file fornito è GGUF v3 con 398 tensori e contiene{" "}
            <Text style={styles.strong}>4.022.468.096 parametri</Text>. I
            metadati riportano <Text style={styles.code}>general.file_type=15</Text>,
            che corrisponde a Q4_K_M in llama.cpp. Il file misura{" "}
            <Text style={styles.strong}>2.497.280.736 byte</Text> e il suo
            SHA-256 è <Text style={styles.code}>2fde00ce69dd4899c70d020845e2638353015bba0fdf161b3eb965f2bca4464e</Text>.
          </Text>
          <Text style={styles.paragraph}>
            Il contesto nativo dichiarato da Qwen non è quello usato qui:
            l’integrazione mobile limita il contesto a{" "}
            <Text style={styles.strong}>4.096 token</Text> per contenere la
            memoria. Il file ricevuto è mantenuto byte per byte; OrionORT non ne
            ha modificato i pesi e non ha eseguito fine-tuning.
          </Text>
          <View style={styles.notice}>
            <Ionicons
              name="information-circle-outline"
              size={19}
              color="#FFCE7A"
            />
            <Text style={styles.noticeText}>
              Qwen3-4B-Instruct-2507 è il nome del modello di base, non un
              prodotto ufficiale o approvato da Qwen, UTTER o EuroLLM. Non si
              attribuisce a tali soggetti responsabilità per l’app o i suoi
              output.
            </Text>
          </View>
          <Text style={styles.paragraph}>
            Licenza del modello: <Text style={styles.strong}>Apache 2.0</Text>.
            La copia integrale upstream è disponibile nelle informazioni legali
            dell’app, nella documentazione e nel NOTICE Android. Il testo
            dell’appendice contiene una riga boilerplate “Copyright 2024 Alibaba
            Cloud”, conservata nel documento integrale e non usata come
            attribuzione autonoma verificata del file quantizzato.
          </Text>
          <View style={styles.formatRow}>
            <Tag>GGUF v3</Tag>
            <Tag>Q4_K_M</Tag>
            <Tag>Apache 2.0</Tag>
            <Tag>Contesto app · 4096</Tag>
          </View>
          <ExternalSourceLink
            label="Scheda ufficiale Qwen3-4B-Instruct-2507"
            url="https://huggingface.co/Qwen/Qwen3-4B-Instruct-2507"
          />
          <ExternalSourceLink
            label="LICENSE upstream completo · Apache 2.0"
            url="https://huggingface.co/Qwen/Qwen3-4B-Instruct-2507/raw/main/LICENSE"
          />
          <ExternalSourceLink
            label="Definizione Q4_K_M in llama.cpp"
            url="https://github.com/ggml-org/llama.cpp/blob/master/include/llama.h"
          />
        </InfoCard>

        <InfoCard
          icon="hardware-chip-outline"
          eyebrow="MODELLO LOCALE · QWEN"
          title="Qwen3.5-9B Q3_K_M"
          delay={280}
        >
          <Text style={styles.paragraph}>
            Qwen presenta la versione upstream come modello linguistico da{" "}
            <Text style={styles.strong}>9 miliardi di parametri</Text>. La scheda
            upstream descrive un’architettura ibrida di 32 layer organizzati in
            otto gruppi: tre blocchi Gated DeltaNet seguiti da un blocco Gated
            Attention, ciascuno con FFN. Per l’attenzione lineare riporta 32 teste
            Value e 16 teste Query-Key di dimensione 128; per quella standard
            GQA con 16 teste Query e 4 Key-Value di dimensione 256. Le altre
            specifiche pubblicate includono hidden size 4.096, FFN 12.288 con
            SwiGLU, RMSNorm, RoPE con theta 10.000.000 e vocabolario di 248.320
            token. La scheda dichiara Multi-Token Prediction, supporto per 201
            lingue e dialetti e Thinking attivo per impostazione predefinita.
          </Text>
          <Text style={styles.paragraph}>
            Il contesto upstream è 262.144 token ed è dichiarato estendibile fino
            a 1.010.000 con scaling YaRN. Questi massimi non sono quelli usati
            dall’app, che limita la finestra a 4.096 token.
          </Text>
          <View style={styles.statRow}>
            <View style={styles.stat}>
              <Text style={styles.statValue}>9B</Text>
              <Text style={styles.statLabel}>parametri linguistici dichiarati upstream</Text>
            </View>
            <View style={styles.stat}>
              <Text style={styles.statValue}>262k</Text>
              <Text style={styles.statLabel}>contesto upstream dichiarato</Text>
            </View>
            <View style={styles.stat}>
              <Text style={styles.statValue}>4.096</Text>
              <Text style={styles.statLabel}>contesto impostato nell’app</Text>
            </View>
          </View>
          <Text style={styles.paragraph}>
            Il file ricevuto è GGUF v3, architettura <Text style={styles.code}>qwen35</Text>,
            con 427 tensori. La somma delle forme dei tensori è{" "}
            <Text style={styles.strong}>8.953.803.264 parametri</Text>; il
            metadato <Text style={styles.code}>general.file_type=12</Text>
            corrisponde a Q3_K_M in llama.cpp. La dimensione è{" "}
            <Text style={styles.strong}>4.673.643.744 byte</Text> (circa 4,35
            GiB) e lo SHA-256 è{" "}
            <Text style={styles.code}>8fed90306e4f019e2bf35f3766470b7bc59ea1a9dae00f5ceb20b43cb5514393</Text>.
          </Text>
          <Text style={styles.paragraph}>
            La scheda upstream descrive capacità multimodali e uso di strumenti
            per il modello originale. Tuttavia, il GGUF fornito non contiene
            tensori per la visione e l’app non offre input di immagini o video né
            tool calling. In questa integrazione è supportata soltanto la chat
            testuale. Non attribuiamo al file la ripartizione 9,7B/450M vision,
            che non è stata verificata nelle fonti upstream.
          </Text>
          <View style={styles.notice}>
            <Ionicons
              name="warning-outline"
              size={19}
              color="#FFCE7A"
            />
            <Text style={styles.noticeText}>
              Il download occupa circa 4,35 GiB. Memoria richiesta, velocità e
              compatibilità non sono state testate sui telefoni; l’esecuzione
              potrebbe essere lenta o non riuscire su dispositivi con memoria
              insufficiente.
            </Text>
          </View>
          <Text style={styles.paragraph}>
            Licenza: <Text style={styles.strong}>Apache 2.0</Text>. Il testo
            completo è incluso nell’app, nella documentazione e nel NOTICE
            Android. L’eventuale riga di copyright del boilerplate di
            un’appendice non viene presentata come titolarità separata
            verificata del GGUF.
          </Text>
          <View style={styles.formatRow}>
            <Tag>GGUF v3</Tag>
            <Tag>Q3_K_M</Tag>
            <Tag>Solo testo nell’app</Tag>
            <Tag>Contesto app · 4096</Tag>
          </View>
          <ExternalSourceLink
            label="Scheda upstream Qwen3.5-9B"
            url="https://huggingface.co/Qwen/Qwen3.5-9B"
          />
          <ExternalSourceLink
            label="LICENSE upstream completo · Apache 2.0"
            url="https://huggingface.co/Qwen/Qwen3.5-9B/raw/main/LICENSE"
          />
          <ExternalSourceLink
            label="Definizione Q3_K_M in llama.cpp"
            url="https://github.com/ggml-org/llama.cpp/blob/master/include/llama.h"
          />
        </InfoCard>

        <InfoCard
          icon="hardware-chip-outline"
          eyebrow="MODELLO LOCALE · EUROPEO · APACHE 2.0"
          title="EuroLLM-9B-Instruct Q3_K_L"
          delay={320}
        >
          <Text style={styles.paragraph}>
            EuroLLM-9B-Instruct è un modello linguistico Instruct europeo. La scheda upstream dichiara circa <Text style={styles.strong}>9,154 miliardi di parametri</Text> e supporto per <Text style={styles.strong}>35 lingue</Text>, incluso l’italiano. L’architettura documentata è un Transformer denso con 42 layer, embedding 4.096, FFN 12.288, GQA (32 teste Q e 8 KV), SwiGLU, RMSNorm e RoPE theta 10.000. La scheda upstream riporta contesto nativo di 4.096 token.
          </Text>
          <View style={styles.statRow}>
            <View style={styles.stat}><Text style={styles.statValue}>9,15B</Text><Text style={styles.statLabel}>parametri circa upstream</Text></View>
            <View style={styles.stat}><Text style={styles.statValue}>42</Text><Text style={styles.statLabel}>layer</Text></View>
            <View style={styles.stat}><Text style={styles.statValue}>4.096</Text><Text style={styles.statLabel}>contesto app</Text></View>
          </View>
          <Text style={styles.paragraph}>
            Il GGUF allegato è v3, architettura <Text style={styles.code}>llama</Text>, 381 tensori e 9.152.319.488 parametri sommando le forme dei tensori. <Text style={styles.code}>general.file_type=13</Text> corrisponde a Q3_K_L in llama.cpp. Il file è di <Text style={styles.strong}>4.913.847.008 byte</Text> (circa 4,91 GB / 4,58 GiB); SHA-256 <Text style={styles.code}>8b81c00366fd6e8edb1ebddfa96b5f17d6e266cd6d4984afe9b669eeb3699d3c</Text>. La verifica SHA-256 e dei byte identifica l’allegato scaricabile.
          </Text>
          <Text style={styles.paragraph}>
            Il metadato GGUF e le schede dei repository upstream dichiarano <Text style={styles.strong}>Apache 2.0</Text>; il testo integrale e il relativo avviso sono inclusi nelle informazioni legali e nel NOTICE. Il file allegato non coincide byte-per-byte con il file Q3_K_L elencato da QuantFactory (dimensione e SHA-256 diversi), quindi non lo presentiamo come copia verificata di quella specifica release. La scheda del GGUF indica QuantFactory come quantizzatore di riferimento e il GGUF rinvia al modello originale UTTER.
          </Text>
          <View style={styles.notice}>
            <Ionicons name="warning-outline" size={19} color="#FFCE7A" />
            <Text style={styles.noticeText}>Il GGUF occupa circa 4,58 GiB, oltre al fabbisogno di memoria di contesto e runtime. Prestazioni, memoria effettiva e inferenza non sono state provate su telefono; su dispositivi con memoria limitata il caricamento può fallire o essere lento.</Text>
          </View>
          <Text style={styles.paragraph}>
            Il modello è testuale e il runtime Android usa il template chat memorizzato nel GGUF. La compatibilità di architettura e formato non dimostra da sola che l’inferenza funzioni su ogni dispositivo. OrionORT non è un prodotto ufficiale o approvato da UTTER, QuantFactory o EuroLLM.
          </Text>
          <View style={styles.formatRow}><Tag>GGUF v3</Tag><Tag>Q3_K_L</Tag><Tag>Apache 2.0</Tag><Tag>Contesto app · 4096</Tag><Tag>Solo testo</Tag></View>
          <ExternalSourceLink label="Scheda ufficiale EuroLLM-9B-Instruct" url="https://huggingface.co/utter-project/EuroLLM-9B-Instruct" />
          <ExternalSourceLink label="Repository quantizzazione GGUF · QuantFactory" url="https://huggingface.co/QuantFactory/EuroLLM-9B-Instruct-GGUF" />
          <ExternalSourceLink label="Report tecnico EuroLLM" url="https://arxiv.org/abs/2506.04079" />
          <ExternalSourceLink label="Apache License 2.0 integrale" url="https://www.apache.org/licenses/LICENSE-2.0.txt" />
          <ExternalSourceLink label="Q3_K_L = file_type 13 in llama.cpp" url="https://github.com/ggml-org/llama.cpp/blob/master/include/llama.h" />
        </InfoCard>
          </>
        ) : null}

        {selectedDivision === "orionort" ? (
          <>
        <InfoCard
          icon="hardware-chip-outline"
          eyebrow="MODELLO LOCALE · PROTOTIPO"
          title="ORIONORT-lite: un piccolo modello linguistico italiano"
          delay={380}
        >
          <Text style={styles.paragraph}>
            <Text style={styles.strong}>ORIONORT-lite</Text> è un progetto
            sperimentale di intelligenza artificiale progettato per generare
            testo. La versione attuale è la <Text style={styles.strong}>30M</Text>,
            un modello compatto con <Text style={styles.strong}>29.994.281 parametri</Text>.
            È stato creato e addestrato da zero da{" "}
            <Text style={styles.strong}>Camigliano</Text>.
          </Text>
          <View style={styles.statRow}>
            <View style={styles.stat}>
              <Text style={styles.statValue}>29.994.281</Text>
              <Text style={styles.statLabel}>parametri</Text>
            </View>
            <View style={styles.stat}>
              <Text style={styles.statValue}>65.798</Text>
              <Text style={styles.statLabel}>voci italiane</Text>
            </View>
            <View style={styles.stat}>
              <Text style={styles.statValue}>3.000</Text>
              <Text style={styles.statLabel}>passi di fine-tuning</Text>
            </View>
          </View>
          <Text style={styles.paragraph}>
            Il modello è stato adattato con un dizionario italiano di{" "}
            <Text style={styles.strong}>65.798 voci</Text>, trasformate in esempi
            domanda-risposta, come «Definisci casa» seguito dalla definizione.
            Il fine-tuning è stato completato per 3.000 passi con learning rate{" "}
            <Text style={styles.code}>5e-5</Text> e batch size{" "}
            <Text style={styles.code}>2</Text>. I metadati del dizionario
            citano Wiktionary e reader.dict.
          </Text>
          <Text style={styles.paragraph}>
            La misura dell’errore sui dati di addestramento è migliorata, ma non
            garantisce risposte corrette a domande mai viste. In una prova il
            modello ha prodotto una definizione solo parzialmente coerente; non è
            stata completata una valutazione indipendente su dati separati.
          </Text>
          <View style={styles.notice}>
            <Ionicons
              name="information-circle-outline"
              size={19}
              color="#FFCE7A"
            />
            <Text style={styles.noticeText}>
              ORIONORT-lite è un prototipo sperimentale, non un assistente pronto
              per l’uso quotidiano o per informazioni importanti. Le sue risposte
              vanno controllate.
            </Text>
          </View>
          <Text style={styles.paragraph}>
            Il modello, da solo, non naviga su internet, non consulta banche dati
            e non include calcolatrice o generazione video: servirebbero
            strumenti aggiuntivi collegati all’app. I file sono pesi, non
            un’applicazione pronta all’uso, e richiedono software compatibile.
            Sono disponibili formati PyTorch <Text style={styles.strong}>.pt</Text>{" "}
            e GGUF <Text style={styles.strong}>.gguf</Text>; l’app usa il GGUF.
          </Text>
          <Text style={styles.paragraph}>
            Il file GGUF usato dall’app dichiara architettura GPT-2, precisione
            FP32 e contesto 512 token. Misura 119.993.760 byte; SHA-256{" "}
            <Text style={styles.code}>694bdc0c6ff0d03109c4d153b0e69612cc283a8f9c0cef7af50a9e00bde78684</Text>.
          </Text>
          <Text style={styles.paragraph}>
            Non è un assistente pronto per informazioni importanti. Può essere
            utile per sperimentare e imparare come funzionano i modelli
            linguistici, ma gli output vanno verificati.
          </Text>
          <View style={styles.formatRow}>
            <Tag>GGUF · .gguf</Tag>
            <Tag>PyTorch · .pt</Tag>
            <Tag>Contesto app · 512</Tag>
            <Tag>Modello originale</Tag>
          </View>
        </InfoCard>

        <InfoCard
          icon="hardware-chip-outline"
          eyebrow="MODELLO LOCALE · PROTOTIPO EDUCATIVO"
          title="ORIONORT-lite v2 · GPT-2 da 97M"
          delay={420}
        >
          <Text style={styles.paragraph}>
            <Text style={styles.strong}>ORIONORT-lite v2</Text> è un modello
            linguistico autoregressivo <Text style={styles.strong}>GPT-2 decoder-only</Text>,
            con <Text style={styles.strong}>97.737.216 parametri</Text>, creato
            partendo da pesi casuali e addestrato su un piccolo corpus di testi
            italiani. La configurazione indicata è di 12 layer, hidden size 768
            e 12 teste di attenzione. Usa un tokenizer byte-level BPE con
            vocabolario di 16.000 token e contesto configurato di 512 token.
          </Text>
          <View style={styles.statRow}>
            <View style={styles.stat}>
              <Text style={styles.statValue}>97,7M</Text>
              <Text style={styles.statLabel}>parametri contati nei tensori</Text>
            </View>
            <View style={styles.stat}>
              <Text style={styles.statValue}>12</Text>
              <Text style={styles.statLabel}>layer · 12 teste</Text>
            </View>
            <View style={styles.stat}>
              <Text style={styles.statValue}>16.000</Text>
              <Text style={styles.statLabel}>token nel vocabolario BPE</Text>
            </View>
          </View>
          <Text style={styles.paragraph}>
            La prova di addestramento ha usato CPU, senza GPU, per 200 passi,
            blocco 128 e circa <Text style={styles.strong}>102.400 token</Text>
            processati. La loss di validazione riportata è scesa da{" "}
            <Text style={styles.strong}>9,8285</Text> a{" "}
            <Text style={styles.strong}>7,5490</Text>. Questo andamento descrive
            la predizione del testo nella prova v2 e non è un confronto diretto
            della qualità con la v1 o una garanzia di risposte corrette.
          </Text>
          <Text style={styles.paragraph}>
            Il corpus indicato comprende quattro eBook di Project Gutenberg:
            <Text style={styles.strong}> Le avventure di Pinocchio</Text> di
            Carlo Collodi (#52484), <Text style={styles.strong}>La Divina Commedia</Text>
            di Dante Alighieri (#1012),{" "}
            <Text style={styles.strong}>Origine della lingua italiana: dissertazione</Text>{" "}
            di Luigi Morandi (#47163) e <Text style={styles.strong}>Pagine sparse</Text>{" "}
            di Edmondo De Amicis (#50806). Le pagine dei quattro eBook e la
            licenza Project Gutenberg sono collegate qui sotto.
          </Text>
          <View style={styles.notice}>
            <Ionicons name="warning-outline" size={19} color="#FFCE7A" />
            <Text style={styles.noticeText}>
              Project Gutenberg indica l’uso dei propri eBook negli Stati Uniti
              secondo le condizioni incluse. Fuori dagli Stati Uniti va
              verificata la normativa locale. ORIONORT-lite v2 è un esperimento
              educativo, non un assistente instruction-tuned: il piccolo corpus
              non contiene dialoghi o istruzioni; le generazioni possono essere
              antiquate, incoerenti o ripetitive. Non usare gli output per
              decisioni importanti.
            </Text>
          </View>
          <Text style={styles.paragraph}>
            Il file scaricabile è un <Text style={styles.strong}>GGUF v3 F16</Text>
            (secondo la scheda del modello), con architettura <Text style={styles.code}>gpt2</Text>,
            148 tensori e 24 campi di metadati. La somma delle forme dei tensori
            conferma 97.737.216 parametri. Dimensione: <Text style={styles.strong}>197.063.008 byte</Text>;
            SHA-256: <Text style={styles.code}>1ee5aa8f9938e6bd33b7c2f92d7e0af5ecfd671ea310d8eb6905e30f175e57ac</Text>.
            Nell’app il contesto resta impostato a 512 token. Il GGUF si scarica
            separatamente: non è incluso nell’APK. Il runtime Android supporta
            già modelli GPT-2, ma inferenza, memoria e prestazioni di questa
            specifica v2 non sono state provate su un telefono.
          </Text>
          <View style={styles.formatRow}>
            <Tag>GPT-2 · 12 layer</Tag>
            <Tag>Byte-level BPE · 16.000</Tag>
            <Tag>GGUF v3 · F16</Tag>
            <Tag>Contesto app · 512</Tag>
          </View>
          <ExternalSourceLink
            label="Le avventure di Pinocchio · Project Gutenberg #52484"
            url="https://www.gutenberg.org/ebooks/52484"
          />
          <ExternalSourceLink
            label="La Divina Commedia · Project Gutenberg #1012"
            url="https://www.gutenberg.org/ebooks/1012"
          />
          <ExternalSourceLink
            label="Origine della lingua italiana · Project Gutenberg #47163"
            url="https://www.gutenberg.org/ebooks/47163"
          />
          <ExternalSourceLink
            label="Pagine sparse · Project Gutenberg #50806"
            url="https://www.gutenberg.org/ebooks/50806"
          />
          <ExternalSourceLink
            label="Termini e licenza Project Gutenberg"
            url="https://www.gutenberg.org/policy/license.html"
          />
        </InfoCard>

        <InfoCard
          icon="hardware-chip-outline"
          eyebrow="MODELLO LOCALE · RAMO SPERIMENTALE SFT"
          title="ORIONORT-lite v2 SFT aggiornato · GPT-2 da 97M"
          delay={460}
        >
          <Text style={styles.paragraph}>
            Questa è una terza variante scaricabile separatamente, distinta da
            ORIONORT-lite 30M e dalla ORIONORT-lite v2 base. Conserva
            l’architettura GPT-2 decoder-only da{" "}
            <Text style={styles.strong}>97.737.216 parametri</Text>, 12 layer,
            hidden size 768, 12 teste, tokenizer byte-level BPE da 16.000 token
            e contesto nell’app di 512 token. Il nuovo file è GGUF v3 F16, con
            148 tensori, 197.062.976 byte e SHA-256{" "}
            <Text style={styles.code}>
              4f11c821c6b1de3d2661ea0cbc76df0c287655fef69653ff10490e2aec7dd00a
            </Text>
            . Non sovrascrive il GGUF della v2 base.
          </Text>
          <Text style={styles.paragraph}>
            Il ramo è stato addestrato su CPU ARM Neoverse-N1 in due fasi. Il
            continued pretraining ha usato 1.000 documenti italiani campionati
            da FineWeb-2, 1.000 aggiornamenti, blocchi da 256 token, accumulo
            gradienti 2 e learning rate <Text style={styles.code}>5e-6</Text>;
            la loss di validazione FineWeb-2 è passata da{" "}
            <Text style={styles.strong}>7,8098 a 7,2677</Text>. È seguito un SFT
            su 494 esempi deduplicati OASST1/OASST2 e 38 esempi di validazione:
            4 epoche, lunghezza massima 384 token, accumulo gradienti 4 e
            learning rate <Text style={styles.code}>5e-6</Text>. La loss di
            validazione SFT è passata da <Text style={styles.strong}>7,2092 a 7,0202</Text>;
            è stato selezionato il checkpoint dell’epoca 4. Le loss delle due
            fasi appartengono a dataset diversi e non sono direttamente
            confrontabili.
          </Text>
          <View style={styles.statRow}>
            <View style={styles.stat}>
              <Text style={styles.statValue}>1.000</Text>
              <Text style={styles.statLabel}>documenti FineWeb-2</Text>
            </View>
            <View style={styles.stat}>
              <Text style={styles.statValue}>494 + 38</Text>
              <Text style={styles.statLabel}>esempi SFT · train + validazione</Text>
            </View>
            <View style={styles.stat}>
              <Text style={styles.statValue}>0/8</Text>
              <Text style={styles.statLabel}>risposte coerenti nel test riportato</Text>
            </View>
          </View>
          <View style={styles.notice}>
            <Ionicons name="warning-outline" size={19} color="#FFCE7A" />
            <Text style={styles.noticeText}>
              Il confronto su otto prompt italiani riporta 0 risposte corrette e
              coerenti su 8. Le 119 parole alfabetiche riconoscibili nel totale
              delle uscite sono solo una misura grezza di verbosità, in parte
              dovuta a ripetizioni: non dimostrano un miglioramento
              conversazionale. Il modello resta un esperimento, non un assistente
              affidabile. Contesto 512; memoria, velocità e compatibilità su
              telefono non testate.
            </Text>
          </View>
          <Text style={styles.paragraph}>
            Il GGUF F16 è stato esportato dal checkpoint Transformers selezionato;
            non è il formato usato direttamente per l’addestramento. Dataset
            piccoli e appena 38 esempi di validazione limitano le conclusioni.
            Un miglioramento reale richiederebbe più testo italiano di
            pretraining e molte più conversazioni instruction curate; più epoche
            sugli stessi esempi non sostituiscono nuovi dati e possono favorire
            overfitting. Il file si scarica a parte e non è incluso nell’APK.
          </Text>
          <View style={styles.formatRow}>
            <Tag>GPT-2 · 97,7M</Tag>
            <Tag>GGUF v3 · F16</Tag>
            <Tag>Continued pretraining + SFT</Tag>
            <Tag>Contesto app · 512</Tag>
          </View>
          <ExternalSourceLink
            label="FineWeb-2 · dataset"
            url="https://huggingface.co/datasets/HuggingFaceFW/fineweb-2"
          />
          <ExternalSourceLink
            label="OpenAssistant OASST1 · dataset"
            url="https://huggingface.co/datasets/OpenAssistant/oasst1"
          />
          <ExternalSourceLink
            label="OpenAssistant OASST2 · dataset"
            url="https://huggingface.co/datasets/OpenAssistant/oasst2"
          />
        </InfoCard>
          </>
        ) : null}

        {selectedDivision === "generators" ? (
          <>
            <InternalPageLink
              label="Apri la pagina dedicata · Generazione immagini e download modello"
              route="/generator-images"
            />
            <InternalPageLink
              label="Apri la pagina dedicata · Generatore video"
              route="/generator-video"
            />
            <InfoCard icon="hardware-chip-outline" eyebrow="RUNTIME NATIVO ANDROID · CPU ARM64" title="FLUX.2 Klein 4B · pipeline separata" delay={140}>
              <Text style={styles.paragraph}>
                Il progetto collega stable-diffusion.cpp via modulo Expo/Kotlin/JNI. Text-to-image e image-to-image sono abilitati nelle build Android arm64, con backend CPU e senza acceleratori. Non sono stati provati su telefono: caricamento, memoria, stabilità e qualità dei risultati possono variare o fallire.
              </Text>
              <View style={styles.statRow}>
                <View style={styles.stat}><Text style={styles.statValue}>{(FLUX2_RUNTIME_TOTAL_BYTES / 1_000_000_000).toFixed(2)} GB</Text><Text style={styles.statLabel}>{FLUX2_RUNTIME_TOTAL_BYTES.toLocaleString("it-IT")} byte · {(FLUX2_RUNTIME_TOTAL_BYTES / 1024 ** 3).toFixed(2)} GiB</Text></View>
                <View style={styles.stat}><Text style={styles.statValue}>3 file</Text><Text style={styles.statLabel}>download distinti · fuori dall’APK</Text></View>
              </View>
              <Text style={styles.paragraph}>
                <Text style={styles.strong}>Requisiti hardware stimati: </Text>
                {FLUX2_RUNTIME_HARDWARE_NOTE} È inoltre necessario avere circa 5,13 GB liberi per i pesi. La stima non costituisce una compatibilità verificata.
              </Text>
              {FLUX2_RUNTIME_COMPONENTS.map((component) => (
                <View key={component.id}>
                  <Text style={styles.paragraph}>
                    <Text style={styles.strong}>{component.title}</Text> · {component.quantization} · {component.bytes.toLocaleString("it-IT")} byte · {component.license}. SHA-256: <Text style={styles.code}>{component.sha256}</Text>. Revisione: <Text style={styles.code}>{component.revision}</Text>.
                  </Text>
                  <ExternalSourceLink label={`File e repository · ${component.title}`} url={component.filePageUrl} />
                </View>
              ))}
              <ExternalSourceLink label="Runtime stable-diffusion.cpp · commit c48ce010" url="https://github.com/leejet/stable-diffusion.cpp/tree/c48ce0100162b7ee95638844b5d21602b5f7f4fc" />
              <Text style={styles.paragraph}>Modello diffusion FLUX.2 Klein Q4_0 e VAE dalla repository ufficiale Klein 4B, entrambi Apache 2.0; encoder Qwen3 4B Q4_K_M Apache 2.0. Il GGUF Q8_0 Unsloth storico resta separato, intatto e non validato con questo loader.</Text>
            </InfoCard>
            {IMAGE_GENERATOR_MODELS.map((model, index) => (
              <InfoCard
                key={model.id}
                icon="image-outline"
                eyebrow="GENERATORE IMMAGINI · DOWNLOAD SEPARATO"
                title={model.title}
                delay={160 + index * 70}
              >
                <Text style={styles.paragraph}>
                  Modello base sviluppato da{" "}
                  <Text style={styles.strong}>Black Forest Labs</Text>; variante
                  GGUF quantizzata distribuita da <Text style={styles.strong}>Unsloth</Text>.
                  Architettura {model.architecture}, con circa{" "}
                  <Text style={styles.strong}>
                    {model.parameters.toLocaleString("it-IT")} parametri
                  </Text>.
                </Text>
                <View style={styles.statRow}>
                  <View style={styles.stat}>
                    <Text style={styles.statValue}>4B</Text>
                    <Text style={styles.statLabel}>parametri del modello base</Text>
                  </View>
                  <View style={styles.stat}>
                    <Text style={styles.statValue}>Q8_0</Text>
                    <Text style={styles.statLabel}>quantizzazione GGUF</Text>
                  </View>
                  <View style={styles.stat}>
                    <Text style={styles.statValue}>4,30 GB</Text>
                    <Text style={styles.statLabel}>dimensione pubblicata · {model.bytes.toLocaleString("it-IT")} byte</Text>
                  </View>
                  <View style={styles.stat}>
                    <Text style={styles.statValue}>{model.license}</Text>
                    <Text style={styles.statLabel}>licenza dichiarata upstream</Text>
                  </View>
                </View>
                <Text style={styles.paragraph}>
                  Nome file: <Text style={styles.code}>{model.filename}</Text>.{" "}
                  Quantizzazione: <Text style={styles.strong}>{model.quantization}</Text>.
                  SHA-256 riportato dal repository upstream: <Text style={styles.code}>{model.sha256}</Text>.
                  Questo valore identifica il file pubblicato a monte; l’allegato
                  locale non era disponibile per un confronto byte per byte.
                </Text>
                <Text style={styles.strong}>Funzioni documentate</Text>
                {model.features.map((item) => (
                  <Text key={item} style={styles.paragraph}>• {item}</Text>
                ))}
                <Text style={styles.strong}>Punti di forza</Text>
                {model.strengths.map((item) => (
                  <Text key={item} style={styles.paragraph}>• {item}</Text>
                ))}
                <Text style={styles.strong}>Limiti e requisiti</Text>
                {model.limitations.map((item) => (
                  <Text key={item} style={styles.paragraph}>• {item}</Text>
                ))}
                <View style={styles.notice}>
                  <Ionicons name="warning-outline" size={19} color="#FFCE7A" />
                  <Text style={styles.noticeText}>
                    {model.appStatus} Questo GGUF Q8_0 storico non è selezionato
                    dalla pipeline Android. Il runtime nativo stable-diffusion.cpp
                    e i tre download Q4/safetensors sono collegati; la generazione
                    è abilitata nelle build arm64 ma non è stata validata su un
                    telefono Android compatibile.
                  </Text>
                </View>
                <Text style={styles.paragraph}>{GENERATOR_NO_QUOTA_NOTE}</Text>
                <View style={styles.formatRow}>
                  <Tag>Immagine da testo</Tag>
                  <Tag>Editing multi-riferimento</Tag>
                  <Tag>GGUF Q8_0</Tag>
                  <Tag>Apache 2.0</Tag>
                  <Tag>Pipeline nativa · gate non validato</Tag>
                </View>
                <ExternalSourceLink
                  label="File GGUF Q8_0 e download separato · Hugging Face"
                  url={model.filePageUrl}
                />
                <ExternalSourceLink
                  label="Repository GGUF · Unsloth"
                  url={model.modelCardUrl}
                />
                <ExternalSourceLink
                  label="Scheda ufficiale del modello base · Black Forest Labs"
                  url={model.officialModelCardUrl}
                />
                <ExternalSourceLink
                  label="Apache License 2.0 · testo integrale"
                  url={model.licenseUrl}
                />
              </InfoCard>
            ))}
            <InfoCard
              icon="videocam-outline"
              eyebrow="GENERATORE VIDEO"
              title="Prossimamente"
              delay={230}
            >
              <Text style={styles.paragraph}>
                La funzione di generazione video arriverà prossimamente. Al
                momento non è stato integrato un modello o un runtime video e
                non viene indicata una data di rilascio.
              </Text>
              <View style={styles.formatRow}>
                <Tag>In preparazione</Tag>
                <Tag>Nessun modello integrato</Tag>
              </View>
              <Text style={styles.paragraph}>{GENERATOR_NO_QUOTA_NOTE}</Text>
            </InfoCard>
          </>
        ) : null}

        <Reveal delay={540}>
          <View style={styles.creatorCard}>
            <View style={styles.creatorIcon}>
              <Ionicons name="person-outline" size={20} color="#B1ADFF" />
            </View>
            <Text style={styles.eyebrow}>CREATO DA</Text>
            <Text style={styles.creatorName}>Camigliano</Text>
            <Text style={styles.paragraph}>
              Per informazioni sul progetto, domande o segnalazioni, scrivici.
            </Text>
            <Pressable
              onPress={openGmail}
              style={({ pressed }) => [
                styles.emailButton,
                pressed && styles.pressed,
              ]}
              accessibilityRole="link"
              accessibilityLabel="Scrivi un’email a etis.ai.revolution@gmail.com con Gmail"
            >
              <Ionicons name="mail-outline" size={18} color="#FFFFFF" />
              <Text style={styles.emailText}>etis.ai.revolution@gmail.com</Text>
              <Ionicons name="open-outline" size={17} color="#FFFFFF" />
            </Pressable>
            <Text style={styles.emailHint}>
              Apre Gmail per comporre un nuovo messaggio
            </Text>
          </View>
        </Reveal>

        <Text style={styles.footer}>
          ORIONORT · Riferimenti & modelli · Llama 3.2 · ORIONORT-lite 30M ·
          ORIONORT-lite v2 · ORIONORT-lite v2 SFT aggiornato · Qwen3 · Qwen3.5 · EuroLLM
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#070914" },
  content: {
    width: "100%",
    maxWidth: 760,
    alignSelf: "center",
    paddingHorizontal: 20,
    gap: 15,
  },
  backButton: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 8,
    paddingRight: 12,
  },
  backText: { color: "#C4C5D5", fontSize: 14, fontWeight: "600" },
  hero: { alignItems: "center", paddingTop: 4, paddingBottom: 10 },
  logoStage: {
    width: 260,
    height: 196,
    alignItems: "center",
    justifyContent: "flex-start",
  },
  arcGlow: { position: "absolute", top: 72, left: 9 },
  logo: {
    width: 124,
    height: 124,
    borderRadius: 30,
    borderWidth: 1,
    borderColor: "rgba(148, 145, 255, 0.48)",
    marginTop: 4,
  },
  brand: {
    color: "#A9A5FF",
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 4,
    marginTop: -4,
  },
  heroTitle: {
    color: "#F7F7FF",
    fontSize: 29,
    lineHeight: 35,
    fontWeight: "800",
    textAlign: "center",
    marginTop: 10,
  },
  heroSubtitle: {
    color: "#AEB2C8",
    fontSize: 15,
    lineHeight: 23,
    textAlign: "center",
    maxWidth: 460,
    marginTop: 9,
  },
  heroRule: {
    width: 48,
    height: 3,
    borderRadius: 3,
    backgroundColor: "#736EFF",
    marginTop: 19,
  },
  card: {
    backgroundColor: "#101322",
    borderWidth: 1,
    borderColor: "#222943",
    borderRadius: 22,
    padding: 20,
    overflow: "hidden",
  },
  sectionIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: "#1C1D39",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 13,
  },
  eyebrow: {
    color: "#9696C9",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.8,
    marginBottom: 6,
  },
  cardTitle: {
    color: "#F3F4FF",
    fontSize: 19,
    lineHeight: 25,
    fontWeight: "700",
    marginBottom: 11,
  },
  cardBody: { gap: 11 },
  paragraph: { color: "#C1C5D5", fontSize: 14, lineHeight: 22 },
  strong: { color: "#F3F2FF", fontWeight: "800" },
  code: { color: "#C6C2FF", fontFamily: "monospace", fontWeight: "700" },
  tagRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 2 },
  divisionTabs: { flexDirection: "row", gap: 8, paddingVertical: 2 },
  divisionTab: {
    minHeight: 38,
    justifyContent: "center",
    paddingHorizontal: 13,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#343653",
    backgroundColor: "#121526",
  },
  divisionTabSelected: { backgroundColor: "#292644", borderColor: "#716AE8" },
  divisionTabText: { color: "#A5A9BD", fontSize: 11, fontWeight: "700" },
  divisionTabTextSelected: { color: "#E0DDFF" },
  divisionDescription: {
    color: "#969DB4",
    fontSize: 12,
    lineHeight: 18,
    marginTop: -7,
    marginBottom: 1,
  },
  formatRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 1 },
  sourceLink: {
    minHeight: 42,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#343653",
    backgroundColor: "#181A2B",
  },
  sourceLinkText: {
    flex: 1,
    color: "#CACAF2",
    fontSize: 12,
    lineHeight: 18,
    fontWeight: "600",
  },
  tag: {
    borderWidth: 1,
    borderColor: "#343653",
    backgroundColor: "#181A2B",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  tagText: { color: "#CACAF2", fontSize: 11, fontWeight: "600" },
  statRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginVertical: 3,
  },
  stat: {
    flexGrow: 1,
    flexBasis: 105,
    backgroundColor: "#171A2B",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#2A2D47",
    padding: 12,
  },
  statValue: { color: "#D8D5FF", fontSize: 17, fontWeight: "800" },
  statLabel: { color: "#969DB4", fontSize: 11, lineHeight: 16, marginTop: 3 },
  notice: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    padding: 13,
    borderRadius: 14,
    backgroundColor: "#282317",
    borderWidth: 1,
    borderColor: "#51452C",
  },
  noticeText: {
    flex: 1,
    color: "#FFE4B0",
    fontSize: 13,
    lineHeight: 20,
    fontWeight: "600",
  },
  creatorCard: {
    alignItems: "center",
    backgroundColor: "#14152A",
    borderWidth: 1,
    borderColor: "#39345E",
    borderRadius: 22,
    padding: 22,
    marginTop: 2,
  },
  creatorIcon: {
    width: 42,
    height: 42,
    borderRadius: 15,
    backgroundColor: "#272344",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 13,
  },
  creatorName: {
    color: "#F7F5FF",
    fontSize: 25,
    fontWeight: "800",
    marginBottom: 8,
  },
  emailButton: {
    width: "100%",
    maxWidth: 420,
    minHeight: 50,
    borderRadius: 15,
    backgroundColor: "#655CE6",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingHorizontal: 12,
    marginTop: 6,
  },
  emailText: { color: "#FFFFFF", fontSize: 13, fontWeight: "700" },
  emailHint: {
    color: "#989BB5",
    fontSize: 11,
    textAlign: "center",
    marginTop: 9,
  },
  pressed: { opacity: 0.82, transform: [{ scale: 0.99 }] },
  footer: {
    color: "#777C92",
    fontSize: 11,
    lineHeight: 16,
    textAlign: "center",
    marginTop: 4,
    paddingHorizontal: 8,
  },
});
